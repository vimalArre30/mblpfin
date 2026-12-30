import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { istToday } from "@/lib/tracker/money";

/**
 * GET /api/tracker/accounts/:id/balances?date=YYYY-MM-DD
 *
 * What each pot holds in this account at the end of that day (default
 * today). Used by Check against statement when it is dated in the past, so
 * the "app shows" figure and each pot's share are as at that date.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = req.nextUrl.searchParams.get("date");
  const date = q && DATE_RE.test(q) ? q : istToday();

  const { data: acct } = await supabase.from("accounts").select("id").eq("id", id).eq("user_id", user.id).single();
  if (!acct) return NextResponse.json({ error: "account_not_found" }, { status: 404 });

  const { data: rows, error } = await supabase.rpc("account_wallet_balances", { p_to: date });
  if (error) {
    console.error("[accounts balances]", error);
    return NextResponse.json({ error: "balances_failed" }, { status: 500 });
  }
  const pots = ((rows ?? []) as { account_id: string | null; wallet_id: string; balance: number }[])
    .filter((r) => r.account_id === id)
    .map((r) => ({ wallet_id: r.wallet_id, balance: Math.round((Number(r.balance) || 0) * 100) / 100 }))
    .filter((r) => Math.abs(r.balance) >= 0.005);
  const total = Math.round(pots.reduce((s, r) => s + r.balance, 0) * 100) / 100;
  return NextResponse.json({ date, total, pots });
}
