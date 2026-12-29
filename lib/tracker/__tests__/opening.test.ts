import { describe, expect, it } from "vitest";
import { defaultOpeningDate, openingEntry } from "../opening";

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
