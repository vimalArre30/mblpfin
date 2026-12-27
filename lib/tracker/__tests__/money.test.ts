import { describe, expect, it } from "vitest";
import {
  accountTotals,
  closingFor,
  defaultAccountFor,
  loanMovesOut,
  sideOf,
  statementGap,
  transferProblem,
} from "../money";

const pot = { id: "w1", main_account_id: "hdfc", upi_account_id: "gpay", cash_account_id: "cash" };

describe("defaultAccountFor", () => {
  it("uses the UPI account for UPI-style payments", () => {
    expect(defaultAccountFor(pot, "GPay")).toBe("gpay");
    expect(defaultAccountFor(pot, "UPI")).toBe("gpay");
  });
  it("uses the cash account for cash", () => expect(defaultAccountFor(pot, "Cash")).toBe("cash"));
  it("falls back to the main account", () => {
    expect(defaultAccountFor(pot, "Card")).toBe("hdfc");
    expect(defaultAccountFor(pot)).toBe("hdfc");
    expect(defaultAccountFor({ id: "w2", main_account_id: "icici" }, "GPay")).toBe("icici");
  });
  it("returns null with no wallet or no accounts", () => {
    expect(defaultAccountFor(null)).toBeNull();
    expect(defaultAccountFor({ id: "w3" })).toBeNull();
  });
});

describe("loans", () => {
  it("knows which way money moves", () => {
    expect(loanMovesOut("lend")).toBe(true);
    expect(loanMovesOut("repay")).toBe(true);
    expect(loanMovesOut("got_back")).toBe(false);
    expect(loanMovesOut("borrow")).toBe(false);
  });
  it("puts a person on the side their balance says", () => {
    expect(sideOf(50000)).toBe("owed_to_you");
    expect(sideOf(-15000)).toBe("you_owe");
    expect(sideOf(0.01)).toBe("settled");
    expect(sideOf(0, true)).toBe("you_owe");
  });
});

describe("statementGap", () => {
  it("is statement minus app, to the paisa", () => {
    expect(statementGap(10000, -25000)).toBe(35000);
    expect(statementGap(10000, 25000)).toBe(-15000);
    expect(statementGap(67710.1, 32710.05)).toBe(35000.05);
  });
});

describe("closingFor", () => {
  it("records a chit that paid out more as a gain", () => {
    expect(closingFor(-6500, "Bangarpet chit")).toEqual({ entry_type: "income", amount: 6500, category: "Chit gain" });
  });
  it("records money lent that never came back as a cost", () => {
    expect(closingFor(2000, "Ram")).toEqual({ entry_type: "expense", amount: 2000, category: "Loan written off" });
  });
  it("has nothing to close at zero", () => expect(closingFor(0.001, "Ram")).toBeNull());
});

describe("transferProblem", () => {
  it("allows different wallets", () => expect(transferProblem("a", "b")).toBeNull());
  it("allows an internal move between two accounts of one pot", () =>
    expect(transferProblem("a", "a", "hdfc", "cash")).toBeNull());
  it("refuses the same pot and the same account", () =>
    expect(transferProblem("a", "a", "hdfc", "hdfc")).toBe("same_wallet_same_account"));
});

describe("accountTotals", () => {
  it("adds every pot's share in an account", () => {
    const m = accountTotals([
      { account_id: "icici", wallet_id: "farm", balance: -177460.79, entries: 1 },
      { account_id: "icici", wallet_id: "emergency", balance: 235193.91, entries: 1 },
      { account_id: null, wallet_id: "farm", balance: 10, entries: 1 },
    ]);
    expect(m.get("icici")).toBe(57733.12);
    expect(m.get(null)).toBe(10);
  });
});
