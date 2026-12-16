import { describe, expect, it } from "vitest";
import { handleInbound, type Deps } from "../handle";
import type { InboundEvent } from "../meta";

type Row = Record<string, any>;

/** Just enough of the Supabase query builder, over in-memory tables. */
function fakeDb() {
  const t: Record<string, Row[]> = {};
  let seq = 0;
  const from = (name: string) => {
    const rows = (t[name] ??= []);
    const filters: ((r: Row) => boolean)[] = [];
    let op = "select", payload: any, key = "", head = false, one = false;
    const run = () => {
      const match = () => rows.filter((r) => filters.every((f) => f(r)));
      let out: Row[] = [];
      if (op === "insert") {
        const list: Row[] = [payload].flat();
        if (name === "whatsapp_messages" && rows.some((r) => r.message_id === list[0].message_id))
          return { data: null, error: { code: "23505", message: "dup" } };
        out = list.map((r) => ({ id: `id${++seq}`, ...(name === "inbox_entries" ? { status: "draft" } : {}), ...r }));
        rows.push(...out);
      } else if (op === "upsert") {
        const old = rows.find((r) => r[key] === payload[key]);
        if (old) Object.assign(old, payload);
        else rows.push({ ...payload });
      } else if (op === "update") {
        out = match();
        out.forEach((r) => Object.assign(r, payload));
      } else if (op === "delete") {
        match().forEach((r) => rows.splice(rows.indexOf(r), 1));
      } else out = match();
      if (head) return { count: out.length, error: null };
      const copy = structuredClone(out);
      return { data: one ? (copy[0] ?? null) : copy, error: null };
    };
    const q: any = {
      select: (_c?: string, o?: { head?: boolean }) => ((head = !!o?.head), q),
      insert: (p: any) => ((op = "insert"), (payload = p), q),
      upsert: (p: any, o: { onConflict: string }) => ((op = "upsert"), (payload = p), (key = o.onConflict), q),
      update: (p: any) => ((op = "update"), (payload = p), q),
      delete: () => ((op = "delete"), q),
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
      gte: (c: string, v: string) => (filters.push((r) => (r[c] ?? "9") >= v), q),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), q),
      or: () => q, order: () => q, limit: () => q,
      maybeSingle: () => ((one = true), q),
      single: () => ((one = true), q),
      then: (ok: any, bad: any) => Promise.resolve(run()).then(ok, bad),
    };
    return q;
  };
  return { t, db: { from } as any };
}

const SENDER = "+919000000001";

function setup(count = 1) {
  const { t, db } = fakeDb();
  t.wallets = [{ id: "w1", user_id: "u1", name: "Cash" }];
  t.user_profiles = [{ user_id: "u1", plan: "free", plan_expires_at: null, entry_count: 0 }];
  const texts: string[] = [];
  const cards: { body: string; ids: string[]; replyTo?: string }[] = [];
  const quotes: (string | undefined)[] = [];
  const reads: string[] = [];
  let clock = new Date("2026-12-07T06:00:00Z");
  const d: Deps = {
    db,
    send: async (_to, body, replyTo) => void (texts.push(body), quotes.push(replyTo)),
    markRead: async (id) => void reads.push(id),
    sendButtons: async (_to, body, buttons, replyTo) => void cards.push({ body, ids: buttons.map((b) => b.id), replyTo }),
    otp: { send: async () => {}, verify: async (_p, code) => (code === "123456" ? "u1" : null) },
    download: async () => ({ buffer: Buffer.from(""), mime: "audio/ogg" }),
    transcribe: async () => ({ text: "paid 200 chai", seconds: 3 }),
    parse: async () =>
      Array.from({ length: count }, (_, i) => ({
        entry_type: "expense", amount: 200 + i * 100, description: i ? "auto" : "chai", wallet_id: null, to_wallet_id: null,
        category_id: null, date: "2026-12-07", parsed: {},
        confidence: { amount: 1, wallet: 0, category: 0, date: 1 },
      } as any)),
    now: () => clock,
  };
  let n = 0;
  const say = (over: Partial<InboundEvent>) =>
    handleInbound({ message_id: `m${++n}`, from_e164: SENDER, kind: "text", ...over }, d);
  const text = (body: string) => say({ text: body });
  const verify = async () => { await text("98765 43210"); await text("123456"); };
  const days = (x: number) => (clock = new Date(clock.getTime() + x * 86_400_000));
  return { t, texts, cards, quotes, reads, say, text, verify, days, last: () => texts.at(-1)! };
}

