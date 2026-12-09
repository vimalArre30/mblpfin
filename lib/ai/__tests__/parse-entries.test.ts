import { describe, expect, it } from "vitest";
import { parseEntries, postProcess, resolveName, isLow, type ParseContext } from "../parse-entries";

const ctx: ParseContext = {
  today: "2026-11-24",
  wallets: [
    { id: "w-cash", name: "Cash" },
    { id: "w-pbv-c", name: "PBV Current" },
    { id: "w-pbv-s", name: "PBV Savings" },
    { id: "w-hdfc", name: "HDFC Credit Card" },
  ],
  categories: [
    { id: "c-food", name: "Food" },
    { id: "c-fuel", name: "Fuel" },
    { id: "c-sal", name: "Salary" },
  ],
};
const fake = (json: unknown) => async () => JSON.stringify(json);

describe("resolveName", () => {
  it("exact, case-insensitive, unique prefix", () => {
    expect(resolveName("Cash", ctx.wallets).id).toBe("w-cash");
    expect(resolveName("cash", ctx.wallets).id).toBe("w-cash");
    expect(resolveName("hdfc", ctx.wallets).id).toBe("w-hdfc");
  });
  it("ambiguous prefix stays unresolved with a hint", () => {
    expect(resolveName("PBV", ctx.wallets)).toEqual({ id: null, hint: "PBV", ambiguous: true });
  });
  it("unknown / empty", () => {
    expect(resolveName("Paytm", ctx.wallets)).toEqual({ id: null, hint: "Paytm" });
    expect(resolveName(null, ctx.wallets)).toEqual({ id: null });
  });
});

describe("parseEntries — typed text", () => {
  it("parses several entries from one message", async () => {
    const entries = await parseEntries(
      "paid 450 zomato from cash, got salary 50000 in pbv current",
      ctx,
      fake({
        entries: [
          { amount: 450, type: "expense", description: "Zomato", wallet: "cash", category: "Food", date: "2026-11-24", confidence: { amount: 0.99, wallet: 0.95, category: 0.9 } },
          { amount: 50000, type: "income", description: "Salary", wallet: "PBV Current", category: "Salary", date: "2026-11-24", confidence: { amount: 0.99 } },
        ],
      })
    );
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ amount: 450, entry_type: "expense", wallet_id: "w-cash", category_id: "c-food" });
    expect(entries[1]).toMatchObject({ amount: 50000, entry_type: "income", wallet_id: "w-pbv-c", category_id: "c-sal" });
  });

  it("handles a code-fenced response", async () => {
    const complete = async () => '```json\n{"entries":[{"amount":100,"type":"expense","description":"Tea","wallet":"Cash","category":null,"date":"2026-11-24"}]}\n```';
    const [e] = await parseEntries("tea 100", ctx, complete);
    expect(e.amount).toBe(100);
    expect(e.category_id).toBeNull();
  });
});

describe("parseEntries — transcribed voice", () => {
  // Whisper-style output: lowercase, no punctuation, code-mixed.
  it("resolves dates, Tamil-English phrasing and low-confidence wallet", async () => {
    const transcript = "yesterday petrol ku 800 kuduthen pbv la irundhu and monday swiggy 350";
    const entries = await parseEntries(
      transcript,
      ctx,
      fake({
        entries: [
          { amount: 800, type: "expense", description: "Petrol", wallet: "PBV", category: "Fuel", date: "2026-11-23", confidence: { amount: 0.95, wallet: 0.5, category: 0.95, date: 0.9 } },
          { amount: 350, type: "expense", description: "Swiggy", wallet: null, category: "Food", date: "2026-11-23", confidence: { amount: 0.9 } },
        ],
      })
    );
    expect(entries[0].date).toBe("2026-11-23");
    expect(entries[0].wallet_id).toBeNull(); // "PBV" matches two wallets
    expect(entries[0].parsed).toMatchObject({ wallet_hint: "PBV", wallet_ambiguous: true });
    expect(isLow(entries[0], "wallet")).toBe(true);
    expect(isLow(entries[0], "category")).toBe(false);
    expect(isLow(entries[1], "wallet")).toBe(true);
  });

  it("retries once if the model call fails", async () => {
    let calls = 0;
    const complete = async () => {
      if (++calls === 1) throw new Error("timeout");
      return JSON.stringify({ entries: [{ amount: 10, type: "expense", wallet: "Cash" }] });
    };
    expect(await parseEntries("ten rupees", ctx, complete)).toHaveLength(1);
    expect(calls).toBe(2);
  });
});

describe("postProcess guards", () => {
  it("drops entries without a positive amount", () => {
    expect(postProcess({ entries: [{ amount: 0 }, { amount: -5 }, { description: "x" }, { amount: "abc" }] }, ctx)).toEqual([]);
    expect(postProcess({ entries: "nope" }, ctx)).toEqual([]);
    expect(postProcess(null, ctx)).toEqual([]);
  });
  it("clamps future dates to today and flags confidence", () => {
    const [e] = postProcess({ entries: [{ amount: 10, wallet: "Cash", date: "2026-12-30", confidence: { date: 0.95 } }] }, ctx);
    expect(e.date).toBe("2026-11-24");
    expect(e.confidence.date).toBe(0.3);
  });
  it("flags huge amounts without altering them", () => {
    const [e] = postProcess({ entries: [{ amount: 5_000_000, wallet: "Cash" }] }, ctx);
    expect(e.amount).toBe(5_000_000);
    expect(e.confidence.amount).toBe(0.3);
  });
  it("transfers resolve both wallets and need no category", () => {
    const [e] = postProcess({ entries: [{ amount: 5000, type: "transfer", wallet: "Cash", to_wallet: "PBV Savings" }] }, ctx);
    expect(e).toMatchObject({ entry_type: "transfer", wallet_id: "w-cash", to_wallet_id: "w-pbv-s", category_id: null });
    expect(isLow(e, "category")).toBe(false);
  });
});
