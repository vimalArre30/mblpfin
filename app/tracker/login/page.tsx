"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/analytics/track";
import { safeNextPath } from "@/lib/auth-redirect";
import AuthSide from "@/components/site/AuthSide";

// Log in / sign up, in the new public-site design (SiteChrome adds the header
// and footer). The sign-in logic is unchanged: Supabase phone OTP → seed-user →
// onboarding for new accounts, dashboard (or ?next=) for everyone else.

type OtpStep = "phone" | "otp";
type PhoneStatus = "idle" | "sending" | "sent" | "verifying";

const COUNTRY_CODES = [
  { label: "🇮🇳 +91", value: "+91" },
  { label: "🇺🇸 +1", value: "+1" },
  { label: "🇸🇬 +65", value: "+65" },
  { label: "🇦🇪 +971", value: "+971" },
  { label: "🇲🇾 +60", value: "+60" },
  { label: "🇦🇺 +61", value: "+61" },
  { label: "🇬🇧 +44", value: "+44" },
];

const EMPTY = ["", "", "", "", "", ""];

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [countryCode, setCountryCode] = useState("+91");
  const [localNumber, setLocalNumber] = useState("");
  const [digits, setDigits] = useState<string[]>(EMPTY);
  const [otpStep, setOtpStep] = useState<OtpStep>("phone");
  const [phoneStatus, setPhoneStatus] = useState<PhoneStatus>("idle");
  const [phoneError, setPhoneError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [masked, setMasked] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  const phoneRef = useRef<HTMLInputElement>(null);

  const phone = countryCode + localNumber.trim();
  const isValidPhone = /^\+[1-9]\d{7,14}$/.test(phone);
  const otp = digits.join("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (otpStep === "otp") boxes.current[0]?.focus({ preventScroll: true });
    else phoneRef.current?.focus({ preventScroll: true });
  }, [otpStep]);

  async function sendOtp() {
    if (!isValidPhone) {
      setPhoneError("Enter your number without the country code, digits only.");
      return;
    }
    setPhoneError("");
    setOtpError("");
    setPhoneStatus("sending");
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      if (error) {
        setPhoneError(error.message);
        setPhoneStatus(otpStep === "otp" ? "sent" : "idle");
        return;
      }
      const local = localNumber.trim();
      setMasked(`${countryCode} ${local.slice(0, 2)}${"X".repeat(Math.max(local.length - 6, 0))}${local.slice(-4)}`);
      track("otp_requested", { method: "phone" });
      setDigits(EMPTY);
      setOtpStep("otp");
      setPhoneStatus("sent");
      setCooldown(30);
    } catch (err: unknown) {
      track("action_failed", { action: "otp_send" });
      setPhoneError(err instanceof Error ? err.message : "Couldn’t send the code. Try again.");
      setPhoneStatus("idle");
    }
  }

  async function verifyOtp(code: string) {
    if (code.length !== 6 || phoneStatus === "verifying") return;
    setOtpError("");
    setPhoneStatus("verifying");
    try {
      const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
      if (error) {
        const msg = error.message.toLowerCase();
        const expired = msg.includes("expired");
        track("otp_failed", { error_type: expired ? "expired" : "invalid" });
        setOtpError(expired ? "That code has expired. Tap Resend code for a new one." : "That code doesn’t match. Check the SMS and try again.");
        setDigits(EMPTY);
        setPhoneStatus("sent");
        boxes.current[0]?.focus();
        return;
      }
      if (data.user && data.session) {
        await fetch("/api/tracker/seed-user", { method: "POST" });
        // New users go straight to onboarding instead of bouncing via the dashboard.
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("name, username")
          .eq("user_id", data.user.id)
          .single();
        const isOnboarded = !!profile?.name?.trim() && !!profile?.username?.trim();
        // GA4: a user who has not onboarded yet is a brand-new account → sign_up
        // (once per user, guarded in localStorage); everyone else → login.
        if (isOnboarded) {
          track("login", { method: "phone_otp" });
        } else {
          let alreadyCounted = false;
          try {
            const key = `ga_sign_up_${data.user.id}`;
            alreadyCounted = !!localStorage.getItem(key);
            if (!alreadyCounted) localStorage.setItem(key, "1");
          } catch {
            /* storage unavailable — fall through and count it */
          }
          track(alreadyCounted ? "login" : "sign_up", { method: "phone_otp" });
        }
        const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
        if (isOnboarded) {
          router.push(next ?? "/tracker/dashboard");
        } else {
          router.push(next ? `/tracker/onboarding?next=${encodeURIComponent(next)}` : "/tracker/onboarding");
        }
        router.refresh();
      }
    } catch (err: unknown) {
      setOtpError(err instanceof Error ? err.message : "Verification failed. Try again.");
      setPhoneStatus("sent");
    }
  }

  function setDigit(i: number, raw: string) {
    const v = raw.replace(/\D/g, "");
    const next = [...digits];
    if (v.length > 1) {
      // pasted or SMS-autofilled code: spread it across the boxes
      v.slice(0, 6 - i).split("").forEach((d, k) => (next[i + k] = d));
      boxes.current[Math.min(i + v.length, 5)]?.focus();
    } else {
      next[i] = v;
      if (v && i < 5) boxes.current[i + 1]?.focus();
    }
    setDigits(next);
    setOtpError("");
    const code = next.join("");
    if (code.length === 6) verifyOtp(code);
  }

  function onBoxKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      const next = [...digits];
      next[i - 1] = "";
      setDigits(next);
      boxes.current[i - 1]?.focus();
    }
  }

  function changeNumber() {
    setDigits(EMPTY);
    setOtpError("");
    setPhoneError("");
    setOtpStep("phone");
    setPhoneStatus("idle");
  }

  return (
    <div className="lgpage">
      <div className="wrap lg-grid">
        <AuthSide />
        <div className="lg-card" aria-live="polite">

          {otpStep === "phone" && (
            <form
              className="lg-step on"
              onSubmit={(e) => {
                e.preventDefault();
                sendOtp();
              }}
            >
              <h2>Log in or sign up</h2>
              <p className="sub">We’ll text you a 6-digit code.</p>
              <div className="lg-field">
                <label htmlFor="lgPhone">Phone number</label>
                <div className="lg-row">
                  <select
                    className="lg-cc"
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => {
                      setCountryCode(e.target.value);
                      setPhoneError("");
                    }}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    ref={phoneRef}
                    className="lg-in"
                    id="lgPhone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    maxLength={15}
                    value={localNumber}
                    onChange={(e) => {
                      setLocalNumber(e.target.value.replace(/\D/g, ""));
                      setPhoneError("");
                    }}
                  />
                </div>
              </div>
              <p className={`lg-err${phoneError ? " on" : ""}`} role="alert">{phoneError}</p>
              <button className="btn" type="submit" disabled={phoneStatus === "sending"} aria-busy={phoneStatus === "sending"}>
                {phoneStatus === "sending" ? "Sending…" : "Send code"}
              </button>
              <p className="lg-fine">
                By continuing you agree to our <a href="/privacy">Privacy Policy</a>. We only use your number to log you in.
              </p>
            </form>
          )}

          {otpStep === "otp" && (
            <div className="lg-step on">
              <h2>Enter the code</h2>
              <p className="lg-sent">
                Sent to <b>{masked}</b>{" "}
                <button className="lg-link" type="button" onClick={changeNumber}>Change number</button>
              </p>
              <div className="lg-field">
                <label htmlFor="lgO0">6-digit code</label>
                <div className={`lg-otp${otpError ? " bad" : ""}`}>
                  {digits.map((d, i) => (
                    <input
                      key={i}
                      id={i === 0 ? "lgO0" : undefined}
                      ref={(el) => {
                        boxes.current[i] = el;
                      }}
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      maxLength={i === 0 ? 6 : 1}
                      aria-label={`Digit ${i + 1}`}
                      value={d}
                      disabled={phoneStatus === "verifying"}
                      onChange={(e) => setDigit(i, e.target.value)}
                      onKeyDown={(e) => onBoxKey(i, e)}
                    />
                  ))}
                </div>
              </div>
              <p className={`lg-err${otpError || phoneError ? " on" : ""}`} role="alert">{otpError || phoneError}</p>
              <button className="btn" type="button" disabled={otp.length !== 6 || phoneStatus === "verifying"} aria-busy={phoneStatus === "verifying"} onClick={() => verifyOtp(otp)}>
                {phoneStatus === "verifying" ? "Checking…" : "Verify and continue"}
              </button>
              <p className="lg-resend">
                {cooldown > 0 ? (
                  <span>Resend code in {cooldown}s</span>
                ) : (
                  <button className="lg-link" type="button" onClick={sendOtp} disabled={phoneStatus === "sending"}>
                    {phoneStatus === "sending" ? "Sending…" : "Resend code"}
                  </button>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
