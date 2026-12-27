import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FREE_ENTRY_LIMIT,
  getUserPlan,
  incrementEntryCount,
  isAtFreeLimit,
} from "@/lib/tracker/plan";

/**
 * Shared "create a transaction" logic used by the WhatsApp confirm path.
 * Mirrors POST /api/tracker/transactions and /api/tracker/transfer exactly
 * (same row shapes, same free-plan gate, same entry_count rule). The routes
 * are not yet refactored onto this function — follow-up once B1 lands.
 */
export type NewEntry = {
  entry_type: "expense" | "income" | "transfer";
  amount: number;
  description: string;
  date: string;
  wallet_id: string;
  to_wallet_id?: string | null;
  category_id?: string | null;
  note?: string | null;
  source: "manual" | "voice" | "whatsapp" | "recurring";
  inbox_entry_id?: string | null;
  /** Migration 011. Omitted = the wallet's main account. */
  account_id?: string | null;
  to_account_id?: string | null;
};

export type CreateResult =
  | { ok: true; id: string }
  | {
      ok: false;
      error: "entry_limit" | "future_date" | "amount_cap" | "same_wallet" | "invalid" | "wallet_not_found" | "db";
    };

export const AMOUNT_CAP = 1_000_000;

export function validateEntry(e: NewEntry, today: string): CreateResult | null {
  if (!Number.isFinite(e.amount) || e.amount <= 0) return { ok: false, error: "invalid" };
  if (e.amount > AMOUNT_CAP) return { ok: false, error: "amount_cap" };
  if (e.date > today) return { ok: false, error: "future_date" };
  if (!e.wallet_id) return { ok: false, error: "invalid" };
  if (e.entry_type === "transfer") {
    if (!e.to_wallet_id) return { ok: false, error: "invalid" };
    if (e.to_wallet_id === e.wallet_id) return { ok: false, error: "same_wallet" };
  }
  return null;
}

export async function createEntry(
  supabase: SupabaseClient,
  userId: string,
  e: NewEntry,
  today: string
): Promise<CreateResult> {
  const invalid = validateEntry(e, today);
  if (invalid) return invalid;

  // Service-role callers bypass RLS: confirm the wallets belong to this user.
  const walletIds = [e.wallet_id, ...(e.to_wallet_id ? [e.to_wallet_id] : [])];
  const { data: owned } = await supabase
    .from("wallets")
    .select("id, main_account_id")
    .eq("user_id", userId)
    .in("id", walletIds);
  if ((owned?.length ?? 0) !== new Set(walletIds).size) return { ok: false, error: "wallet_not_found" };
  const mainOf = (id: string | null | undefined) =>
    ((owned ?? []) as { id: string; main_account_id: string | null }[]).find((w) => w.id === id)?.main_account_id ?? null;
  const fromAccount = e.account_id !== undefined ? e.account_id : mainOf(e.wallet_id);
  const toAccount = e.to_account_id !== undefined ? e.to_account_id : mainOf(e.to_wallet_id);

  let profile = await getUserPlan(supabase, userId);
  if (!profile) {
    await supabase.from("user_profiles").insert({ user_id: userId, plan: "free", entry_count: 0 });
    profile = { plan: "free", plan_expires_at: null, entry_count: 0 };
  }
  if (isAtFreeLimit(profile)) return { ok: false, error: "entry_limit" };

  const note = e.note?.trim() || null;
  const common = {
    user_id: userId,
    date: e.date,
    source: e.source,
    inbox_entry_id: e.inbox_entry_id ?? null,
    ...(note ? { note } : {}),
  };

  if (e.entry_type === "transfer") {
    const transferId = crypto.randomUUID();
    const desc = e.description.trim() || "Transfer";
    const { data, error } = await supabase
      .from("transactions")
      .insert([
        { ...common, wallet_id: e.wallet_id, amount: -e.amount, entry_type: "transfer", type: "debit",
          transfer_id: transferId, to_wallet_id: e.to_wallet_id, description: desc, account_id: fromAccount },
        { ...common, wallet_id: e.to_wallet_id, amount: e.amount, entry_type: "transfer", type: "credit",
          transfer_id: transferId, to_wallet_id: null, description: desc, account_id: toAccount },
      ])
      .select("id");
    if (error || !data?.length) {
      console.error("[create-entry] transfer insert failed:", error?.message);
      return { ok: false, error: "db" };
    }
    // The transfer route does not bump entry_count; neither do we.
    return { ok: true, id: data[0].id };
  }

  const { data: tx, error } = await supabase
    .from("transactions")
    .insert({
      ...common,
      wallet_id: e.wallet_id,
      category_id: e.category_id || null,
      amount: e.amount, // expenses are stored positive
      description: e.description.trim(),
      entry_type: e.entry_type,
      type: e.entry_type === "income" ? "credit" : "debit",
      is_opening_balance: false,
      spending_type: null,
      account_id: fromAccount,
    })
    .select("id")
    .single();
  if (error || !tx) {
    console.error("[create-entry] insert failed:", error?.message);
    return { ok: false, error: "db" };
  }
  await incrementEntryCount(supabase, userId, profile.entry_count);
  return { ok: true, id: tx.id };
}

export { FREE_ENTRY_LIMIT };
