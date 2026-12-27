import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { istToday, statementGap } from "@/lib/tracker/money";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * POST /api/tracker/adjustments — Check against statement (35-42)
 *   account: { scope: "account", account_id, wallet_id, statement, date? }
 *            statement = bank balance / cash counted / holdings at cost.
 *            The app figure is every pot's balance in that account as at date;
 *            the difference goes to wallet_id (a pot with money in the account).
 *   loan:    { scope: "loan", wallet_id, statement, date? }
 *            statement = outstanding you owe on the loan statement.
 * Creates ONE adjustment row (signed), or nothing if they already match.
 * The app figure is computed here, never taken from the browser.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { scope?: string; account_id?: string; wallet_id?: string; statement?: number; date?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const scope = body.scope;
  const statement = Number(body.statement);
  const date = body.date && DATE_RE.test(body.date) ? body.date : istToday();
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
