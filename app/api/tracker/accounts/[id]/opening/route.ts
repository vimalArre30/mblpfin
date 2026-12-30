import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { istToday } from "@/lib/tracker/money";
import { cleanOpeningLines } from "@/lib/tracker/opening";

/**
 * PUT /api/tracker/accounts/:id/opening
 *   { date?, lines: [{ wallet_id, amount, holding? }] }
 *   (older form, still accepted: { amount, date?, wallet_id })
 *
 * The account's opening balance: what was already in it on the day you
 * started tracking, split by the pot each part is for. On a broker account a
 * line can also name the fund ("SBI Gold Fund"), at cost, and one fund can be
 * split across pots. Pots have no opening balance of their own: a pot's
 * share is just its lines added up across accounts.
 *
 * Each line is one transactions row: entry_type 'adjustment',
 * is_opening_balance = true, account_id = this account, wallet_id = the pot,
 * holding = the fund. They change balances only: never income or spending,
 * never in Insights.
 *
 * Calling again replaces every line. An empty list removes the opening
 * balance. New lines are written before the old ones go, so a failure never
 * leaves the account with nothing.
 */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { amount?: number; date?: string; wallet_id?: string | null; lines?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const rawLines = body.lines !== undefined ? body.lines : [{ wallet_id: body.wallet_id, amount: body.amount }];
  const cleaned = cleanOpeningLines(rawLines);
  if ("error" in cleaned) return NextResponse.json({ error: cleaned.error }, { status: 400 });
  const lines = cleaned.lines;
  const date = body.date && DATE_RE.test(body.date) ? body.date : istToday();

  const { data: acct } = await supabase.from("accounts").select("id, name").eq("id", id).eq("user_id", user.id).single();
  if (!acct) return NextResponse.json({ error: "account_not_found" }, { status: 404 });

  // Every pot named must be the user's, and a pot, not a person or a loan.
  const wids = [...new Set(lines.map((l) => l.wallet_id))];
  if (wids.length) {
    const { data: ws } = await supabase.from("wallets").select("id, kind").eq("user_id", user.id).in("id", wids);
    const found = new Map((ws ?? []).map((w) => [w.id as string, w.kind as string | null]));
    for (const w of wids) {
      if (!found.has(w)) return NextResponse.json({ error: "wallet_not_found" }, { status: 404 });
      if (found.get(w) === "person") return NextResponse.json({ error: "Pick a pot, not a person or a loan." }, { status: 400 });
    }
  }

  const { data: existing, error: findErr } = await supabase
    .from("transactions")
    .select("id")
    .eq("user_id", user.id)
    .eq("account_id", id)
    .eq("is_opening_balance", true)
    .eq("entry_type", "adjustment");
  if (findErr) {
    console.error("[accounts opening find]", findErr);
    return NextResponse.json({ error: "opening_failed" }, { status: 500 });
  }
  const oldIds = (existing ?? []).map((r) => r.id as string);

  let saved: { id: string }[] = [];
  if (lines.length) {
    const { data: ins, error: insErr } = await supabase
      .from("transactions")
      .insert(
        lines.map((l) => ({
          user_id: user.id,
          wallet_id: l.wallet_id,
          account_id: acct.id,
          amount: l.amount,
          type: l.type,
          entry_type: "adjustment",
          is_opening_balance: true,
          holding: l.holding,
          description: l.holding ? `Opening balance: ${l.holding}` : "Opening balance",
          note: `${acct.name}: opening balance`,
          date,
          source: "manual",
        })),
      )
      .select("id");
    if (insErr || !ins) {
      console.error("[accounts opening insert]", insErr);
      return NextResponse.json({ error: "opening_failed" }, { status: 500 });
    }
    saved = ins as { id: string }[];
  }

  if (oldIds.length) {
    const { error: delErr } = await supabase.from("transactions").delete().in("id", oldIds).eq("user_id", user.id);
    if (delErr) {
      // Roll the new lines back so the account isn't counted twice.
      if (saved.length) await supabase.from("transactions").delete().in("id", saved.map((s) => s.id)).eq("user_id", user.id);
      console.error("[accounts opening replace]", delErr);
      return NextResponse.json({ error: "opening_failed" }, { status: 500 });
    }
  }

  const total = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  return NextResponse.json({ date, total, lines: lines.map((l, i) => ({ id: saved[i]?.id, wallet_id: l.wallet_id, amount: l.amount, holding: l.holding })) });
}