describe("WhatsApp flow", () => {
  it("asks for the number, then links only on the right OTP", async () => {
    const s = setup();
    await s.text("paid 200 chai");
    expect(s.last()).toContain("phone number");
    expect(s.t.inbox_entries ?? []).toHaveLength(0);
    await s.text("98765 43210");
    await s.text("000000");
    expect(s.last()).toContain("4 attempts left");
    await s.text("123456");
    expect(s.last()).toContain("Verified");
    expect(s.t.whatsapp_links).toMatchObject([{ user_id: "u1", phone_e164: SENDER }]);
  });

  it("shows what was sent before verifying, once verified", async () => {
    const s = setup();
    await s.say({ kind: "audio", media_id: "a1" });
    expect(s.last()).toContain("kept your last message");
    await s.text("Hi");
    await s.verify();
    expect(s.cards).toHaveLength(1);
    expect(s.t.whatsapp_held_messages).toHaveLength(0);
    expect(s.t.transactions ?? []).toHaveLength(0);
  });

  it("greets a verified user instead of saying no amount was found", async () => {
    const s = setup();
    await s.verify();
    for (const g of ["Hi", "hello!", "  Hey  ", "help"]) {
      await s.text(g);
      expect(s.last()).toContain("You're connected");
    }
    expect(s.cards).toHaveLength(0);
    expect(s.t.inbox_entries ?? []).toHaveLength(0);
    await s.text("Chai 50");
    expect(s.cards).toHaveLength(1);
  });

  it("shows each entry as Amount / Wallet / Description, quoting the message it came from", async () => {
    const s = setup();
    await s.verify();
    await s.say({ message_id: "wamid.USER1", kind: "text", text: "paid 200 chai" });
    expect(s.cards[0].body).toBe("Amount: ₹200\nWallet: Cash\nDescription: chai");
    expect(s.cards[0].replyTo).toBe("wamid.USER1");
    expect(s.cards[0].body).not.toContain("Nothing was saved");
    await s.say({ message_id: "wamid.TAP", kind: "button", button_id: s.cards[0].ids[0], context_id: "wamid.CARD" });
    expect(s.last()).toContain("Added");
    expect(s.quotes.at(-1)).toBe("wamid.CARD");
  });

  it("makes one quoted card per entry when a voice note has several", async () => {
    const s = setup(3);
    await s.verify();
    await s.say({ message_id: "wamid.VOICE", kind: "audio", media_id: "a1" });
    expect(s.cards).toHaveLength(3);
    expect(s.cards.map((c) => c.replyTo)).toEqual(["wamid.VOICE", "wamid.VOICE", "wamid.VOICE"]);
    expect(s.cards[0].body).toContain("Entry 1 of 3");
    expect(s.cards[2].body).toContain("Entry 3 of 3");
    expect(s.cards[2].body).toContain("Amount: ₹400");
    for (const c of s.cards) await s.say({ kind: "button", button_id: c.ids[0] });
    expect(s.t.transactions).toHaveLength(3);
  });

  it("marks a real message read, but not a replayed held one", async () => {
    const s = setup();
    await s.say({ message_id: "wamid.A", kind: "text", text: "98765 43210" });
    expect(s.reads).toEqual(["wamid.A"]);
    await s.say({ message_id: "wamid.B", kind: "audio", media_id: "a1" });
    await s.text("98765 43210");
    await s.text("123456");
    expect(s.reads.some((r) => r.includes(":held"))).toBe(false);
  });

  it("limits OTP requests", async () => {
    const s = setup();
    for (let i = 0; i < 4; i++) await s.text("98765 43210");
    expect(s.last()).toContain("Too many OTP requests");
  });

  it("adds once on Add, for text and voice", async () => {
    const s = setup();
    await s.verify();
    await s.text("paid 200 chai");
    await s.say({ kind: "audio", media_id: "a1" });
    expect(s.cards).toHaveLength(2);
    expect(s.t.transactions ?? []).toHaveLength(0);
    await s.say({ kind: "button", button_id: s.cards[0].ids[0] });
    await s.say({ kind: "button", button_id: s.cards[0].ids[0] });
    expect(s.t.transactions).toMatchObject([{ user_id: "u1", wallet_id: "w1", amount: 200, source: "whatsapp" }]);
    expect(s.last()).toContain("already added");
  });

  it("offers the wallets when it can't tell, and a tap adds to that one", async () => {
    const s = setup();
    s.t.wallets.push({ id: "w2", user_id: "u1", name: "HDFC" }, { id: "w3", user_id: "u1", name: "SBI" });
    await s.verify();
    await s.text("paid 200 chai");
    const { ids } = s.cards[0];
    expect(ids.map((x) => x.split(":")[0])).toEqual(["from", "from", "from", "del"]);
    await s.say({ kind: "button", button_id: ids[1] });
    expect(s.t.transactions).toMatchObject([{ wallet_id: "w2", amount: 200 }]);
    expect(s.last()).toContain("Added");
  });

  it("saves nothing on Delete", async () => {
    const s = setup();
    await s.verify();
    await s.text("paid 200 chai");
    await s.say({ kind: "button", button_id: s.cards[0].ids[1] });
    expect(s.last()).toContain("Deleted");
    expect(s.t.transactions ?? []).toHaveLength(0);
  });

  it("expires after 7 idle days, not 7 days after verifying", async () => {
    const s = setup();
    await s.verify();
    s.days(6);
    await s.text("paid 200 chai");
    s.days(6);
    await s.text("paid 200 chai");
    expect(s.cards).toHaveLength(2);
    s.days(8);
    await s.text("paid 200 chai");
    expect(s.last()).toContain("verification has expired");
    expect(s.cards).toHaveLength(2);
    expect(s.t.whatsapp_links).toHaveLength(0);
  });
});
