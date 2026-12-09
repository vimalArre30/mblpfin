export type NamedRef = { id: string; name: string };

export type ParseContext = {
  wallets: NamedRef[];
  categories: NamedRef[];
  /** YYYY-MM-DD in Asia/Kolkata */
  today: string;
};

export type EntryType = "expense" | "income" | "transfer";

export type ParsedEntry = {
  amount: number;
  entry_type: EntryType;
  description: string;
  wallet_id: string | null;
  to_wallet_id: string | null;
  category_id: string | null;
  date: string;
  confidence: Record<string, number>;
  /** Raw model output for this entry plus resolution hints; for debugging and the Inbox UI. */
  parsed: Record<string, unknown>;
};

export const LOW_CONFIDENCE = 0.7;
export const MAX_AMOUNT = 1_000_000;

export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function buildSystemPrompt(ctx: ParseContext): string {
  return `You are an expense parsing assistant for an Indian personal finance app.
The user sends a text or a voice-note transcript that may contain SEVERAL transactions. Return every one as a separate entry, in the order spoken.

For each entry return:
- amount: number in rupees. "four fifty" = 450, "twenty thousand" = 20000, "1.5k" = 1500, "2 lakh" = 200000. Handle "₹", "rs", "rupees", or a bare number.
- type: "expense" | "income" | "transfer". "got", "received", "credited", "salary", "refund" = income; "moved", "transferred", "sent to my" between two of the user's wallets = transfer; otherwise expense.
- description: short label, the merchant or purpose, Title Case (omit for transfers).
- wallet / to_wallet: the user's wallet names only, exactly as listed; null if none matches. For transfers wallet = source, to_wallet = destination.
- category: the user's category names only, exactly as listed; null if none fits (not for transfers).
- date: ISO YYYY-MM-DD. Today unless stated. Resolve "yesterday", "last Friday", "on the 12th", "Monday" relative to today in Asia/Kolkata. Never a future date: if the words imply the future, return today and set confidence.date to 0.3.
- confidence: object with numbers 0-1 for amount, type, wallet, category, date.
Tamil or mixed Tamil-English is common: "kudutha"/"kuduthen" = paid, "vanthuchu" = received, "panam" = money. Merchant names stay as spoken.

Return ONLY JSON: {"entries":[{"amount":0,"type":"expense","description":"","wallet":null,"to_wallet":null,"category":null,"date":"YYYY-MM-DD","confidence":{}}]}
No explanation, no markdown. If there is no transaction, return {"entries":[]}.

Available wallets: ${ctx.wallets.map((w) => w.name).join(", ") || "None"}
Available categories: ${ctx.categories.map((c) => c.name).join(", ") || "None"}
Today's date: ${ctx.today}`;
}

/** Exact, then case-insensitive, then prefix. More than one prefix match = ambiguous. */
export function resolveName(
  name: unknown,
  refs: NamedRef[]
): { id: string | null; hint?: string; ambiguous?: boolean } {
  if (typeof name !== "string" || !name.trim()) return { id: null };
  const n = name.trim();
  const exact = refs.find((r) => r.name === n);
  if (exact) return { id: exact.id };
  const lower = n.toLowerCase();
  const ci = refs.filter((r) => r.name.toLowerCase() === lower);
  if (ci.length === 1) return { id: ci[0].id };
  if (ci.length > 1) return { id: null, hint: n, ambiguous: true };
  const prefix = refs.filter((r) => r.name.toLowerCase().startsWith(lower));
  if (prefix.length === 1) return { id: prefix[0].id };
  if (prefix.length > 1) return { id: null, hint: n, ambiguous: true };
  return { id: null, hint: n };
}

function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  return JSON.parse(cleaned);
}

const clamp01 = (v: unknown, fallback: number) =>
  typeof v === "number" && v >= 0 && v <= 1 ? v : fallback;

/** Pure: turn raw model JSON into validated drafts. */
export function postProcess(raw: unknown, ctx: ParseContext): ParsedEntry[] {
  const list = (raw as { entries?: unknown[] })?.entries;
  if (!Array.isArray(list)) return [];
  const out: ParsedEntry[] = [];
  for (const item of list as Record<string, any>[]) {
    const amount = Number(item?.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue; // drop entries with no amount

    const type: EntryType =
      item.type === "income" || item.type === "transfer" ? item.type : "expense";
    const c = (item.confidence ?? {}) as Record<string, unknown>;
    const confidence: Record<string, number> = {
      amount: clamp01(c.amount, 0.9),
      type: clamp01(c.type, 0.9),
      wallet: clamp01(c.wallet, 0.9),
      category: clamp01(c.category, 0.9),
      date: clamp01(c.date, 0.9),
    };

    // Cap by flagging, never by altering.
    if (amount > MAX_AMOUNT) confidence.amount = Math.min(confidence.amount, 0.3);

    let date = typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : ctx.today;
    if (date > ctx.today) {
      date = ctx.today;
      confidence.date = Math.min(confidence.date, 0.3);
    }

    const w = resolveName(item.wallet, ctx.wallets);
    const tw = type === "transfer" ? resolveName(item.to_wallet, ctx.wallets) : { id: null };
    const cat = type === "transfer" ? { id: null } : resolveName(item.category, ctx.categories);
    if (!w.id) confidence.wallet = Math.min(confidence.wallet, 0.3);
    if (type === "transfer") confidence.category = 1; // not applicable
    else if (!cat.id) confidence.category = Math.min(confidence.category, 0.3);

    out.push({
      amount,
      entry_type: type,
      description: type === "transfer" ? "Transfer" : String(item.description ?? "").trim(),
      wallet_id: w.id,
      to_wallet_id: tw.id,
      category_id: cat.id,
      date,
      confidence,
      parsed: {
        ...item,
        ...(w.hint ? { wallet_hint: w.hint, wallet_ambiguous: !!w.ambiguous } : {}),
        ...("hint" in tw && tw.hint ? { to_wallet_hint: tw.hint } : {}),
        ...("hint" in cat && cat.hint ? { category_hint: cat.hint } : {}),
      },
    });
  }
  return out;
}

/** A field is "?" when confidence is low or its id is unresolved. */
export function isLow(entry: ParsedEntry, field: "wallet" | "category" | "date" | "amount"): boolean {
  const idMissing =
    (field === "wallet" && !entry.wallet_id) ||
    (field === "category" && entry.entry_type !== "transfer" && !entry.category_id);
  return idMissing || (entry.confidence[field] ?? 1) < LOW_CONFIDENCE;
}

export type Completer = (system: string, user: string) => Promise<string>;

/** Open-source model on Groq's free tier. */
export const groqCompleter: Completer = async (system, user) => {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY not set");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.PARSE_MODEL || "openai/gpt-oss-20b",
      max_completion_tokens: 3000,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Parse model ${res.status}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty response from parse model");
  return text;
};

export async function parseEntries(
  transcript: string,
  ctx: ParseContext,
  complete: Completer = groqCompleter
): Promise<ParsedEntry[]> {
  const system = buildSystemPrompt(ctx);
  let text: string;
  try {
    text = await complete(system, transcript);
  } catch (e) {
    text = await complete(system, transcript); // one retry on timeout / 5xx
  }
  return postProcess(extractJson(text), ctx);
}
