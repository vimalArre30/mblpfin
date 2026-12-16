import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseEntries, isLow, todayIST, type ParsedEntry, type ParseContext } from "@/lib/ai/parse-entries";
import { downloadMedia, markReadAndType, sendButtons, sendText, type InboundEvent } from "./meta";
import { transcribe } from "./transcribe";
import { handleVerification, supabaseOtp, type Otp } from "./verify";
import { handleButton, walletQuestion } from "./actions";
import { R, entryLine } from "./replies";

export const MAX_VOICE_SECONDS = 120;
export const MAX_ENTRIES = 10;
export const RATE_10_MIN = 20;
export const RATE_24_H = 200;
const HELD_TTL_MS = 3600 * 1000;
const DRAFT_TTL_MS = 7 * 24 * 3600 * 1000;
/** A bare greeting or help request from a verified user is not an entry. */
const GREETING = /^(h+i+|he+y+|hello+|hola|namaste|good\s+(morning|afternoon|evening)|help|start|menu|\?)[\s!.]*$/i;
/** Verification lapses after this long without a message from the user. */
export const IDLE_EXPIRY_MS = 7 * 24 * 3600 * 1000;

export type Deps = {
  db: SupabaseClient;
  send: (to: string, body: string, replyTo?: string) => Promise<void>;
  sendButtons: typeof sendButtons;
  markRead: (messageId: string) => Promise<void>;
  otp: Otp;
  download: typeof downloadMedia;
  transcribe: typeof transcribe;
  parse: (t: string, ctx: ParseContext) => Promise<ParsedEntry[]>;
  now: () => Date;
};

export const defaultDeps = (): Deps => ({
  db: createAdminClient(),
  send: sendText,
  sendButtons,
  markRead: markReadAndType,
  otp: supabaseOtp,
  download: downloadMedia,
  transcribe,
  parse: (t, ctx) => parseEntries(t, ctx),
  now: () => new Date(),
});

async function setOutcomeNow(d: Deps, id: string, outcome: string, extra: Record<string, unknown> = {}) {
  await d.db.from("whatsapp_messages").update({ outcome, ...extra }).eq("message_id", id);
}

/** Never throws: a failed reply must not make Meta retry and double-process. */
async function reply(d: Deps, to: string, body: string, replyTo?: string) {
  try {
    await d.send(to, body, replyTo);
  } catch (e) {
    console.error("[whatsapp] send failed:", (e as Error).message);
  }
}

/** Keeps an entry sent before verifying. Greetings, phone numbers and OTPs are not entries. */
async function hold(d: Deps, ev: InboundEvent): Promise<boolean> {
  const text = (ev.text ?? "").trim();
  const entryText = ev.kind === "text" && /[0-9]/.test(text) && !/^\+?[0-9\s\-()]+$/.test(text);
  if (!entryText && ev.kind !== "audio") return false;
  const { error } = await d.db.from("whatsapp_held_messages").upsert(
    {
      phone_e164: ev.from_e164,
      kind: ev.kind,
      body: ev.text ?? null,
      media_id: ev.media_id ?? null,
      held_at: d.now().toISOString(),
    },
    { onConflict: "phone_e164" }
  );
  if (error) console.error("[whatsapp] hold failed:", error.message);
  return !error;
}

async function replayHeld(d: Deps, ev: InboundEvent) {
  const { data: held } = await d.db
    .from("whatsapp_held_messages")
    .select("kind, body, media_id, held_at")
    .eq("phone_e164", ev.from_e164)
    .maybeSingle();
  if (!held) return;
  await d.db.from("whatsapp_held_messages").delete().eq("phone_e164", ev.from_e164);
  if (d.now().getTime() - new Date(held.held_at).getTime() > HELD_TTL_MS) return;
  await handleInbound(
    {
      message_id: `${ev.message_id}:held`,
      from_e164: ev.from_e164,
      kind: held.kind,
      text: held.body ?? undefined,
      media_id: held.media_id ?? undefined,
    },
    d
  );
}

/**
 * Speed: work that nothing waits on (read receipts, bookkeeping writes) runs alongside the reply
 * and is awaited only before returning, since a serverless function stops once it returns.
 */
export async function handleInbound(ev: InboundEvent, d: Deps = defaultDeps()): Promise<void> {
  const t0 = Date.now();
  const pending: Promise<unknown>[] = [];
  const marks: Record<string, number> = {};
  try {
    await run(ev, d, pending, marks);
  } finally {
    await Promise.allSettled(pending);
    console.log(`[whatsapp] done kind=${ev.kind} total_ms=${Date.now() - t0} ${JSON.stringify(marks)}`);
  }
}

