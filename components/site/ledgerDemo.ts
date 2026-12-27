/**
 * "Say it. Watch it get written down." demo on the home page.
 * Runs entirely in the browser with simple rules; nothing is saved.
 * Returns a cleanup function, or null when the demo isn't on the page.
 */
import { listen } from "../../lib/voice/listen";

const CATS: Array<[RegExp, string]> = [
  [/zomato|swiggy|dinner|lunch|breakfast|restaurant|cafe|coffee|chai|tea|snack/i, "Eating out"],
  [/grocer|zepto|blinkit|bigbasket|instamart|vegetable|milk/i, "Groceries"],
  [/petrol|diesel|fuel/i, "Fuel"],
  [/uber|ola|auto|rapido|metro|bus|cab|train|flight/i, "Transport"],
  [/electric|internet|wifi|broadband|recharge|gas|water|bill/i, "Bills"],
  [/rent/i, "Rent"],
  [/salary|stipend|bonus/i, "Salary"],
  [/freelance|invoice|client/i, "Income"],
  [/movie|netflix|spotify|hotstar|prime/i, "Entertainment"],
  [/doctor|medicine|pharmacy|hospital|gym/i, "Health"],
  [/amazon|flipkart|myntra|shopping|clothes|shoes/i, "Shopping"],
  [/sip|mutual fund|stocks|invest/i, "Investments"],
];
const WALLETS: Array<[RegExp, string]> = [
  [/hdfc/i, "HDFC"], [/sbi/i, "SBI"], [/icici/i, "ICICI"], [/axis/i, "Axis"], [/kotak/i, "Kotak"],
  [/credit card|card/i, "Card"], [/upi|gpay|phonepe|paytm/i, "UPI"], [/cash/i, "Cash"], [/saving/i, "Savings"],
];
const MULT: Record<string, number> = { thousand: 1000, thousands: 1000, k: 1000, lakh: 100000, lakhs: 100000, crore: 10000000, hundred: 100 };
/** Same ceiling as an entry in the app. */
export const DEMO_MAX = 1500000;
// money coming in, including the common misspelling "recieved"
const INCOME = /\bre(?:cei|cie)(?:ve|ved|ving|pt)\b|\brecd\b|salary|stipend|bonus|\bgot\s+(?:paid|back|₹|rs|\d)|credited|earned|refund|cashback|freelance payment/i;

export type ParsedEntry = { amt: number | null; what: string; cat: string; wal: string; type: "e" | "i" | "t" };

/** Speech can write 10,000 as "10 000" (or "1 00 000"): make it one number again. */
export function joinDigits(s: string): string {
  return s.replace(/(?<![\d.,])\d{1,3}(?:\s\d{2})*\s\d{3}(?![\d])/g, (run) => run.replace(/\s/g, ""));
}

export function parseEntry(s: string): ParsedEntry {
  const t = joinDigits(s).replace(/,/g, "").trim();
  const m = t.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(k|thousands|thousand|lakhs|lakh|crore|hundred)?\b/i);
  const amt = m ? Math.round(parseFloat(m[1]) * (m[2] ? MULT[m[2].toLowerCase()] : 1)) : null;
  const inc = INCOME.test(t);
  const tr = /\btransfer|moved?\b/i.test(t);
  let cat = "Other";
  for (const [re, name] of CATS) if (re.test(t)) { cat = name; break; }
  if (tr) cat = "Transfer";
  else if (inc && cat === "Other") cat = "Income";
  const w: string[] = [];
  WALLETS.forEach(([re, name]) => { if (re.test(t) && !w.includes(name)) w.push(name); });
  let what = t
    .replace(m ? m[0] : "", "")
    .replace(/\b(i|received|recieved|paid|spent|spend|for|on|from|in|to|via|using|with|received|got|my|the|a|rs|rupees|account|wallet|card|credit|cash|upi|hdfc|sbi|icici|axis|kotak|gpay|phonepe|paytm|yesterday|today|transfer|moved?)\b/gi, " ")
    .replace(/[₹]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (inc) what = what.replace(/\b(back|paid|got)\b/gi, "").trim();
  if (!what) what = inc ? "Money received" : cat;
  what = what.charAt(0).toUpperCase() + what.slice(1);
  return { amt, what, cat, wal: w.length ? w.join(" to ") : "Cash", type: tr ? "t" : inc ? "i" : "e" };
}

/** 100000 reads as 1,00,000. Only whole-rupee runs change; decimals are left alone. */
export function withCommas(s: string): string {
  return s.replace(/(?<![\d.])\d[\d,]*/g, (run) => {
    const tail = run.endsWith(",") ? "," : "";
    const n = run.replace(/,/g, "");
    const head = n.slice(0, -3).replace(/\B(?=(\d\d)+(?!\d))/g, ",");
    return (n.length > 3 ? head + "," + n.slice(-3) : n) + tail;
  });
}

