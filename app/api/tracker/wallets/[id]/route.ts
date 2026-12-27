import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE } from "@/lib/tracker/query-params";
import type { WalletGroup, WalletKind } from "@/lib/tracker/money";

type Params = { params: Promise<{ id: string }> };

const KINDS: WalletKind[] = ["pot", "person"];
const GROUPS: WalletGroup[] = ["everyday", "set_aside", "projects", "investments", "business"];
const ACCOUNT_FIELDS = ["main_account_id", "upi_account_id", "cash_account_id"] as const;

/**
 * PATCH /api/tracker/wallets/:id
 *   { kind?, wallet_group?, main_account_id?, upi_account_id?, cash_account_id?,
 *     amount_unset?, name?, assign_unplaced? }
 * Sets a pot's accounts (8-9) or marks a person/loan (49, 53). With
 * assign_unplaced: true, every entry of this wallet that has no account yet is
 * placed on its main account (55) — balances do not change, only where they sit.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.kind !== undefined) {
    if (!KINDS.includes(body.kind as WalletKind)) return NextResponse.json({ error: "invalid_kind" }, { status: 400 });
    patch.kind = body.kind;
  }
  if (body.wallet_group !== undefined) {
    if (body.wallet_group !== null && !GROUPS.includes(body.wallet_group as WalletGroup))
      return NextResponse.json({ error: "invalid_group" }, { status: 400 });
    patch.wallet_group = body.wallet_group;
  }
  if (body.amount_unset !== undefined) patch.amount_unset = !!body.amount_unset;
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "name_required" }, { status: 400 });
    patch.name = name;
  }

  // Account links must point at this user's accounts.
  const accountIds = ACCOUNT_FIELDS.map((f) => body[f]).filter((v): v is string => typeof v === "string");
  for (const v of accountIds) if (!UUID_RE.test(v)) return NextResponse.json({ error: "invalid_account" }, { status: 400 });
  if (accountIds.length) {
    const { data: owned } = await supabase.from("accounts").select("id").eq("user_id", user.id).in("id", accountIds);
    if ((owned?.length ?? 0) !== new Set(accountIds).size)
      return NextResponse.json({ error: "account_not_found" }, { status: 404 });
  }
  for (const f of ACCOUNT_FIELDS) if (body[f] !== undefined) patch[f] = body[f] ?? null;

  let wallet: Record<string, unknown> | null = null;
  if (Object.keys(patch).length) {
    const { data, error } = await supabase
      .from("wallets")
      .update(patch)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    if (error || !data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    wallet = data;
  } else {
    const { data } = await supabase.from("wallets").select("*").eq("id", id).eq("user_id", user.id).single();
    if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    wallet = data;
  }

  if (!wallet) return NextResponse.json({ error: "not_found" }, { status: 404 });

  let placed = 0;
  if (body.assign_unplaced === true) {
    const main = wallet.main_account_id as string | null;
    if (!main) return NextResponse.json({ error: "no_main_account" }, { status: 400 });
    // Only rows with no account yet; internal moves always carry their accounts.
    const { data, error } = await supabase
      .from("transactions")
      .update({ account_id: main })
      .eq("user_id", user.id)
      .eq("wallet_id", id)
      .is("account_id", null)
      .select("id");
    if (error) {
      console.error("[wallets PATCH] assign", error);
      return NextResponse.json({ error: "assign_failed" }, { status: 500 });
    }
    placed = data?.length ?? 0;
  }

  return NextResponse.json({ wallet, placed });
}