async function run(ev: InboundEvent, d: Deps, pending: Promise<unknown>[], marks: Record<string, number>): Promise<void> {
  const bg = (p: PromiseLike<unknown>) => void pending.push(Promise.resolve(p).then(undefined, () => {}));
  const setOutcome = (_d: Deps, id: string, outcome: string, extra: Record<string, unknown> = {}) => {
    bg(setOutcomeNow(d, id, outcome, extra));
    return Promise.resolve();
  };
  // Blue ticks and "typing…" while we work.
  if (ev.message_id.startsWith("wamid.")) bg(d.markRead(ev.message_id));

  // 1. idempotency — a duplicate delivery hits the primary key and stops here. The identity lookup
  // runs alongside it, since it is needed either way.
  const [{ error: dupErr }, { data: link }] = await Promise.all([
    d.db.from("whatsapp_messages").insert({
      message_id: ev.message_id,
      phone_e164: ev.from_e164,
      kind: ev.kind === "button" ? "keyword" : ev.kind,
      outcome: "received",
    }),
    d.db
      .from("whatsapp_links")
      .select("user_id, verified_at, last_message_at, captures_count")
      .eq("phone_e164", ev.from_e164)
      .maybeSingle(),
  ]);
  if (dupErr) {
    if (dupErr.code !== "23505") console.error("[whatsapp] message log failed:", dupErr.message);
    return;
  }

  // Every answer quotes what it answers: the user's message, or the card whose button was tapped.
  // A replayed held message has no real id to quote.
  const quote = ev.kind === "button" ? ev.context_id : ev.message_id.includes(":held") ? undefined : ev.message_id;
  try {
    const to = ev.from_e164;
    const text = ev.kind === "text" ? (ev.text ?? "").trim() : "";

    // 2. identity: only a number verified by OTP, and used in the last 7 days.
    const lastActive = link ? new Date(link.last_message_at ?? link.verified_at).getTime() : 0;
    if (link && d.now().getTime() - lastActive > IDLE_EXPIRY_MS) {
      await d.db.from("whatsapp_links").delete().eq("user_id", link.user_id);
      await setOutcome(d, ev.message_id, "verification_expired");
      const kept = await hold(d, ev);
      await reply(d, to, kept ? `${R.verificationExpired}\n${R.held}` : R.verificationExpired, quote);
      return;
    }
    if (!link) {
      const kept = await hold(d, ev);
      const r = await handleVerification(d, to, text);
      await setOutcome(d, ev.message_id, r.outcome, r.userId ? { user_id: r.userId } : {});
      await reply(d, to, kept ? `${r.text}\n${R.held}` : r.text, quote);
      if (r.outcome === "linked") await replayHeld(d, ev);
      return;
    }
    const userId = link.user_id as string;
    bg(d.db.from("whatsapp_messages").update({ user_id: userId }).eq("message_id", ev.message_id));
    bg(d.db.from("whatsapp_links").update({ last_message_at: d.now().toISOString() }).eq("user_id", userId));

    if (text.toLowerCase() === "stop") {
      await d.db.from("whatsapp_links").delete().eq("user_id", userId);
      await setOutcome(d, ev.message_id, "stopped", { kind: "keyword" });
      await reply(d, to, R.stopped, quote);
      return;
    }

    const today = todayIST(d.now());

    // 3. Add / Delete taps
    if (ev.kind === "button") {
      const r = await handleButton(d.db, userId, ev.button_id ?? "", today, d.now());
      await setOutcome(d, ev.message_id, r.outcome);
      if (r.buttons) await d.sendButtons(to, r.text, r.buttons, quote);
      else await reply(d, to, r.text, quote);
      return;
    }

    if (ev.kind === "unsupported") {
      await setOutcome(d, ev.message_id, "unsupported");
      await reply(d, to, R.unsupported, quote);
      return;
    }

    // greeting: say what the bot does instead of "couldn't find an amount"
    if (ev.kind === "text" && GREETING.test(text)) {
      await setOutcome(d, ev.message_id, "greeting");
      await reply(d, to, R.greeting, quote);
      return;
    }

    // Wallets and categories are needed to parse; fetch them while the rate limit is checked and
    // any voice note is transcribed.
    const ctxP = Promise.all([
      d.db.from("wallets").select("id, name").eq("user_id", userId).order("created_at"),
      d.db.from("categories").select("id, name").or(`user_id.eq.${userId},user_id.is.null`),
    ]);
    ctxP.catch(() => {});

    // 5. rate limit
    const since = (ms: number) => new Date(d.now().getTime() - ms).toISOString();
    const [{ count: c10 }, { count: c24 }] = await Promise.all([
      d.db.from("whatsapp_messages").select("message_id", { count: "exact", head: true }).eq("phone_e164", to).gte("received_at", since(600_000)),
      d.db.from("whatsapp_messages").select("message_id", { count: "exact", head: true }).eq("phone_e164", to).gte("received_at", since(86_400_000)),
    ]);
    if ((c10 ?? 0) > RATE_10_MIN || (c24 ?? 0) > RATE_24_H) {
      await setOutcome(d, ev.message_id, "rate_limited");
      await reply(d, to, R.rateLimited, quote);
      return;
    }

    // 6. transcript
    let transcript = text;
    let seconds: number | null = null;
    if (ev.kind === "audio") {
      const { buffer } = await d.download(ev.media_id!);
      const tt = Date.now();
      const t = await d.transcribe(buffer);
      marks.transcribe_ms = Date.now() - tt;
      seconds = t.seconds;
      if (t.seconds > MAX_VOICE_SECONDS) {
        await setOutcome(d, ev.message_id, "too_long");
        await reply(d, to, R.tooLong, quote);
        return;
      }
      transcript = t.text.trim();
    }
    if (!transcript) {
      await setOutcome(d, ev.message_id, "no_amount");
      await reply(d, to, R.noAmount, quote);
      return;
    }

    // 7. parse
    const [{ data: wallets }, { data: cats }] = await ctxP;
    const ctx: ParseContext = { wallets: wallets ?? [], categories: cats ?? [], today };
    const tp = Date.now();
    const entries = await d.parse(transcript, ctx);
    marks.parse_ms = Date.now() - tp;
    if (entries.length === 0) {
      await setOutcome(d, ev.message_id, "no_amount");
      await reply(d, to, R.noAmount, quote);
      return;
    }
    if (entries.length > MAX_ENTRIES) {
      await setOutcome(d, ev.message_id, "too_many");
      await reply(d, to, R.tooMany, quote);
      return;
    }

    // A user with a single wallet doesn't need to name it.
    if (ctx.wallets.length === 1) {
      for (const e of entries) {
        if (!e.wallet_id) {
          e.wallet_id = ctx.wallets[0].id;
          e.confidence.wallet = Math.max(e.confidence.wallet, 0.8);
        }
      }
    }

    // A low-confidence guess is dropped, so what is shown is exactly what Add saves.
    for (const e of entries) {
      if (isLow(e, "wallet")) e.wallet_id = null;
      if (isLow(e, "category")) e.category_id = null;
    }

    // 8. drafts
    const expires = new Date(d.now().getTime() + DRAFT_TTL_MS).toISOString();
    const { data: drafts, error: insErr } = await d.db.from("inbox_entries").insert(
      entries.map((e, i) => ({
        user_id: userId,
        message_id: ev.message_id,
        position: i + 1,
        media_kind: ev.kind,
        media_seconds: seconds,
        transcript,
        parsed: e.parsed,
        amount: e.amount,
        entry_type: e.entry_type,
        description: e.description,
        wallet_id: e.wallet_id,
        to_wallet_id: e.to_wallet_id,
        category_id: e.category_id,
        date: e.date,
        confidence: e.confidence,
        expires_at: expires,
      }))
    ).select("id, position");
    if (insErr) throw new Error(`draft insert failed: ${insErr.message}`);
    bg(
      d.db
        .from("whatsapp_links")
        .update({ captures_count: (link.captures_count ?? 0) + 1 })
        .eq("user_id", userId)
    );
    await setOutcome(d, ev.message_id, "drafted", { draft_count: entries.length });

    // 9. one message per entry, each with its own buttons
    const name = (id: string | null, list: { id: string; name: string }[]) => list.find((x) => x.id === id)?.name ?? null;
    for (const [i, e] of entries.entries()) {
      const id = drafts?.find((x) => x.position === i + 1)?.id;
      const line = (entries.length > 1 ? `*Entry ${i + 1} of ${entries.length}*\n` : "") + entryLine(
        {
          position: i + 1,
          entry_type: e.entry_type,
          amount: e.amount,
          description: e.description,
          wallet: name(e.wallet_id, ctx.wallets),
          to_wallet: name(e.to_wallet_id, ctx.wallets),
          category: name(e.category_id, ctx.categories),
          date: e.date,
        },
        today
      );
      const question = walletQuestion(id!, e, ctx.wallets);
      const buttons = question?.buttons ?? [
        { id: `add:${id}`, title: "Add" },
        { id: `del:${id}`, title: "Delete" },
      ];
      try {
        await d.sendButtons(to, question ? `${line}\n\n${question.ask}` : line, buttons, quote);
      } catch (err) {
        console.error("[whatsapp] send failed:", (err as Error).message);
      }
    }
  } catch (e) {
    // Never log transcript or message text — id and error message only.
    console.error(`[whatsapp] handler error message_id=${ev.message_id}:`, (e as Error).message);
    await setOutcome(d, ev.message_id, "error").catch(() => {});
    await reply(d, ev.from_e164, R.serverError, quote);
  }
}