type SR = {
  lang: string; interimResults: boolean; start(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};

export function setupLedgerDemo(root: HTMLElement): (() => void) | null {
  const form = root.querySelector<HTMLFormElement>("#speak");
  const lines = root.querySelector<HTMLOListElement>("#lines");
  const tot = root.querySelector<HTMLElement>("#ltotal");
  const status = root.querySelector<HTMLElement>("#status");
  const inp = root.querySelector<HTMLInputElement>("#say");
  const mic = root.querySelector<HTMLButtonElement>("#micBtn");
  if (!form || !lines || !tot || !status || !inp || !mic) return null;
  let spent = 2340;
  const fmt = (n: number) => n.toLocaleString("en-IN");

  const write = (s: string) => {
    const r = parseEntry(s);
    if (!r.amt) { status.textContent = "No amount heard. Try something like “auto 120 cash”."; return; }
    if (r.amt > DEMO_MAX) { status.textContent = `Entries can be up to ₹${fmt(DEMO_MAX)}. Try a smaller amount.`; return; }
    const li = document.createElement("li");
    li.className = "line new";
    const d = new Date();
    const dd = d.getDate() + " " + d.toLocaleString("en-IN", { month: "short" });
    const sd = document.createElement("span"); sd.className = "d"; sd.textContent = dd;
    const sw = document.createElement("span"); sw.className = "w"; sw.textContent = r.what;
    [r.cat, r.wal].forEach((x) => { const i = document.createElement("i"); i.textContent = x; sw.appendChild(i); });
    const sa = document.createElement("span"); sa.className = "a";
    sa.textContent = (r.type === "i" ? "+ " : r.type === "t" ? "⇄ " : "− ") + "₹" + fmt(r.amt);
    if (r.type === "i") sa.classList.add("in");
    if (r.type === "t") sa.style.color = "var(--blue)";
    li.append(sd, sw, sa);
    lines.insertBefore(li, lines.firstChild);
    while (lines.children.length > 6) lines.removeChild(lines.lastChild!);
    if (r.type === "e") { spent += r.amt; tot.textContent = "₹" + fmt(spent); }
    status.textContent = `Written down: ${r.what}, ₹${fmt(r.amt)}, ${r.cat}, ${r.wal}.`;
    inp.value = "";
  };

  // reformat as they type, keeping the cursor after the same digit
  const onType = () => {
    const v = withCommas(inp.value);
    if (v === inp.value) return;
    const at = inp.selectionStart ?? inp.value.length;
    let seen = inp.value.slice(0, at).replace(/,/g, "").length;
    inp.value = v;
    let i = 0;
    for (; i < v.length && seen > 0; i++) if (v[i] !== ",") seen--;
    inp.setSelectionRange(i, i);
  };
  const onSubmit = (e: Event) => { e.preventDefault(); if (inp.value.trim()) write(inp.value); else inp.focus(); };
  const sayButtons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-say]"));
  const onSay = (e: Event) => write((e.currentTarget as HTMLButtonElement).dataset.say || "");
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
  let rec: ReturnType<typeof listen> | null = null;
  const micOff = () => { rec = null; mic.classList.remove("live"); mic.setAttribute("aria-label", "Speak an expense"); };
  const onMic = () => {
    if (!Rec) { status.textContent = "Voice in this demo needs Chrome or Edge. Type your expense instead; the app itself takes voice on the web."; inp.focus(); return; }
    if (rec) { rec.stop(); return; }
    const r = new Rec(); r.lang = "en-IN"; r.interimResults = true;
    mic.classList.add("live"); mic.setAttribute("aria-label", "Stop listening");
    status.textContent = "Listening. Say something like “paid 450 for groceries from HDFC”.";
    let failed = false;
    try {
      rec = listen(r, {
        text: (s) => { inp.value = withCommas(joinDigits(s)); },
        error: (code) => { failed = true; status.textContent = code === "not-allowed" ? "Microphone access is blocked. Allow it in your browser settings, or type instead." : "Nothing came through. Try again, or type it."; },
        done: (s) => { micOff(); if (s) write(s); else if (!failed) status.textContent = "Nothing came through. Try again, or type it."; },
      });
    } catch { micOff(); status.textContent = "Nothing came through. Try again, or type it."; }
  };
  form.addEventListener("submit", onSubmit);
  inp.addEventListener("input", onType);
  sayButtons.forEach((b) => b.addEventListener("click", onSay));
  mic.addEventListener("click", onMic);
  return () => {
    form.removeEventListener("submit", onSubmit);
    inp.removeEventListener("input", onType);
    sayButtons.forEach((b) => b.removeEventListener("click", onSay));
    mic.removeEventListener("click", onMic);
    rec?.cancel();
  };
}
