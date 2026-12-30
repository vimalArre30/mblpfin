import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { istToday, statementGap } from "@/lib/tracker/money";
import { splitAdjustments } from "@/lib/tracker/opening";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * POST /api/tracker/adjustments — Check against statement (35-42)
 *   account: { scope: "account", account_id, wallet_id, statement, date? }
 *            statement = bank balance / cash counted / holdings at cost.
 *            The app figure is every pot's balance in that account as at date;
 *            the difference goes to wallet_id (a pot with money in the account).
 *   loan:    { scope: "loan", wallet_id, statement, date? }
 *            statement = outstanding you owe on the loan statement.
 *   split:   { scope: "account_split", account_id, statement, date?, pots: [{ wallet_id, target }] }
 *            Same check, but you say what each pot should hold in the account
 *            (ICICI: Farm 2,00,000 / Emergency 2,40,000 / HDFC PL 1,60,000).
 *            The targets must add up to the statement. One adjustment per pot
 *            that is off; pots not listed are left as they are, so list every
 *            pot that has money there.
 * Creates ONE adjustment row (signed), or nothing if they already match.
 * The app figure is computed here, never taken from the browser.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { scope?: string; account_id?: string; wallet_id?: string; statement?: number; date?: string; pots?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const scope = body.scope;
  const statement = Number(body.statement);
  const date = body.date && DATE_RE.test(body.date) ? body.date : istToday();
  if (scope === "account_split") return split(supabase, user.id, body as SplitBody, statement, date);
  if (scope !== "account" && scope !== "loan") return NextResponse.json({ error: "invalid_scope" }, { status: 400 });
  if (!Number.isFinite(statement)) return NextResponse.json({ error: "statement_required" }, { status: 400 });
  if (!body.wallet_id || !UUID_RE.test(body.wallet_id)) return NextResponse.json({ error: "wallet_required" }, { status: 400 });

  const { data: wallet } = await supabase
    .from("wallets")
    .select("id, name, kind")
    .eq("id", body.wallet_id)
    .eq("user_id", user.id)
    .single();
  if (!wallet) return NextResponse.json({ error: "wallet_not_found" }, { status: 404 });

  let app = 0;
  let gap = 0;
  let accountId: string | null = null;
  let note = "";

  if (scope === "account") {
    if (!body.account_id || !UUID_RE.test(body.account_id)) return NextResponse.json({ error: "account_required" }, { status: 400 });
    if (wallet.kind === "person") return NextResponse.json({ error: "pot_required" }, { status: 400 });
    const { data: acct } = await supabase.from("accounts").select("id, name").eq("id", body.account_id).eq("user_id", user.id).single();
    if (!acct) return NextResponse.json({ error: "account_not_found" }, { status: 404 });
    const { data: rows, error } = await supabase.rpc("account_wallet_balances", { p_to: date });
    if (error) return NextResponse.json({ error: "balances_failed" }, { status: 500 });
    app = ((rows ?? []) as { account_id: string | null; balance: number }[])
      .filter((r) => r.account_id === acct.id)
      .reduce((a, r) => a + Number(r.balance), 0);
    app = Math.round(app * 100) / 100;
    gap = statementGap(statement, app);
    accountId = acct.id;
    note = `${acct.name}: statement ${inr(statement)}, app ${inr(app)}`;
  } else {
    if (wallet.kind !== "person") return NextResponse.json({ error: "person_required" }, { status: 400 });
    if (statement < 0) return NextResponse.json({ error: "statement_negative" }, { status: 400 });
    const { data: bals, error } = await supabase.rpc("wallet_balances");
    if (error) return NextResponse.json({ error: "balances_failed" }, { status: 500 });
    const bal = Number(((bals ?? []) as { wallet_id: string; balance: number }[]).find((b) => b.wallet_id === wallet.id)?.balance ?? 0);
    app = Math.max(0, -bal);
    gap = statementGap(-statement, bal); // target balance is -outstanding
    note = `Statement outstanding ${inr(statement)}, app ${inr(app)}`;
    await supabase.from("wallets").update({ amount_unset: false }).eq("id", wallet.id).eq("user_id", user.id);
  }

  if (Math.abs(gap) < 0.005) return NextResponse.json({ matched: true, app, statement, gap: 0 });

  const { data: tx, error: insErr } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      wallet_id: wallet.id,
      account_id: accountId,
      amount: gap,
      entry_type: "adjustment",
      type: gap > 0 ? "credit" : "debit",
      description: "Balance adjustment",
      date,
      note,
      is_opening_balance: false,
      source: "manual",
    })
    .select("id")
    .single();
  if (insErr || !tx) {
    console.error("[adjustments POST]", insErr);
    return NextResponse.json({ error: "insert_failed" }, { status: 500 });
  }
  return NextResponse.json({ matched: false, app, statement, gap, id: tx.id }, { status: 201 });
}

