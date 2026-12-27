import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { CLOSING_CATEGORIES, closingFor, istToday } from "@/lib/tracker/money";

type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/tracker/loans/:id/close  { category?, date? }   (65-67)
 * Turns whatever is left on a person/loan/chit into ONE income or expense
 * entry on that wallet (is_closing = true), which brings its balance to zero
 * and moves it to Settled. A negative balance (you received more) is income;
 * a positive one (you paid more) is an expense. Category defaults to Chit
 * gain / Chit cost for names containing "chit", else Loan forgiven / Loan
 * written off; the user's own category of that name is created if missing.
 */
export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { category?: string; date?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* empty body is fine */
  }
  const date = body.date && DATE_RE.test(body.date) ? body.date : istToday();

  const { data: wallet } = await supabase
    .from("wallets").select("id, name, kind, amount_unset").eq("id", id).eq("user_id", user.id).single();
  if (!wallet || wallet.kind !== "person") return NextResponse.json({ error: "person_not_found" }, { status: 404 });
  if (wallet.amount_unset) return NextResponse.json({ error: "amount_unset" }, { status: 400 });

  const { data: bals, error: bErr } = await supabase.rpc("wallet_balances");
  if (bErr) return NextResponse.json({ error: "balances_failed" }, { status: 500 });
  const balance = Number(((bals ?? []) as { wallet_id: string; balance: number }[]).find((b) => b.wallet_id === wallet.id)?.balance ?? 0);

  const c = closingFor(balance, wallet.name);
  if (!c) return NextResponse.json({ error: "nothing_to_close" }, { status: 400 });

  const allowed: readonly string[] = c.entry_type === "income" ? CLOSING_CATEGORIES.gain : CLOSING_CATEGORIES.cost;
  const categoryName = body.category && allowed.includes(body.category) ? body.category : c.category;

  // Find the category (system or the user's own), else create the user's own.
  const { data: cats } = await supabase
    .from("categories").select("id, user_id").eq("name", categoryName).or(`user_id.eq.${user.id},user_id.is.null`);
  let categoryId = cats?.[0]?.id as string | undefined;
  if (!categoryId) {
    const { data: created, error } = await supabase
      .from("categories")
      .insert({ user_id: user.id, name: categoryName, type: c.entry_type, icon: "💎" })
      .select("id")
      .single();
    if (error || !created) return NextResponse.json({ error: "category_failed" }, { status: 500 });
    categoryId = created.id;
  }

  const { data: tx, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      wallet_id: wallet.id,
      category_id: categoryId,
      amount: c.amount, // income and expense are stored positive
      entry_type: c.entry_type,
      type: c.entry_type === "income" ? "credit" : "debit",
      description: `${c.entry_type === "income" ? "Gain on closing" : "Cost of closing"} ${wallet.name}`,
      note: `Leftover when ${wallet.name} was closed`,
      date,
      is_opening_balance: false,
      is_closing: true,
      source: "manual",
    })
    .select("id")
    .single();
  if (error || !tx) {
    console.error("[loans close]", error);
    return NextResponse.json({ error: "insert_failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: tx.id, entry_type: c.entry_type, amount: c.amount, category: categoryName }, { status: 201 });
}
