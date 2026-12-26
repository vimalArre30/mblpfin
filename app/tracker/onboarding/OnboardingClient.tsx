"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { track } from "@/lib/analytics/track";
import AuthSide from "@/components/site/AuthSide";

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export default function OnboardingClient({
  userPhone,
  initialName,
  initialUsername,
  nextPath = "/tracker/dashboard",
}: {
  userPhone: string;
  initialName: string;
  initialUsername: string;
  nextPath?: string;
}) {
  const router = useRouter();

  // GA4: onboarding screen shown (once per mount)
  useEffect(() => {
    track("onboarding_begin");
  }, []);

  const [name, setName] = useState(initialName);
  const [username, setUsername] = useState(initialUsername);
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken" | "invalid"
  >("idle");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nameOk = name.trim().length >= 1 && name.trim().length <= 60;
  const usernameFormatOk = USERNAME_PATTERN.test(username);
  const usernameOk = usernameFormatOk && usernameStatus === "available";
  const canSubmit = nameOk && usernameOk && !submitting;

  // Debounced username availability check.
  useEffect(() => {
    if (checkTimer.current) clearTimeout(checkTimer.current);
    if (!username) {
      setUsernameStatus("idle");
      return;
    }
    if (!usernameFormatOk) {
      setUsernameStatus("invalid");
      return;
    }
    setUsernameStatus("checking");
    checkTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/tracker/onboarding?username=${encodeURIComponent(username)}`,
          { method: "GET" }
        );
        const data = await res.json();
        setUsernameStatus(data.available ? "available" : "taken");
      } catch {
        setUsernameStatus("idle");
      }
    }, 350);
    return () => {
      if (checkTimer.current) clearTimeout(checkTimer.current);
    };
  }, [username, usernameFormatOk]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");

    const res = await fetch("/api/tracker/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), username: username.trim() }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to save profile. Please try again.");
      setSubmitting(false);
      return;
    }

    track("onboarding_complete", { has_username: username.trim().length > 0 });
    router.push(nextPath);
    router.refresh();
  }

  const usernameHelp = (() => {
    if (!username) return "3 to 20 characters. Lowercase letters, numbers and underscore.";
    if (usernameStatus === "invalid")
      return "Only lowercase letters, numbers and underscore, 3 to 20 characters.";
    if (usernameStatus === "checking") return "Checking availability…";
    if (usernameStatus === "taken") return "That username is taken.";
    if (usernameStatus === "available") return "Available";
    return "3 to 20 characters. Lowercase letters, numbers and underscore.";
  })();

  const usernameHelpClass =
    usernameStatus === "available"
      ? " ok"
      : usernameStatus === "taken" || usernameStatus === "invalid"
      ? " bad"
      : "";

  // New public-site design (SiteChrome adds header and footer). Same fields,
  // same availability check and same POST /api/tracker/onboarding as before.
  return (
    <div className="lgpage">
      <div className="wrap lg-grid">
        <AuthSide />
        <div className="lg-card" aria-live="polite">
          <div className="lg-tab">
            <span>New account</span>
            <span>mblpfin.com</span>
          </div>
          <form className="lg-step on" onSubmit={handleSubmit}>
            <h2>Welcome. One last thing.</h2>
            <p className="sub">
              What should we call you? You can change this later in Settings.
              {userPhone ? <><br />Signed in as {userPhone}</> : null}
            </p>
            <div className="lg-field">
              <label htmlFor="obName">Your name</label>
              <input
                id="obName"
                className="lg-in"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                maxLength={60}
                autoComplete="name"
                autoFocus
              />
            </div>
            <div className="lg-field">
              <label htmlFor="obUser">Username</label>
              <div className="lg-at">
                <span>@</span>
                <input
                  id="obUser"
                  className="lg-in"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  placeholder="priya_s"
                  maxLength={20}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="obUserHelp"
                />
              </div>
              <p id="obUserHelp" className={`lg-help${usernameHelpClass}`}>{usernameHelp}</p>
            </div>
            <p className={`lg-err${error ? " on" : ""}`} role="alert">{error}</p>
            <button className="btn" type="submit" disabled={!canSubmit}>
              {submitting ? "Saving…" : "Start tracking"}
            </button>
            <p className="lg-fine">
              These details stay private. Read our <a href="/privacy">Privacy Policy</a>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
