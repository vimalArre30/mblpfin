// Loads the signed-in user's data and maps it into the shape the new UI
// engine (engine.js, ported from prototype 05) works with, and sends every
// change back through the existing API routes or Supabase (RLS-protected).
//
// The engine uses short ids (w1, w2…, p1…, e1…). This file keeps the maps
// back to the real UUIDs, so ids never need to leave this module.

import type { SupabaseClient } from "@supabase/supabase-js";
import { FREE_FOR_ALL } from "@/lib/tracker/plan";

type Row = Record<string, any>;

export type Engine = {
  reload: (cfg: Cfg) => void;
  go: (view: string, opts?: { wid?: string }) => void;
  destroy: () => void;
};

export type Cfg = {
  today: string;
  hour: number;
  invest: boolean;
  profile: { name: string; user: string; phone?: string; email?: string };
  plan: { label: string; line: string; active: boolean };
  wallets: Row[];
  cats: [string, [string, string][]][];
  entries: Row[];
  rec: Row[];
  labels: { id: string; name: string }[];
  pl: { places: Row[]; closed?: Row[]; wallets: Record<string, Row>; debts: Row[]; seed: Row[] };
  whatsapp: { enabled: boolean; connected: boolean; phone_masked: string | null; bot_number: string | null } | null;
};

// ---------- dates ----------
export function istNow() {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000);
  return { date: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
}

// ---------- category groups (checklist section 3: server-side default mapping) ----------
const GROUP_ORDER = [
  "Food", "Transport", "Travel", "Home", "Family", "Personal", "Loans and EMIs",
  "Farm or Projects", "Investments", "Work and business", "Taxes and duties", "Income", "Other",
];
const GROUP_RULES: [string, RegExp][] = [
  ["Loans and EMIs", /\bemi\b|emis|loan|chit|repay|written off/i],
  ["Investments", /mutual|\bsip\b|stock|share|\bppf\b|\bnps\b|\bfd\b|fixed deposit|\brd\b|invest|\betf\b/i],
  ["Taxes and duties", /\btax|gst|tds|duty|duties|stamp/i],
  ["Farm or Projects", /farm|construction|land|project|site work/i],
  ["Food", /food|grocer|vegetable|eat|restaurant|coffee|\btea\b|snack|dining|lunch|dinner|breakfast|meat|fish|milk|swiggy|zomato|bakery/i],
  ["Transport", /fuel|petrol|diesel|\bcab|uber|\bola\b|auto|taxi|metro|\bbus\b|train|parking|toll|\bcar\b|bike|transport|vehicle/i],
  ["Travel", /travel|flight|hotel|trip|holiday|vacation|stay/i],
  ["Home", /rent|electric|water|\bgas\b|internet|broadband|wifi|mobile|phone|maid|house|home|repair|furniture|utilit|appliance/i],
  ["Family", /mother|father|parent|family|kid|child|school|gift|donation|temple|allowance|wife|son|daughter/i],
  ["Personal", /groom|salon|hair|cloth|apparel|health|medical|doctor|pharma|medicine|gym|fitness|hobb|run|entertain|movie|subscription|book|learn|course|shopping|personal/i],
  ["Work and business", /office|work|business|vendor|client|software|tool|paperwork/i],
];
const GROUP_ICON: Record<string, string> = {
  Food: "🍽️", Transport: "🚗", Travel: "✈️", Home: "🏠", Family: "👪", Personal: "🧍", "Loans and EMIs": "🏦",
  "Farm or Projects": "🚜", Investments: "📈", "Work and business": "💼", "Taxes and duties": "🧾", Income: "💰", Other: "•",
};
export function categoryGroup(name: string, type: string): string {
  if (type === "income") return "Income";
  for (const [g, re] of GROUP_RULES) if (re.test(name)) return g;
  return "Other";
}

// ---------- the mapping ----------
type Maps = {
  wal: Map<string, string>; walBack: Map<string, string>;
  acc: Map<string, string>; accBack: Map<string, string>;
  catByName: Map<string, Row>; ent: Map<string, Row>;
  rec: Map<string, string>; walletRows: Map<string, Row>;
};
let maps: Maps | null = null;
const held = new Set<string>(); // server refs waiting out the delete-undo window

