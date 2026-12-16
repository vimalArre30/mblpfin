// WhatsApp reply copy. `*x*` is WhatsApp bold. Every reply that captured nothing says so.

export function inr(n: number): string {
  return "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
}

export function shortDate(iso: string, today: string): string {
  if (iso === today) return "";
  const d = new Date(iso + "T00:00:00Z");
  const t = new Date(today + "T00:00:00Z");
  if (t.getTime() - d.getTime() === 86_400_000) return "yesterday";
  return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;
}

const ASK_NUMBER = "type the phone number of your MBL PFin account and I'll send an OTP to it by SMS.";

export const R = {
  held: "I've kept your last message and will show it once you're verified.",
  askNumber: `Hi 👋 To verify, ${ASK_NUMBER} Nothing was saved.`,
  verificationExpired: `🔒 Your verification has expired. To re-verify, ${ASK_NUMBER} Nothing was saved.`,
  otpSent: "If that number has an MBL PFin account, an OTP is on its way by SMS. Type the 6-digit code here.",
  otpWrong: (left: number) => `That OTP doesn't match. ${left} attempt${left === 1 ? "" : "s"} left.`,
  otpDead: "That OTP is no longer valid. Type your account's phone number to get a new one.",
  otpLimit: "Too many OTP requests. Try again in an hour.",
  linked: "✅ *Verified.* Send a voice note or a text with what you spent or received. I'll show each entry here with *Add* and *Delete* buttons.\n\nReply *stop* to disconnect.",
  greeting: "Hi 👋 You're connected. Send a voice note or text with what you spent or received, e.g. \"Chai 50\" or \"paid 1200 plumber from cash\". I'll show each entry here with *Add* and *Delete* buttons.\n\nReply *stop* to disconnect.",
  stopped: `Disconnected. Your entries are untouched. To reconnect, ${ASK_NUMBER}`,
  added: (line: string) => `✅ *Added* · ${line}`,
  deleted: (line: string) => `🗑 *Deleted* · ${line}. Nothing was saved.`,
  alreadyAdded: "That entry is already added. To remove it, delete it in the MBL PFin app.",
  alreadyDeleted: "That entry was already deleted.",
  expired: "That entry expired after 7 days. Send it again if you still want it.",
  cantAdd: (why: string) => `Couldn't add that entry (${why}). Send it again with the right details.`,
  noAmount: "🤔 I couldn't find an amount in that. Try again with the amount, e.g. \"paid 1200 plumber from cash\". Nothing was saved.",
  tooLong: "That voice note is longer than 2 minutes. Send a shorter one — up to 10 entries at a time works best. Nothing was saved.",
  tooMany: "That's more than 10 entries in one message. Send them in two or three messages. Nothing was saved.",
  unsupported: "Voice notes and text only for now — I can't read photos or documents yet. Nothing was saved.",
  rateLimited: "⏸ That's a lot of messages in a few minutes. Wait 10 minutes and try again. Nothing was saved.",
  serverError: "⚠️ Something went wrong on our side. Nothing was saved — try again in a minute.",
  entryLimit: "Nothing saved — you've reached the Free plan's 250 entries. Upgrade at mblpfin.com/pro to keep logging.",
};

export type SummaryRow = {
  position: number;
  entry_type: "expense" | "income" | "transfer";
  amount: number;
  description: string;
  wallet?: string | null;
  to_wallet?: string | null;
  category?: string | null;
  date: string;
};

export function entryLine(r: SummaryRow, today: string): string {
  const d = shortDate(r.date, today);
  const dd = d ? ` · ${d}` : "";
  if (r.entry_type === "transfer") {
    return `${inr(r.amount)} ${r.wallet ?? "wallet?"} → ${r.to_wallet ?? "wallet?"} (transfer)${dd}`;
  }
  const sign = r.entry_type === "income" ? "+" : "−";
  return `${sign}${inr(r.amount)} ${r.description || "Entry"} · ${r.wallet ?? "wallet?"} · ${r.category ?? "no category"}${dd}`;
}
