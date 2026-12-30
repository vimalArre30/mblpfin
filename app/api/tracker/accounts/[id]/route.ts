import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/tracker/query-params";
import type { AccountKind } from "@/lib/tracker/money";

const KINDS: AccountKind[] = ["bank", "cash", "broker"];

/**
 * PATCH /api/tracker/accounts/:id  { name?, kind?, note?, archived? }
 * Accounts are archived, never deleted, so old entries keep their account.
 * archived: true is "Close account" in the app, allowed only at ₹0, so no
 * money disappears from the books. archived: false reopens it.
 */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { name?: string; kind?: string; note?: string | null; archived?: boolean; sort?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 1 || name.length > 60) return NextResponse.json({ error: "name_required" }, { status: 400 });
    patch.name = name;
  }
  if (body.kind !== undefined) {
    if (!KINDS.includes(body.kind as AccountKind)) return NextResponse.json({ error: "invalid_kind" }, { status: 400 });
    patch.kind = body.kind;
  }
  if (body.note !== undefined) patch.note = body.note?.trim() || null;
  if (body.sort !== undefined && Number.isInteger(body.sort)) patch.sort = body.sort;
  if (body.archived !== undefined) {
    if (body.archived) {
      const { data: rows, error: balErr } = await supabase.rpc("account_wallet_balances");
      if (balErr) return NextResponse.json({ error: "balances_failed" }, { status: 500 });
      const bal = ((rows ?? []) as { account_id: string | null; balance: number }[])
        .filter((r) => r.account_id === id)
        .reduce((a, r) => a + (Number(r.balance) || 0), 0);
      if (Math.abs(bal) >= 0.005) {
        return NextResponse.json({ error: "Bring this account to ₹0 before closing it." }, { status: 400 });
      }
      const { data: users } = await supabase
        .from("wallets")
        .select("name")
        .eq("user_id", user.id)
        .or(`main_account_id.eq.${id},upi_account_id.eq.${id},cash_account_id.eq.${id}`);
      if (users && users.length) {
        const names = users.map((w) => w.name as string).join(", ");
        return NextResponse.json({ error: `First give ${names} another main account. ${users.length > 1 ? "They use" : "It uses"} this one.` }, { status: 400 });
      }
    }
    patch.archived_at = body.archived ? new Date().toISOString() : null;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "nothing_to_update" }, { status: 400 });

  const { data, error } = await supabase
    .from("accounts")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, name, kind, note, sort, archived_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ account: data });
}