const ACCT_EMOJI: Record<string, string> = { bank: "🏦", cash: "💵", broker: "📈" };
const ACCT_KIND: Record<string, string> = { bank: "Bank account", cash: "Cash", broker: "Broker account" };
const GROUP_IN: Record<string, string> = { everyday: "everyday", set_aside: "goals", projects: "projects", investments: "goals", business: "biz" };
const GROUP_OUT: Record<string, string> = { everyday: "everyday", goals: "set_aside", projects: "projects", biz: "business", other: "" };
const LOAN_IN: Record<string, string> = { lend: "lend", got_back: "back", borrow: "borrow", repay: "repay" };
const LOAN_OUT: Record<string, string> = { lend: "lend", back: "got_back", borrow: "borrow", repay: "repay" };
const VIA_IN: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", bank: "Bank" };
const PALETTE = ["#2D52C4", "#17894C", "#E08F0A", "#7C3AED", "#0EA5E9", "#DB2777", "#0F766E", "#B58B00", "#C93636", "#4338CA", "#15803D", "#9D174D"];

async function all<T = Row>(q: () => any): Promise<T[]> {
  // Supabase caps a select at 1,000 rows; page through with range().
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q().range(from, from + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

function ordinal(n: number) {
  return n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
}

/** The next date a recurring entry will log itself (the job runs at 6:00 am IST), or "" once it has ended. */
export function nextRun(day: number, startMonth: string | null, endMonth: string | null, now = istNow()): string {
  const thisMonth = now.date.slice(0, 7) + "-01";
  const today = Number(now.date.slice(8, 10));
  let month = day > today || (day === today && now.hour < 6) ? thisMonth : nextMonth(now.date);
  if (startMonth && startMonth > month) month = startMonth.slice(0, 7) + "-01";
  if (endMonth && month > endMonth) return "";
  return new Date(`${month.slice(0, 8)}${String(day).padStart(2, "0")}T00:00:00Z`)
    .toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** How the speaker said they paid, or null if they did not say. */
export function paidVia(transcript: string): "UPI" | "Card" | "Cash" | "Bank" | null {
  const t = transcript.toLowerCase();
  if (/\b(upi|gpay|google pay|phonepe|phone pe|paytm)\b/.test(t)) return "UPI";
  if (/\b(by|in|via|using|with|on) (my )?((credit|debit) )?card\b|\b(credit|debit) card$/.test(t)) return "Card";
  if (/\b(by|in|via|using|with) cash\b|\bcash[.!]?$/.test(t)) return "Cash";
  if (/\b(net ?banking|neft|imps|rtgs|bank transfer|by bank)\b/.test(t)) return "Bank";
  return null;
}

export async function loadCfg(supabase: SupabaseClient, view?: string): Promise<Cfg> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("signed_out");
  const now = istNow();

  const [profileRes, wallets, balRes, accounts, accBalRes, categories, labels, txs, recRes] = await Promise.all([
    supabase.from("user_profiles").select("*").eq("user_id", user.id).maybeSingle(),
    all(() => supabase.from("wallets").select("*").order("created_at")),
    supabase.rpc("wallet_balances"),
    all(() => supabase.from("accounts").select("*").order("sort").order("created_at")),
    supabase.rpc("account_wallet_balances"),
    all(() => supabase.from("categories").select("id, name, icon, type, user_id").order("name")),
    all(() => supabase.from("labels").select("id, name").order("name")),
    all(() =>
      supabase
        .from("transactions")
        .select("id, date, created_at, amount, description, entry_type, wallet_id, to_wallet_id, transfer_id, category_id, note, spending_type, source, account_id, is_internal, loan_action, is_closing, is_opening_balance, paid_via, holding, transaction_labels(label_id)")
        .order("date")
        .order("created_at")
        .order("id")
    ),
    fetch("/api/tracker/recurring", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { recurring: [] })).catch(() => ({ recurring: [] })),
  ]);
  const whatsapp = await fetch("/api/tracker/whatsapp", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  const m: Maps = {
    wal: new Map(), walBack: new Map(), acc: new Map(), accBack: new Map(),
    catByName: new Map(), ent: new Map(), rec: new Map(), walletRows: new Map(),
  };

  // accounts → places
  const allPlaces = (accounts as Row[]).map((a, i) => {
    const id = "p" + (i + 1);
    m.acc.set(a.id, id);
    m.accBack.set(id, a.id);
    return { id, name: a.name, short: a.name, e: ACCT_EMOJI[a.kind] ?? "💳", kind: a.note || ACCT_KIND[a.kind] || "Account", akind: a.kind, note: a.note || "", closed: !!a.archived_at };
  });
  // Closed accounts drop out of every list and picker, but stay known so old
  // entries still show their account's name (accounts/[id] archived).
  const places = allPlaces.filter((p) => !p.closed);
  const closedPlaces = allPlaces.filter((p) => p.closed);
  const accId = (uuid: string | null) => (uuid ? m.acc.get(uuid) ?? null : null);

  // balances
  const bal = new Map<string, number>();
  for (const r of (balRes.data ?? []) as Row[]) bal.set(r.wallet_id, Number(r.balance) || 0);
  const split = new Map<string, Map<string | null, number>>();
  for (const r of (accBalRes.data ?? []) as Row[]) {
    if (!split.has(r.wallet_id)) split.set(r.wallet_id, new Map());
    split.get(r.wallet_id)!.set(r.account_id, Number(r.balance) || 0);
  }

  // wallets → pots and people
  const plWallets: Record<string, Row> = {};
  const usedColours = new Set<string>();
  const walletsOut = (wallets as Row[]).map((w, i) => {
    const id = "w" + (i + 1);
    m.wal.set(w.id, id);
    m.walBack.set(id, w.id);
    m.walletRows.set(id, w);
    const b = Math.round((bal.get(w.id) ?? 0) * 100) / 100;
    const person = w.kind === "person";
    let c: string = w.color && !usedColours.has(w.color) ? w.color : PALETTE[i % PALETTE.length];
    usedColours.add(c);
    const g = person ? (b >= 0 ? "lent" : "owe") : GROUP_IN[w.wallet_group ?? ""] ?? "everyday";
    if (!person) {
      const home = accId(w.main_account_id);
      const cfg: Row = { home: home ?? undefined, upi: accId(w.upi_account_id) ?? undefined, cash: accId(w.cash_account_id) ?? undefined, split: {} };
      const s = split.get(w.id);
      if (home && s) {
        // the home account gets whatever isn't in another account (initPlaces does this)
        for (const [acct, v] of s) {
          const p = accId(acct);
          if (p && p !== home && Math.abs(v) >= 0.005) cfg.split[p] = Math.round(v * 100) / 100;
        }
      }
      plWallets[id] = cfg;
    }
    return {
      id, uuid: w.id, name: w.name, e: w.emoji || (person ? "🤝" : "👛"), c, g,
      kind: person ? (/chit/i.test(w.name) ? "Chit fund" : "Person or loan") : w.wallet_group === "investments" ? "Investments" : "",
      bal: b, unset: !!w.amount_unset,
    };
  });

  // categories → groups
  const groups = new Map<string, [string, string][]>();
  // The same name can exist twice: a global default (user_id null) and the
  // user's own copy. Keep one per name, the user's own if there is one.
  const byName = new Map<string, Row>();
  for (const c of categories as Row[]) {
    const prev = byName.get(c.name);
    if (!prev || (!prev.user_id && c.user_id) || (!prev.icon && c.icon && !!prev.user_id === !!c.user_id)) byName.set(c.name, c);
  }
  for (const c of byName.values()) {
    m.catByName.set(c.name, c);
    const g = categoryGroup(c.name, c.type);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push([c.name, c.icon || GROUP_ICON[g] || "•"]);
  }
  const cats = GROUP_ORDER.filter((g) => groups.has(g)).map((g) => [g, groups.get(g)!] as [string, [string, string][]]);
  const catName = new Map((categories as Row[]).map((c) => [c.id, c.name]));

  // transactions → entries (transfer legs merged by transfer_id)
  const entries: Row[] = [];
  const legs = new Map<string, Row[]>();
  for (const t of txs as Row[]) {
    if (t.entry_type === "transfer" && t.transfer_id) {
      if (!legs.has(t.transfer_id)) legs.set(t.transfer_id, []);
      legs.get(t.transfer_id)!.push(t);
    }
  }
  const seen = new Set<string>();
  let n = 0;
  const walletUuidById = new Map((wallets as Row[]).map((w) => [w.id, w]));
  for (const t of txs as Row[]) {
    const base = {
      date: t.date, desc: t.description || "", note: t.note || "", labels: (t.transaction_labels ?? []).map((l: Row) => l.label_id),
      voice: t.source === "voice", wa: t.source === "whatsapp", rec: t.source === "recurring",
    };
    if (t.entry_type === "transfer") {
      if (!t.transfer_id || seen.has(t.transfer_id)) continue;
      seen.add(t.transfer_id);
      const pair = legs.get(t.transfer_id) ?? [t];
      const debit = pair.find((x) => Number(x.amount) < 0) ?? pair[0];
      const credit = pair.find((x) => x !== debit) ?? null;
      const from = m.wal.get(debit.wallet_id);
      const to = m.wal.get(credit ? credit.wallet_id : debit.to_wallet_id);
      if (!from || !to) continue;
      const e: Row = {
        ...base, id: "e" + t.transfer_id, seq: ++n, type: "t", amt: Math.abs(Number(debit.amount)), wal: from, to,
        cat: debit.is_internal ? "Internal move" : "Transfer", kind: null, via: VIA_IN[debit.paid_via] ?? "",
        tid: t.transfer_id, sids: pair.map((x) => x.id),
      };
      const fp = accId(debit.account_id), tp = credit ? accId(credit.account_id) : null;
      const fw = walletUuidById.get(debit.wallet_id), tw = walletUuidById.get(credit ? credit.wallet_id : debit.to_wallet_id);
      e.pl = fp ?? (fw?.kind === "person" ? "own" : undefined);
      e.topl = tp ?? (tw?.kind === "person" ? "own" : undefined);
      if (debit.is_internal) e.internal = true;
      if (debit.loan_action) e.debt = LOAN_IN[debit.loan_action];
      if (e.pl === undefined) delete e.pl;
      if (e.topl === undefined) delete e.topl;
      entries.push(e);
      m.ent.set(e.id, e);
      continue;
    }
    const wal = m.wal.get(t.wallet_id);
    if (!wal) continue;
    const amt = Number(t.amount);
    const owner = walletUuidById.get(t.wallet_id);
    if (t.entry_type === "adjustment" || t.is_opening_balance) {
      const e: Row = {
        ...base, id: "e" + t.id, seq: ++n, type: "a", sg: amt < 0 ? -1 : 1, amt: Math.abs(amt), wal,
        desc: t.is_opening_balance ? (t.holding ? `Opening balance: ${t.holding}` : "Opening balance") : base.desc || "Balance adjustment", cat: "Balance adjustment",
        kind: null, via: "", sid: t.id,
      };
      e.pl = accId(t.account_id) ?? (owner?.kind === "person" || !owner?.main_account_id ? "own" : undefined);
      if (e.pl === undefined) delete e.pl;
      entries.push(e);
      m.ent.set(e.id, e);
      continue;
    }
    const kind = t.spending_type === "one_off" ? "oneoff" : t.spending_type === "need" || t.spending_type === "want" ? t.spending_type : null;
    const e: Row = {
      ...base, id: "e" + t.id, seq: ++n, type: t.entry_type === "income" ? "i" : "e", amt: Math.abs(amt), wal,
      cat: catName.get(t.category_id) ?? "Uncategorised", kind: t.entry_type === "expense" ? kind : null, oo: kind === "oneoff",
      via: VIA_IN[t.paid_via] ?? "", sid: t.id,
    };
    if (t.is_closing) e.closing = true;
    const p = accId(t.account_id);
    if (p) e.pl = p;
    else if (owner?.kind === "person" || !owner?.main_account_id) e.pl = "own";
    entries.push(e);
    m.ent.set(e.id, e);
  }
  // Pending deletes stay hidden until they really go
  const visible = entries.filter((e) => !held.has(e.sid ?? e.tid ?? ""));

  // recurring
  const recRows: Row[] = (recRes.recurring ?? recRes.data ?? recRes ?? []) as Row[];
  const rec = (Array.isArray(recRows) ? recRows : []).map((r: Row) => {
    const id = "r" + r.id;
    m.rec.set(id, r.id);
    const cat = r.categories?.name ?? catName.get(r.category_id) ?? "";
    const icon = m.catByName.get(cat)?.icon || "🔁";
    return {
      id, sid: r.id, e: icon, desc: r.description || cat || "Recurring entry", amt: Number(r.amount),
      wal: m.wal.get(r.wallet_id) ?? "", day: r.day_of_month, when: ordinal(r.day_of_month) + " of every month",
      next: nextRun(r.day_of_month, r.start_month, r.end_month), on: !!r.is_active, inc: r.entry_type === "income",
    };
  });

  // profile and plan
  const p = (profileRes.data ?? {}) as Row;
  const active = (p.plan === "pro" && (!p.plan_expires_at || new Date(p.plan_expires_at) > new Date())) || p.subscription_status === "active" || p.subscription_status === "cancelling";
  const until = p.plan_expires_at ? new Date(p.plan_expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : "";
  // Free for the first 1,000 people (FREE_FOR_ALL in lib/tracker/plan.ts).
  const plan = FREE_FOR_ALL
    ? { label: "Free", line: "Everything unlocked, no limits.", active: true }
    : active
    ? { label: "Pro", line: p.subscription_status === "cancelling" ? `Cancelled · Pro stays active until ${until}` : until ? `Renews or ends on ${until}` : "Active", active: true }
    : { label: "Free", line: `${p.entry_count ?? 0} of 250 free entries used`, active: false };
  const phone = user.phone ? "+" + user.phone.slice(0, 2) + " ••••• •" + user.phone.slice(-3) : undefined;

  // account opening lines (accounts/[id]/opening): one adjustment row per pot,
  // or per fund per pot on a broker account
  for (const pl of places as Row[]) {
    const uuid = m.accBack.get(pl.id);
    const lines: Row[] = [];
    let first: string | null = null;
    for (const t of txs as Row[]) {
      if (t.account_id !== uuid) continue;
      if (t.is_opening_balance && t.entry_type === "adjustment") {
        lines.push({ amt: Number(t.amount) || 0, date: t.date, wid: m.wal.get(t.wallet_id) ?? null, holding: t.holding || "" });
        continue;
      }
      if (!first || t.date < first) first = t.date;
    }
    pl.openings = lines;
    pl.openDate = lines.length ? lines[0].date : null;
    pl.firstDate = first;
  }

  maps = m;
  return {
    today: now.date, hour: now.hour, invest: false,
    profile: { name: p.name ?? "", user: p.username ?? "", phone, email: user.email ?? undefined },
    plan, wallets: walletsOut, cats, entries: visible, rec, labels: labels as { id: string; name: string }[],
    pl: { places, closed: closedPlaces, wallets: plWallets, debts: [], seed: [] },
    whatsapp,
  };
}

// ---------- writes ----------
async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data.error === "limit_reached" ? "You’ve used all 250 free entries. Upgrade to Pro to keep logging." :
      data.error === "name_taken" ? "Someone with that name is already on the list. Pick them instead." :
      typeof data.error === "string" && /[a-z] [a-z]/i.test(data.error) ? data.error :
      "Couldn’t save. Check your connection and try again.";
    throw new Error(msg);
  }
  return data;
}

const W = (id: string) => (id && maps ? maps.walBack.get(id) ?? null : null);
const A = (id: string | null | undefined) => (id && id !== "own" && maps ? maps.accBack.get(id) ?? null : null);
const VIA_OUT: Record<string, string> = { Cash: "cash", UPI: "upi", Card: "card", Bank: "bank" };
const KIND_OUT: Record<string, string> = { need: "need", want: "want", oneoff: "one_off" };

export type Ref = { sid?: string; tid?: string; sids?: string[] } | null;

export function makeApi(supabase: SupabaseClient, reload: () => void, setUrl: (path: string) => void) {
  const api = {
    silentUrl: false,
    reload,
    url(path: string) {
      if (api.silentUrl) return;
      if (typeof window !== "undefined" && window.location.pathname !== path) window.history.pushState({}, "", path);
      setUrl(path);
    },
    hold(key: string) { held.add(key); },
    release(key: string) { held.delete(key); },
    walletUuid(local: string): string | undefined { return maps?.walBack.get(local); },

    async remove(ref: Ref) {
      if (!ref) return;
      if (ref.tid) {
        const { error } = await supabase.from("transactions").delete().eq("transfer_id", ref.tid);
        if (error) throw error;
        held.delete(ref.tid);
      } else if (ref.sid) {
        const { error } = await supabase.from("transactions").delete().eq("id", ref.sid);
        if (error) throw error;
        held.delete(ref.sid);
      }
    },

    async persist(e: Row, old: Row | null, ctx: { W: (id: string) => Row }): Promise<Ref> {
      // An edit that changes shape (or any edit of a transfer/loan) is a delete + create.
      if (old) {
        const simple = (old.type === "e" || old.type === "i") && (e.type === "e" || e.type === "i") && old.sid;
        if (simple) {
          const cat = maps!.catByName.get(e.cat);
          const { error } = await supabase.from("transactions").update({
            amount: e.amt, description: e.desc, date: e.date, note: e.note || null,
            entry_type: e.type === "i" ? "income" : "expense",
            category_id: cat?.id ?? null, wallet_id: W(e.wal),
            spending_type: e.type === "e" ? KIND_OUT[e.kind] ?? null : null,
            account_id: A(e.pl), paid_via: VIA_OUT[e.via] ?? null,
          }).eq("id", old.sid);
          if (error) throw error;
          return { sid: old.sid };
        }
        await api.remove({ sid: old.sid, tid: old.tid });
      }

      if (e.type === "e" || e.type === "i") {
        if (e.closing) {
          const person = W(e.wal);
          const r = await call(`/api/tracker/loans/${person}/close`, "POST", { category: e.cat, date: e.date });
          return { sid: r.id ?? r.transaction?.id };
        }
        const cat = maps!.catByName.get(e.cat);
        const r = await call("/api/tracker/transactions", "POST", {
          wallet_id: W(e.wal), category_id: cat?.id ?? null, amount: e.amt, description: e.desc, date: e.date,
          entry_type: e.type === "i" ? "income" : "expense", note: e.note || null,
          spending_type: e.type === "e" ? KIND_OUT[e.kind] ?? null : null,
          account_id: A(e.pl), paid_via: VIA_OUT[e.via] ?? null, source: e.voice ? "voice" : "manual",
        });
        const sid = r.id ?? r.transaction?.id ?? r.data?.id;
        if (e.rec && !old) {
          const day = Math.min(28, Number(e.date.slice(8, 10)));
          await call("/api/tracker/recurring", "POST", {
            amount: e.amt, entry_type: e.type === "i" ? "income" : "expense", description: e.desc, note: e.note || null,
            wallet_id: W(e.wal), category_id: cat?.id ?? null, day_of_month: day,
            start_month: e.date.slice(0, 7) + "-01", create_for_current_month: false,
          }).catch(() => undefined);
        }
        return { sid };
      }

      if (e.type === "t" && e.debt) {
        const out = e.debt === "lend" || e.debt === "repay";
        const personLocal = out ? e.to : e.wal;
        const potLocal = out ? e.wal : e.to;
        const personUuid = W(personLocal);
        const r = await call("/api/tracker/loans", "POST", {
          action: LOAN_OUT[e.debt],
          person_id: personUuid ?? undefined,
          new_name: personUuid ? undefined : ctx.W(personLocal).name,
          pot_id: W(potLocal), account_id: A(out ? e.pl : e.topl),
          amount: e.amt, date: e.date, description: e.desc, note: e.note || null,
        });
        return { tid: r.transferId ?? r.transfer_id };
      }

      if (e.type === "t") {
        const r = await call("/api/tracker/transfer", "POST", {
          fromWalletId: W(e.wal), toWalletId: W(e.to), amount: e.amt, description: e.desc, date: e.date,
          note: e.note || null, fromAccountId: A(e.pl), toAccountId: A(e.topl),
        });
        return { tid: r.transfer_id ?? r.transferId };
      }

      if (e.type === "a") {
        const r = await call("/api/tracker/adjustments", "POST",
          e.scope === "loan"
            ? { scope: "loan", wallet_id: W(e.wal), statement: e.stmt, date: e.date }
            : { scope: "account", account_id: A(e.pl), wallet_id: W(e.wal), statement: e.stmt, date: e.date });
        return r.matched ? null : { sid: r.id ?? r.adjustment?.id };
      }
      return null;
    },

    async markSet(walletLocal: string) {
      await call(`/api/tracker/wallets/${W(walletLocal)}`, "PATCH", { amount_unset: false });
    },

    async setRecurring(sid: string, on: boolean) {
      await call(`/api/tracker/recurring/${sid}`, "PATCH", { is_active: on });
    },

    async addRecurring(r: { desc: string; amt: number; wal: string; day: number; type: string; cat: string }) {
      const t = istNow().date;
      const start = r.day > Number(t.slice(8, 10)) ? t.slice(0, 7) + "-01" : nextMonth(t);
      await call("/api/tracker/recurring", "POST", {
        amount: r.amt, entry_type: r.type === "i" ? "income" : "expense", description: r.desc,
        wallet_id: W(r.wal), category_id: maps!.catByName.get(r.cat)?.id ?? null,
        day_of_month: Math.min(28, r.day), start_month: start, create_for_current_month: false,
      });
    },

    async saveWallet(w: { id: string | null; name: string; g: string; e: string; opening: number; acc: { home: string | null; upi: string | null; cash: string | null }; person?: boolean }) {
      let uuid = w.id ? W(w.id) : null;
      if (!uuid) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Please sign in again.");
        const { data, error } = await supabase.from("wallets").insert({ user_id: user.id, name: w.name, emoji: w.e, color: PALETTE[Math.floor(Math.random() * PALETTE.length)] }).select("id").single();
        if (error) throw error;
        uuid = data.id as string;
        if (w.opening) {
          const { error: oe } = await supabase.from("transactions").insert({
            user_id: user.id, wallet_id: uuid, amount: w.opening, description: "Opening Balance", entry_type: "income",
            type: "credit", is_opening_balance: true, date: istNow().date, account_id: A(w.acc.home),
          });
          if (oe) throw oe;
        }
      } else {
        const { error } = await supabase.from("wallets").update({ name: w.name, emoji: w.e }).eq("id", uuid);
        if (error) throw error;
      }
      if (w.person) {
        await call(`/api/tracker/wallets/${uuid}`, "PATCH", { kind: "person", wallet_group: null, main_account_id: null, upi_account_id: null, cash_account_id: null });
        return;
      }
      await call(`/api/tracker/wallets/${uuid}`, "PATCH", {
        wallet_group: GROUP_OUT[w.g] || null,
        main_account_id: A(w.acc.home), upi_account_id: A(w.acc.upi), cash_account_id: A(w.acc.cash),
        assign_unplaced: !!w.acc.home,
      });
    },

    async saveAccount(a: { pid: string | null; name: string; kind: string; note: string; opening?: { date: string; lines: { wid: string; amt: number; holding: string }[] } | null }) {
      let uuid: string | null;
      if (a.pid) {
        uuid = A(a.pid);
        await call(`/api/tracker/accounts/${uuid}`, "PATCH", { name: a.name, kind: a.kind, note: a.note || null });
      } else {
        const res = await call("/api/tracker/accounts", "POST", { name: a.name, kind: a.kind, note: a.note || null });
        uuid = res?.account?.id ?? null;
      }
      // Opening lines live on the account. undefined = leave them as they are; null = remove.
      if (uuid && a.opening !== undefined) {
        const o = a.opening;
        await call(`/api/tracker/accounts/${uuid}/opening`, "PUT", {
          date: o?.date,
          lines: (o?.lines ?? []).map((l) => ({ wallet_id: W(l.wid), amount: l.amt, holding: l.holding || null })),
        });
      }
    },

    async closeAccount(pid: string, closed: boolean) {
      await call(`/api/tracker/accounts/${A(pid)}`, "PATCH", { archived: closed });
    },

    /** What each pot holds in an account at the end of a day: { total, parts: { [walletLocal]: amount } } */
    async balancesAsOf(pid: string, date: string) {
      const r = await call(`/api/tracker/accounts/${A(pid)}/balances?date=${encodeURIComponent(date)}`, "GET");
      const parts: Record<string, number> = {};
      for (const p of (r?.pots ?? []) as Row[]) {
        const w = maps?.wal.get(p.wallet_id);
        if (w) parts[w] = Number(p.balance) || 0;
      }
      return { total: Number(r?.total) || 0, parts };
    },

    /** Check against statement, split across pots. Returns how many pots were adjusted. */
    async splitCheck(pid: string, date: string, statement: number, pots: { wid: string; target: number }[]) {
      const r = await call("/api/tracker/adjustments", "POST", {
        scope: "account_split", account_id: A(pid), date, statement,
        pots: pots.map((p) => ({ wallet_id: W(p.wid), target: p.target })),
      });
      return r?.matched ? 0 : (r?.ids?.length ?? 0);
    },

    /** Give a pot its main account; its entries with no account move there too. */
    async setMainAccount(wid: string, pid: string) {
      await call(`/api/tracker/wallets/${W(wid)}`, "PATCH", { main_account_id: A(pid), assign_unplaced: true });
    },

    async addCategory(c: { name: string; icon: string | null; type: string }) {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("categories").insert({ user_id: user!.id, name: c.name, icon: c.icon, type: c.type });
      if (error) throw error;
    },

    async addLabel(l: { name: string }) {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("labels").insert({ user_id: user!.id, name: l.name });
      if (error) throw error;
    },

    async saveProfile(p: { name: string; username: string }) {
      await call("/api/tracker/onboarding", "POST", { name: p.name, username: p.username });
    },

    async download(kind: string, from: string, to: string, walletLocal: string | null) {
      const qs = new URLSearchParams({ from, to });
      if (walletLocal) qs.set("wallet_id", W(walletLocal)!);
      const res = await fetch(`/api/tracker/export/${kind}?${qs}`, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status === 402 ? "Exports of this range need Pro." : "Couldn’t create the file. Try again.");
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") ?? "";
      const name = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? `mblpfin-${from}-to-${to}.${kind}`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    },

    async parseVoice(transcript: string, mode: string) {
      const wallets = [...maps!.walletRows.values()].filter((w) => w.kind !== "person");
      const body = mode === "transfer"
        ? { transcript, mode: "transfer", walletNames: wallets.map((w) => w.name) }
        : { transcript, categories: [...maps!.catByName.keys()], wallets: wallets.map((w) => w.name) };
      const d = await call("/api/parse-voice", "POST", body);
      const byName = (n?: string | null) => {
        if (!n) return null;
        const w = wallets.find((x) => x.name.toLowerCase() === String(n).toLowerCase());
        return w ? maps!.wal.get(w.id) ?? null : null;
      };
      const cat = d.category ? [...maps!.catByName.keys()].find((k) => k.toLowerCase() === String(d.category).toLowerCase()) : null;
      return {
        type: d.entry_type === "income" ? "i" : d.entry_type === "transfer" ? "t" : d.entry_type === "expense" ? "e" : null,
        amt: Number(d.amount) > 0 ? String(d.amount) : null, desc: d.description ?? null, note: Number(d.amount) > 0 ? d.note ?? null : null, date: d.date ?? null,
        cat, wal: byName(d.from_wallet ?? d.wallet), to: byName(d.to_wallet), via: paidVia(transcript),
      };
    },

    async signOut() {
      await supabase.auth.signOut();
      window.location.href = "/tracker/login";
    },
    async whatsappDisconnect() {
      const res = await fetch("/api/tracker/whatsapp", { method: "DELETE" });
      if (!res.ok) throw new Error("Couldn’t disconnect WhatsApp. Try again.");
    },
    deleteAccount() {
      window.location.href = "/delete-account";
    },
  };
  return api;
}

function nextMonth(d: string) {
  const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7));
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}
