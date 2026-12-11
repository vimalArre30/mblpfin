import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toE164 } from "./phone";
import { R } from "./replies";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const MAX_SENDS_PER_HOUR = 3;

/** The app's own phone OTP login, used only to prove who owns the account. */
export type Otp = {
  send: (phone: string) => Promise<void>;
  /** The user id when the code is right, else null. */
  verify: (phone: string, code: string) => Promise<string | null>;
};

const authClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

export const supabaseOtp: Otp = {
  async send(phone) {
    // shouldCreateUser: false — chatting with the bot must never create an account.
    const { error } = await authClient().auth.signInWithOtp({ phone, options: { shouldCreateUser: false } });
    // An unknown number is not reported, so the bot can't be used to look up who has an account.
    if (error && !/signups not allowed/i.test(error.message)) throw new Error(`OTP send failed: ${error.message}`);
  },
  async verify(phone, code) {
    const client = authClient();
    const { data, error } = await client.auth.verifyOtp({ phone, token: code, type: "sms" });
    if (error || !data.user) return null;
    await client.auth.signOut({ scope: "local" }); // the session itself is not needed
    return data.user.id;
  },
};

const PHONE_RE = /^\+?[0-9][0-9\s\-()]{8,17}$/;
const CODE_RE = /^[0-9]{3}\s?[0-9]{3}$/;

type Deps = { db: SupabaseClient; otp: Otp; now: () => Date };
type Result = { outcome: string; text: string; userId?: string };

/** One message from a number that is not verified: an account number, an OTP, or anything else. */
export async function handleVerification(d: Deps, sender: string, text: string): Promise<Result> {
  if (CODE_RE.test(text)) return checkOtp(d, sender, text.replace(/\s/g, ""));
  const account = PHONE_RE.test(text) ? toE164(text) : null;
  if (!account) return { outcome: "not_linked", text: R.askNumber };

  const since = new Date(d.now().getTime() - 3600_000).toISOString();
  for (const [column, value] of [["phone_e164", sender], ["account_phone", account]]) {
    const { count } = await d.db
      .from("whatsapp_otp_sends")
      .select("id", { count: "exact", head: true })
      .eq(column, value)
      .gte("sent_at", since);
    if ((count ?? 0) >= MAX_SENDS_PER_HOUR) return { outcome: "otp_limit", text: R.otpLimit };
  }

  const sent_at = d.now().toISOString();
  await d.db.from("whatsapp_otp_sends").insert({ phone_e164: sender, account_phone: account, sent_at });
  await d.otp.send(account);
  const { error } = await d.db
    .from("whatsapp_otp_sessions")
    .upsert({ phone_e164: sender, account_phone: account, attempts: 0, sent_at }, { onConflict: "phone_e164" });
  if (error) throw new Error(`OTP session failed: ${error.message}`);
  return { outcome: "otp_sent", text: R.otpSent };
}

async function checkOtp(d: Deps, sender: string, code: string): Promise<Result> {
  const { data: s } = await d.db
    .from("whatsapp_otp_sessions")
    .select("account_phone, attempts, sent_at")
    .eq("phone_e164", sender)
    .maybeSingle();
  if (!s) return { outcome: "not_linked", text: R.askNumber };
  if (s.attempts >= MAX_ATTEMPTS || d.now().getTime() - new Date(s.sent_at).getTime() > OTP_TTL_MS) {
    return { outcome: "otp_dead", text: R.otpDead };
  }

  const userId = await d.otp.verify(s.account_phone, code);
  if (!userId) {
    await d.db.from("whatsapp_otp_sessions").update({ attempts: s.attempts + 1 }).eq("phone_e164", sender);
    const left = MAX_ATTEMPTS - s.attempts - 1;
    return left > 0 ? { outcome: "otp_wrong", text: R.otpWrong(left) } : { outcome: "otp_dead", text: R.otpDead };
  }

  const now = d.now().toISOString();
  const { error } = await d.db
    .from("whatsapp_links")
    .upsert({ user_id: userId, phone_e164: sender, verified_at: now, last_message_at: now }, { onConflict: "user_id" });
  if (error) throw new Error(`link upsert failed: ${error.message}`);
  await d.db.from("whatsapp_otp_sessions").delete().eq("phone_e164", sender);
  return { outcome: "linked", text: R.linked, userId };
}
