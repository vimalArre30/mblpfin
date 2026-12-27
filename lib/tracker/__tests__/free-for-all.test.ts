import { describe, it, expect } from "vitest";
import { FREE_FOR_ALL, hasFullAccess, isAtFreeLimit, type UserProfile } from "@/lib/tracker/plan";
import { parseEntry } from "@/components/site/ledgerDemo";

const freeUser = (entry_count: number): UserProfile => ({ plan: "free", plan_expires_at: null, entry_count });

describe("free for the first 1,000 people", () => {
  it("is switched on", () => {
    expect(FREE_FOR_ALL).toBe(true);
  });
  it("never blocks a free user, even far past the old 250 cap", () => {
    expect(isAtFreeLimit(freeUser(0))).toBe(false);
    expect(isAtFreeLimit(freeUser(250))).toBe(false);
    expect(isAtFreeLimit(freeUser(10_000))).toBe(false);
  });
  it("gives everyone full access, with or without a profile row", () => {
    expect(hasFullAccess(freeUser(300))).toBe(true);
    expect(hasFullAccess(null)).toBe(true);
  });
});

describe("home page demo parser", () => {
  it("reads amount, category and wallet", () => {
    expect(parseEntry("Swiggy 380 on credit card")).toMatchObject({ amt: 380, cat: "Eating out", wal: "Card", type: "e" });
  });
  it("spots income", () => {
    expect(parseEntry("Received 65000 salary in HDFC")).toMatchObject({ amt: 65000, cat: "Salary", wal: "HDFC", type: "i" });
  });
  it("understands k and lakh", () => {
    expect(parseEntry("rent 25k from SBI").amt).toBe(25000);
    expect(parseEntry("1 lakh to savings transfer").amt).toBe(100000);
  });
  it("defaults the wallet to cash and asks for an amount when there is none", () => {
    expect(parseEntry("Auto 120").wal).toBe("Cash");
    expect(parseEntry("chai with friends").amt).toBeNull();
  });
});
