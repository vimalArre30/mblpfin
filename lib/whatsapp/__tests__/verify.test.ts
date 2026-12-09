import { describe, expect, it } from "vitest";
import { fromMeta, maskPhone, toE164 } from "../phone";

describe("phone", () => {
  it("normalises Indian and international input", () => {
    expect(toE164("98765 43210")).toBe("+919876543210");
    expect(toE164("09876543210")).toBe("+919876543210");
    expect(toE164("+1 555-817-2020")).toBe("+15558172020");
    expect(toE164("123")).toBeNull();
    expect(toE164("abc")).toBeNull();
  });
  it("converts Meta ids and masks", () => {
    expect(fromMeta("919876543210")).toBe("+919876543210");
    expect(maskPhone("+919876543210")).toBe("+91 98••• ••210");
  });
});
