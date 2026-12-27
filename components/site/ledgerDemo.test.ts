import { describe, expect, it } from "vitest";
import { parseEntry } from "./ledgerDemo";

describe("home demo amounts", () => {
  it.each([
    ["got 10 000", 10000],
    ["received 1 00 000 salary", 100000],
    ["got 10k", 10000],
    ["got 10 thousand", 10000],
    ["got 10,000", 10000],
    ["auto 120 cash", 120],
  ])("%s", (said, amt) => {
    expect(parseEntry(said).amt).toBe(amt);
  });
});
