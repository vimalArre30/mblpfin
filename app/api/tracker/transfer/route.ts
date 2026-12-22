import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { FREE_ENTRY_LIMIT, getUserPlan, isAtFreeLimit } from "@/lib/tracker/plan";
import { UUID_RE } from "@/lib/tracker/query-params";
import { transferProblem } from "@/lib/tracker/money";

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Plan / limit check — free users at limit cannot log transfers either
  const profile = await getUserPlan(supabase, user.id);
  if (profile && isAtFreeLimit(profile)) {
    return NextResponse.json(
      { error: "limit_reached", entry_count: profile.entry_count, limit: FREE_ENTRY_LIMIT },
      { status: 402 }
    );
  }

  let body: {
    fromWalletId?: string;
    toWalletId?: string;
    amount?: number;
    description?: string;
    date?: string;
    note?: string | null;
    fromAccountId?: string | null;
    toAccountId?: string | null;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { fromWalletId, toWalletId, amount, description, date, note } = body;
  const fromAccountId = body.fromAccountId ?? null;
  const toAccountId = body.toAccountId ?? null;

  if (!fromWalletId || !toWalletId || !amount) {
    return NextResponse.json({ error: "fromWalletId, toWalletId, and amount are required" }, { status: 400 });
  }

  // Same pot, two different accounts = an internal move (migration 011, items 15-17).
  if (transferProblem(fromWalletId, toWalletId, fromAccountId, toAccountId)) {
    return NextResponse.json({ error: "Pick a different wallet or account to move money to." }, { status: 400 });
  }
  const isInternal = fromWalletId === toWalletId;

  for (const a of [fromAccountId, toAccountId]) {
    if (a !== null && !UUID_RE.test(a)) return NextResponse.json({ error: "invalid_account" }, { status: 400 });
  }
  const accountIds = [fromAccountId, toAccountId].filter((a): a is string => !!a);
  if (accountIds.length) {
    const { data: owned } = await supabase.from("accounts").select("id").eq("user_id", user.id).in("id", accountIds);
    if ((owned?.length ?? 0) !== new Set(accountIds).size)
      return NextResponse.json({ error: "account_not_found" }, { status: 404 });
  }

  const parsedAmount = Number(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
  }

  const transferId = crypto.randomUUID();
  const txDate = date ?? new Date().toISOString().split("T")[0];
  const txDescription = description?.trim() || (isInternal ? "Internal move" : "Transfer");

  const noteValue = note?.trim() || undefined;

  // Insert both legs atomically
  const { error } = await supabase.from("transactions").insert([
    {
      user_id: user.id,
      wallet_id: fromWalletId,
      amount: -parsedAmount,
      entry_type: "transfer",
      type: "debit",
      transfer_id: transferId,
      to_wallet_id: toWalletId,
      account_id: fromAccountId,
      is_internal: isInternal,
      description: txDescription,
      date: txDate,
      ...(noteValue ? { note: noteValue } : {}),
    },
    {
      user_id: user.id,
      wallet_id: toWalletId,
      amount: parsedAmount,
      entry_type: "transfer",
      type: "credit",
      transfer_id: transferId,
      to_wallet_id: null,
      account_id: toAccountId,
      is_internal: isInternal,
      description: txDescription,
      date: txDate,
      ...(noteValue ? { note: noteValue } : {}),
    },
  ]);

  if (error) {
    console.error("[transfer] insert error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, transferId });
}
