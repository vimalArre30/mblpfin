import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { istToday } from "@/lib/tracker/money";
import { openingEntry } from "@/lib/tracker/opening";

/**
 * PUT /api/tracker/accounts/:id/opening  { amount, date?, wallet_id }
 *
 * The account's opening balance: what was already in it on the day you
 * started tracking. Set when the account is created, and changed any time
 * from Edit account. Pots have no opening balance of their own.
 *
 * Stored as ONE transactions row: entry_type 'adjustment',
 * is_opening_balance = true, account_id = this account. It changes balances
 * only, so it never counts as income or spending and stays out of Insights.
 * wallet_id is the pot that money belongs to, so pot totals and net worth
 * still add up to what is in your accounts.
 *
 * amount 0 removes the opening balance. Calling again replaces it.
 */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { amount?: number; date?: string; wallet_id?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const entry = openingEntry(Number(body.amount));
  if (!entry) return NextResponse.json({ error: "amount_required" }, { status: 400 });
  const date = body.date && DATE_RE.test(body.date) ? body.date : istToday();

  const { data: acct } = await supabase.from("accounts").select("id, name").eq("id", id).eq("user_id", user.id).single();
  if (!acct) return NextResponse.json({ error: "account_not_found" }, { status: 404 });

  const { data: existing, error: findErr } = await supabase
    .from("transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("account_id", id)
    .eq("is_opening_balance", true)
    .eq("entry_type", "adjustment")
    .order("created_at");
  if (findErr) {
    console.error("[accounts opening find]", findErr);
    return NextResponse.json({ error: "opening_failed" }, { status: 500 });
  }
  const ids = (existing ?? []).map((r) => r.id as string);

  // Remove: amount 0.
  if (entry.amount === 0) {
    if (ids.length) {
      const { error } = await supabase.from("transactions").delete().in("id", ids).eq("user_id", user.id);
      if (error) return NextResponse.json({ error: "opening_failed" }, { status: 500 });
    }
    return NextResponse.json({ opening: null });
  }

  if (!body.wallet_id || !UUID_RE.test(body.wallet_id)) {
    return NextResponse.json({ error: "Pick the pot this money belongs to." }, { status: 400 });
  }
  const { data: wallet } = await supabase
    .from("wallets")
    .select("id, kind")
    .eq("id", body.wallet_id)
    .eq("user_id", user.id)
    .single();
  if (!wallet) return NextResponse.json({ error: "wallet_not_found" }, { status: 404 });
  if (wallet.kind === "person") return NextResponse.json({ error: "Pick a pot, not a person or a loan." }, { status: 400 });

  const row = {
    wallet_id: wallet.id,
    account_id: acct.id,
    amount: entry.amount,
    type: entry.type,
    entry_type: "adjustment",
    is_opening_balance: true,
    description: "Opening balance",
    note: `${acct.name}: opening balance`,
    date,
  };

  let savedId: string;
  if (ids.length) {
    const { error } = await supabase.from("transactions").update(row).eq("id", ids[0]).eq("user_id", user.id);
    if (error) {
      console.error("[accounts opening update]", error);
      return NextResponse.json({ error: "opening_failed" }, { status: 500 });
    }
    savedId = ids[0];
    // Only one opening balance per account.
    if (ids.length > 1) await supabase.from("transactions").delete().in("id", ids.slice(1)).eq("user_id", user.id);
  } else {
    const { data: tx, error } = await supabase
      .from("transactions")
      .insert({ ...row, user_id: user.id, source: "manual" })
      .select("id")
      .single();
    if (error || !tx) {
      console.error("[accounts opening insert]", error);
      return NextResponse.json({ error: "opening_failed" }, { status: 500 });
    }
    savedId = tx.id as string;
  }

  return NextResponse.json({ opening: { id: savedId, amount: entry.amount, date, wallet_id: wallet.id } });
}
