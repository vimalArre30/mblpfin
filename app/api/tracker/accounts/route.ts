import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { dateParam } from "@/lib/tracker/query-params";
import type { AccountKind, AccountWalletBalance } from "@/lib/tracker/money";

export const dynamic = "force-dynamic";

const KINDS: AccountKind[] = ["bank", "cash", "broker"];

/**
 * GET /api/tracker/accounts[?to=YYYY-MM-DD]
 * Every account, plus one row per (account, wallet) with that wallet's
 * balance in that account (migration 011, account_wallet_balances). Rows with
 * account_id null are entries not yet placed in an account. For any wallet the
 * rows add up to its wallet balance. Same response for web and Android (54).
 */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const to = dateParam(req.nextUrl.searchParams.get("to"));
  if (to === undefined) return NextResponse.json({ error: "invalid_params" }, { status: 400 });

  const [accountsR, balancesR] = await Promise.all([
    supabase.from("accounts").select("id, name, kind, note, sort, archived_at").order("sort").order("created_at"),
    supabase.rpc("account_wallet_balances", { p_to: to }),
  ]);
  if (accountsR.error || balancesR.error) {
    console.error("[accounts GET]", accountsR.error ?? balancesR.error);
    return NextResponse.json({ error: "accounts_failed" }, { status: 500 });
  }

  const balances: AccountWalletBalance[] = ((balancesR.data ?? []) as Record<string, unknown>[]).map((r) => ({
    account_id: (r.account_id as string | null) ?? null,
    wallet_id: String(r.wallet_id),
    balance: Number(r.balance ?? 0),
    entries: Number(r.entries ?? 0),
  }));

  return NextResponse.json({ accounts: accountsR.data ?? [], balances });
}

/** POST /api/tracker/accounts  { name, kind, note? }  (7) */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { name?: string; kind?: string; note?: string | null; sort?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const name = body.name?.trim() ?? "";
  if (name.length < 1 || name.length > 60) return NextResponse.json({ error: "name_required" }, { status: 400 });
  const kind = (body.kind ?? "bank") as AccountKind;
  if (!KINDS.includes(kind)) return NextResponse.json({ error: "invalid_kind" }, { status: 400 });

  const { data, error } = await supabase
    .from("accounts")
    .insert({ user_id: user.id, name, kind, note: body.note?.trim() || null, sort: Number.isInteger(body.sort) ? body.sort : 0 })
    .select("id, name, kind, note, sort, archived_at")
    .single();
  if (error) {
    console.error("[accounts POST]", error);
    return NextResponse.json({ error: "create_failed" }, { status: 500 });
  }
  return NextResponse.json({ account: data }, { status: 201 });
}