type SplitBody = { account_id?: string; pots?: unknown };

async function split(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  body: SplitBody,
  statement: number,
  date: string,
) {
  if (!Number.isFinite(statement)) return NextResponse.json({ error: "statement_required" }, { status: 400 });
  if (!body.account_id || !UUID_RE.test(body.account_id)) return NextResponse.json({ error: "account_required" }, { status: 400 });
  if (!Array.isArray(body.pots) || !body.pots.length || body.pots.length > 40) return NextResponse.json({ error: "pots_required" }, { status: 400 });

  const targets: { wallet_id: string; target: number }[] = [];
  const seen = new Set<string>();
  for (const p of body.pots as { wallet_id?: unknown; target?: unknown }[]) {
    const wid = typeof p?.wallet_id === "string" ? p.wallet_id : "";
    const target = Number(p?.target);
    if (!UUID_RE.test(wid)) return NextResponse.json({ error: "wallet_required" }, { status: 400 });
    if (!Number.isFinite(target)) return NextResponse.json({ error: "Each pot needs an amount." }, { status: 400 });
    if (seen.has(wid)) return NextResponse.json({ error: "A pot appears twice." }, { status: 400 });
    seen.add(wid);
    targets.push({ wallet_id: wid, target: Math.round(target * 100) / 100 });
  }
  const sum = Math.round(targets.reduce((a, t) => a + t.target, 0) * 100) / 100;
  if (Math.abs(sum - Math.round(statement * 100) / 100) >= 0.005) {
    return NextResponse.json({ error: `The pots add up to ${inr(sum)}, but the statement says ${inr(statement)}.` }, { status: 400 });
  }

  const { data: acct } = await supabase.from("accounts").select("id, name").eq("id", body.account_id).eq("user_id", userId).single();
  if (!acct) return NextResponse.json({ error: "account_not_found" }, { status: 404 });
  const { data: ws } = await supabase.from("wallets").select("id, kind").eq("user_id", userId).in("id", [...seen]);
  const kinds = new Map((ws ?? []).map((w) => [w.id as string, w.kind as string | null]));
  for (const t of targets) {
    if (!kinds.has(t.wallet_id)) return NextResponse.json({ error: "wallet_not_found" }, { status: 404 });
    if (kinds.get(t.wallet_id) === "person") return NextResponse.json({ error: "pot_required" }, { status: 400 });
  }

  const { data: rows, error } = await supabase.rpc("account_wallet_balances", { p_to: date });
  if (error) return NextResponse.json({ error: "balances_failed" }, { status: 500 });
  const here = ((rows ?? []) as { account_id: string | null; wallet_id: string; balance: number }[]).filter((r) => r.account_id === acct.id);
  const current = new Map(here.map((r) => [r.wallet_id, Number(r.balance) || 0]));
  const app = Math.round(here.reduce((a, r) => a + (Number(r.balance) || 0), 0) * 100) / 100;

  // A pot with money here that isn't listed would keep its money and break the total.
  const missing = here.filter((r) => Math.abs(Number(r.balance) || 0) >= 0.005 && !seen.has(r.wallet_id));
  if (missing.length) return NextResponse.json({ error: "List every pot that has money in this account." }, { status: 400 });

  const adj = splitAdjustments(targets, current);
  if (!adj.length) return NextResponse.json({ matched: true, app, statement, gap: 0, ids: [] });

  const { data: ins, error: insErr } = await supabase
    .from("transactions")
    .insert(
      adj.map((a) => ({
        user_id: userId,
        wallet_id: a.wallet_id,
        account_id: acct.id,
        amount: a.gap,
        entry_type: "adjustment",
        type: a.gap > 0 ? "credit" : "debit",
        description: "Balance adjustment",
        date,
        note: `${acct.name}: statement ${inr(statement)}, this pot ${inr(a.from)} → ${inr(a.to)}`,
        is_opening_balance: false,
        source: "manual",
      })),
    )
    .select("id");
  if (insErr || !ins) {
    console.error("[adjustments split]", insErr);
    return NextResponse.json({ error: "insert_failed" }, { status: 500 });
  }
  return NextResponse.json(
    { matched: false, app, statement, gap: Math.round((statement - app) * 100) / 100, ids: ins.map((r) => r.id), pots: adj },
    { status: 201 },
  );
}
