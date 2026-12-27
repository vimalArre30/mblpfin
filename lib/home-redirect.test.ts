import { describe, expect, it } from "vitest";
import { mayOpenDashboard } from "./home-redirect";

const session = ["_ga", "sb-abc-auth-token.0"];

describe("mayOpenDashboard", () => {
  it("checks a signed-in visitor who types the address or comes from elsewhere", () => {
    expect(mayOpenDashboard("none", session)).toBe(true);
    expect(mayOpenDashboard("cross-site", session)).toBe(true);
    expect(mayOpenDashboard(null, session)).toBe(true);
  });
  it("keeps the home page reachable from inside the site", () => {
    expect(mayOpenDashboard("same-origin", session)).toBe(false);
  });
  it("leaves visitors without a session alone", () => {
    expect(mayOpenDashboard("none", ["_ga"])).toBe(false);
  });
});
