import type { SupabaseClient } from "@supabase/supabase-js";
import { createEntry } from "@/lib/tracker/create-entry";
import type { Button } from "./meta";
import { R, inr } from "./replies";

type Result = { outcome: string; text: string; buttons?: Button[] };

type Wallet = { id: string; name: string };
type Slots = { entry_type: string; wallet_id: string | null; to_wallet_id: string | null };

/** The question and options for whichever wallet a draft still needs, or null if it has them all. */
export function walletQuestion(draftId: string, draft: Slots, wallets: Wallet[]): { ask: string; buttons: Button[] } | null {
  const transfer = draft.entry_type === "transfer";
  const slot = !draft.wallet_id ? "from" : transfer && !draft.to_wallet_id ? "to" : null;
  if (!slot) return null;
  const taken = slot === "to" ? draft.wallet_id : draft.to_wallet_id;
  // 9 wallets at most: WhatsApp lists hold 10 rows and the last one is Delete.
  const options = wallets.filter((w) => w.id !== taken).slice(0, 9);
  return {
    ask: transfer ? `Transfer ${slot} which wallet?` : "Which wallet?",
    buttons: [
      ...options.map((w) => ({ id: `${slot}:${draftId}:${w.id}`, title: w.name })),
      { id: `del:${draftId}`, title: "Delete" },
    ],
  };
}

/** Handles a tap on an entry's Add, Delete or wallet option. Safe against double taps. */
export async function handleButton(
  db: SupabaseClient,
  userId: string,
  buttonId: string,
  today: string,
  now: Date
): Promise<Result> {
  const [action, id, walletId] = buttonId.split(":");
  const { data: draft } = await db
    .from("inbox_entries")
    .select("id, amount, entry_type, description, wallet_id, to_wallet_id, category_id, date, status, expires_at")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!draft || !["add", "del", "from", "to"].includes(action)) return { outcome: "button_unknown", text: R.expired };
  const settled = (status: string): Result => ({
    outcome: "button_settled",
    text: status === "published" ? R.alreadyAdded : status === "discarded" ? R.alreadyDeleted : R.expired,
  });
  if (draft.status !== "draft" || new Date(draft.expires_at).getTime() <= now.getTime()) return settled(draft.status);

  // A wallet tap fills the missing wallet, then adds the entry.
  if (action === "from" || action === "to") {
    const { data: wallets } = await db.from("wallets").select("id, name").eq("user_id", userId).order("created_at");
    if (!wallets?.some((w) => w.id === walletId)) return { outcome: "add_failed", text: R.cantAdd("wallet not found") };
    const column = action === "from" ? "wallet_id" : "to_wallet_id";
    draft[column] = walletId;
    await db.from("inbox_entries").update({ [column]: walletId }).eq("id", id).eq("status", "draft");
    const next = walletQuestion(id, draft, wallets);
    if (next) return { outcome: "wallet_picked", text: next.ask, buttons: next.buttons };
  }

  // Claim the draft first: only one tap can move it out of "draft".
  const { data: claimed } = await db
    .from("inbox_entries")
    .update({ status: action === "del" ? "discarded" : "published" })
    .eq("id", id)
    .eq("status", "draft")
    .select("id");
  if (!claimed?.length) return { outcome: "button_settled", text: "That entry was already handled." };

  const line = `${inr(Number(draft.amount))} ${draft.description ?? ""}`.trim();
  if (action === "del") {
    await db.from("inbox_entries").update({ transcript: null }).eq("id", id);
    return { outcome: "discarded", text: R.deleted(line) };
  }

  const release = () => db.from("inbox_entries").update({ status: "draft" }).eq("id", id);
  let res;
  try {
    res = await createEntry(
      db,
      userId,
      {
        entry_type: draft.entry_type,
        amount: Number(draft.amount),
        description: draft.description ?? "",
        date: draft.date,
        wallet_id: draft.wallet_id,
        to_wallet_id: draft.to_wallet_id,
        category_id: draft.category_id,
        source: "whatsapp",
        inbox_entry_id: draft.id,
      },
      today
    );
  } catch (e) {
    await release();
    throw e;
  }
  if (!res.ok) {
    await release();
    return {
      outcome: "add_failed",
      text: res.error === "entry_limit" ? R.entryLimit : R.cantAdd(res.error.replace(/_/g, " ")),
    };
  }
  await db.from("inbox_entries").update({ published_transaction_id: res.id, transcript: null }).eq("id", id);
  return { outcome: "published", text: R.added(line) };
}
