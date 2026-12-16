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
  askNumber: `Hi 👋 To verify, ${ASK_NUMBER}`,
  verificationExpired: `🔒 Your verification has expired. To re-verify, ${ASK_NUMBER}`,
  otpSent: "If that number has an MBL PFin account, an OTP is on its way by SMS. Type the 6-digit code here.",
  otpWrong: (left: number) => `That OTP doesn't match. ${left} attempt${left === 1 ? "" : "s"} left.`,
  otpDead: "That OTP is no longer valid. Type your account's phone number to get a new one.",
  otpLimit: "Too many OTP requests. Try again in an hour.",
  linked: "✅ *Verified.* Send a voice note or a text with what you spent or received. I'll show each entry here with *Add* and *Delete* buttons.\n\nReply *stop* to disconnect.",
  greeting: "Hi 👋 You're connected. Send a voice note or text with what you spent or received, e.g. \"Chai 50\" or \"paid 1200 plumber from cash\". I'll show each entry here with *Add* and *Delete* buttons.\n\nReply *stop* to disconnect.",
  stopped: `Disconnected. Your entries are untouched. To reconnect, ${ASK_NUMBER}`,
  added: (line: string) => `✅ *Added* · ${line}`,
  deleted: (line: string) => `🗑 *Deleted* · ${line}.`,
  alreadyAdded: "That entry is already added. To remove it, delete it in the MBL PFin app.",
  alreadyDeleted: "That entry was already deleted.",
  expired: "That entry expired after 7 days. Send it again if you still want it.",
  cantAdd: (why: string) => `Couldn't add that entry (${why}). Send it again with the right details.`,
  noAmount: "🤔 I couldn't find an amount in that. Try again with the amount, e.g. \"paid 1200 plumber from cash\".",
  tooLong: "That voice note is longer than 2 minutes. Send a shorter one — up to 10 entries at a time works best.",
  tooMany: "That's more than 10 entries in one message. Send them in two or three messages.",
  unsupported: "Voice notes and text only for now — I can't read photos or documents yet.",
  rateLimited: "⏸ That's a lot of messages in a few minutes. Wait 10 minutes and try again.",
  serverError: "⚠️ Something went wrong on our side. Try again in a minute.",
  entryLimit: "You've reached the Free plan's 250 entries. Upgrade at mblpfin.com/pro to keep logging.",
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
  const transfer = r.entry_type === "transfer";
  const wallet = transfer ? `${r.wallet ?? "?"} → ${r.to_wallet ?? "?"}` : (r.wallet ?? "?");
  const lines = [
    `Amount: ${r.entry_type === "income" ? "+" : ""}${inr(r.amount)}`,
    `Wallet: ${wallet}`,
    `Description: ${r.description || (transfer ? "Transfer" : "Entry")}`,
  ];
  const d = shortDate(r.date, today);
  if (d) lines.push(`Date: ${d}`);
  return lines.join("\n");
}
