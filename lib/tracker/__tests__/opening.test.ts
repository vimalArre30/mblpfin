import { describe, expect, it } from "vitest";
import { cleanOpeningLines, defaultOpeningDate, openingEntry, splitAdjustments } from "../opening";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("openingEntry", () => {
  it("credits a positive balance", () => {
    expect(openingEntry(309873)).toEqual({ amount: 309873, type: "credit" });
  });
  it("debits a negative balance", () => {
    expect(openingEntry(-1500.5)).toEqual({ amount: -1500.5, type: "debit" });
  });
  it("rounds to paise", () => {
    expect(openingEntry(10.006)?.amount).toBe(10.01);
  });
  it("treats zero as remove", () => {
    expect(openingEntry(0)).toEqual({ amount: 0, type: "credit" });
    expect(openingEntry(-0.001)).toEqual({ amount: 0, type: "credit" });
  });
  it("rejects junk", () => {
    expect(openingEntry(NaN)).toBeNull();
    expect(openingEntry(Infinity)).toBeNull();
  });
});

describe("defaultOpeningDate", () => {
  it("is the day before the first entry", () => {
    expect(defaultOpeningDate("2026-01-01", "2026-12-29")).toBe("2025-12-31");
    expect(defaultOpeningDate("2026-03-01", "2026-12-29")).toBe("2026-02-28");
  });
  it("is today with no entries", () => {
    expect(defaultOpeningDate(null, "2026-12-29")).toBe("2026-12-29");
  });
});

describe("cleanOpeningLines", () => {
  it("keeps one line per pot and drops zeros", () => {
    const r = cleanOpeningLines([
      { wallet_id: A, amount: 1400000 },
      { wallet_id: B, amount: "800000" },
      { wallet_id: B, amount: 0, holding: "Nothing" },
    ]);
    expect(r).toEqual({
      lines: [
        { wallet_id: A, amount: 1400000, type: "credit", holding: null },
        { wallet_id: B, amount: 800000, type: "credit", holding: null },
      ],
    });
  });
  it("lets one fund be split across pots", () => {
    const r = cleanOpeningLines([
      { wallet_id: A, amount: 500000, holding: " SBI  Gold Fund " },
      { wallet_id: B, amount: 300000, holding: "SBI Gold Fund" },
    ]);
    expect("lines" in r && r.lines.map((l) => [l.wallet_id, l.holding])).toEqual([
      [A, "SBI Gold Fund"],
      [B, "SBI Gold Fund"],
    ]);
  });
  it("refuses the same fund twice for one pot", () => {
    const r = cleanOpeningLines([
      { wallet_id: A, amount: 1, holding: "SBI Gold Fund" },
      { wallet_id: A, amount: 2, holding: "sbi gold fund" },
    ]);
    expect("error" in r).toBe(true);
  });
  it("refuses the same pot twice without funds", () => {
    expect("error" in cleanOpeningLines([{ wallet_id: A, amount: 1 }, { wallet_id: A, amount: 2 }])).toBe(true);
  });
  it("needs a pot and a number", () => {
    expect(cleanOpeningLines([{ wallet_id: "x", amount: 5 }])).toEqual({ error: "Pick the pot for each line." });
    expect(cleanOpeningLines([{ wallet_id: A, amount: "abc" }])).toEqual({ error: "Each line needs an amount as a number." });
    expect(cleanOpeningLines("nope")).toEqual({ error: "lines_required" });
  });
  it("allows an empty list (removes the opening balance)", () => {
    expect(cleanOpeningLines([])).toEqual({ lines: [] });
  });
});

describe("splitAdjustments", () => {
  it("adjusts only the pots that are off", () => {
    // ICICI: app Farm 1,93,539 · Emergency 2,35,194 · HDFC PL 1,56,516; bank says 6,00,000
    const cur = new Map([
      [A, 193539.21],
      [B, 235193.91],
      ["c", 156515.67],
    ]);
    const r = splitAdjustments(
      [
        { wallet_id: A, target: 200000 },
        { wallet_id: B, target: 240000 },
        { wallet_id: "c", target: 156515.67 },
        { wallet_id: "d", target: 4000 },
      ],
      cur,
    );
    expect(r).toEqual([
      { wallet_id: A, gap: 6460.79, from: 193539.21, to: 200000 },
      { wallet_id: B, gap: 4806.09, from: 235193.91, to: 240000 },
      { wallet_id: "d", gap: 4000, from: 0, to: 4000 },
    ]);
  });
});
