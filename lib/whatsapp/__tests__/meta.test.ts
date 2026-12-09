import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseMeta, verifySignature } from "../meta";

const secret = "test-app-secret";
const sign = (body: string, s = secret) => "sha256=" + createHmac("sha256", s).update(body).digest("hex");

describe("verifySignature", () => {
  const body = JSON.stringify({ entry: [] });
  it("accepts a correct signature", () => expect(verifySignature(body, sign(body), secret)).toBe(true));
  it("rejects a wrong secret", () => expect(verifySignature(body, sign(body, "other"), secret)).toBe(false));
  it("rejects a tampered body", () => expect(verifySignature(body + " ", sign(body), secret)).toBe(false));
  it("rejects missing, malformed or short headers", () => {
    expect(verifySignature(body, null, secret)).toBe(false);
    expect(verifySignature(body, "abc", secret)).toBe(false);
    expect(verifySignature(body, "sha256=zz", secret)).toBe(false);
    expect(verifySignature(body, "sha256=", secret)).toBe(false);
  });
  it("rejects when no secret is configured", () => {
    const prev = process.env.WHATSAPP_APP_SECRET;
    delete process.env.WHATSAPP_APP_SECRET;
    expect(verifySignature(body, sign(body))).toBe(false);
    if (prev) process.env.WHATSAPP_APP_SECRET = prev;
  });
});

describe("parseMeta", () => {
  const wrap = (messages: unknown[], extra = {}) => ({ entry: [{ changes: [{ value: { messages, ...extra } }] }] });
  it("reads text and audio, flags other types, ignores statuses", () => {
    const events = parseMeta(
      wrap(
        [
          { id: "w1", from: "919876543210", type: "text", text: { body: "paid 200 chai" }, timestamp: "1" },
          { id: "w2", from: "919876543210", type: "audio", audio: { id: "m9" } },
          { id: "w3", from: "919876543210", type: "image", image: { id: "x" } },
        ],
        { statuses: [{ id: "s1" }] }
      )
    );
    expect(events).toHaveLength(3);
    expect(events[0]).toMatchObject({ message_id: "w1", from_e164: "+919876543210", kind: "text", text: "paid 200 chai" });
    expect(events[1]).toMatchObject({ kind: "audio", media_id: "m9" });
    expect(events[2].kind).toBe("unsupported");
  });
  it("returns [] for delivery-status-only or garbage payloads", () => {
    expect(parseMeta({ entry: [{ changes: [{ value: { statuses: [{}] } }] }] })).toEqual([]);
    expect(parseMeta(null)).toEqual([]);
  });
});
