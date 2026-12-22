import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DATE_RE, UUID_RE } from "@/lib/tracker/query-params";
import { istToday, LOAN_ACTIONS, loanMovesOut, type LoanAction } from "@/lib/tracker/money";
import { AMOUNT_CAP } from "@/lib/tracker/create-entry";

const ACTIONS = LOAN_ACTIONS.map((a) => a.value);
const COLORS = ["#7C3AED", "#0F766E", "#B45309", "#BE185D", "#1D4ED8"];

/**
 * POST /api/tracker/loans — Lend, Got back, Borrow, Repay (18-26)
 *   { action, person_id? | new_name?, pot_id, account_id?, amount, date?, description?, note? }
 * One entry = two transfer legs between a pot and a person/loan wallet, both
 * carrying loan_action. Never income or spending. "new_name" creates the
 * person/loan (kind = 'person') first (11, 19). A name already on the list is
 * refused, so the same person is never split in two.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: {
    action?: string; person_id?: string; new_name?: string; pot_id?: string; account_id?: string | null;
    amount?: number; date?: string; description?: string; note?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const action = body.action as LoanAction;
  if (!ACTIONS.includes(action)) return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: "invalid_amount" }, { status: 400 });
  if (amount > AMOUNT_CAP) return NextResponse.json({ error: "amount_cap" }, { status: 400 });
  const date = body.date && DATE_RE.test(body.date) ? body.date : istToday();
  if (date > istToday()) return NextResponse.json({ error: "future_date" }, { status: 400 });
  if (!body.pot_id || !UUID_RE.test(body.pot_id)) return NextResponse.json({ error: "pot_required" }, { status: 400 });
  if (body.account_id && !UUID_RE.test(body.account_id)) return NextResponse.json({ error: "invalid_account" }, { status: 400 });

  const { data: pot } = await supabase
    .from("wallets").select("id, kind, main_account_id").eq("id", body.pot_id).eq("user_id", user.id).single();
  if (!pot || pot.kind === "person") return NextResponse.json({ error: "pot_not_found" }, { status: 404 });

  let accountId: string | null = body.account_id ?? pot.main_account_id ?? null;
  if (accountId) {
    const { data: a } = await supabase.from("accounts").select("id").eq("id", accountId).eq("user_id", user.id).single();
    if (!a) accountId = null;
  }

  // Person or loan: existing, or new by name.
  let person: { id: string; name: string } | null = null;
  if (body.person_id) {
    if (!UUID_RE.test(body.person_id)) return NextResponse.json({ error: "invalid_person" }, { status: 400 });
    const { data } = await supabase
      .from("wallets").select("id, name, kind").eq("id", body.person_id).eq("user_id", user.id).single();
    if (!data || data.kind !== "person") return NextResponse.json({ error: "person_not_found" }, { status: 404 });
    person = data;
  } else {
    const name = body.new_name?.trim() ?? "";
    if (!name) return NextResponse.json({ error: "name_required" }, { status: 400 });
    const { data: existing } = await supabase
      .from("wallets").select("id, name").eq("user_id", user.id).eq("kind", "person").ilike("name", name);
    if (existing && existing.length) return NextResponse.json({ error: "name_taken", person_id: existing[0].id }, { status: 409 });
    const { count } = await supabase.from("wallets").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    const chit = /chit/i.test(name);
    const { data, error } = await supabase
      .from("wallets")
      .insert({
        user_id: user.id,
        name,
        kind: "person",
        emoji: chit ? "💎" : action === "borrow" || action === "repay" ? "🏦" : "🤝",
        color: COLORS[(count ?? 0) % COLORS.length],
      })
      .select("id, name")
      .single();
    if (error || !data) {
      console.error("[loans] create person", error);
      return NextResponse.json({ error: "create_failed" }, { status: 500 });
    }
    person = data;
  }

  const out = loanMovesOut(action);
  const past = LOAN_ACTIONS.find((a) => a.value === action)!.past;
  const description = body.description?.trim() || `${past} ${person.name}`;
  const note = body.note?.trim() || null;
  const transferId = crypto.randomUUID();
  const from = out ? { wallet: pot.id, account: accountId } : { wallet: person.id, account: null };
  const to = out ? { wallet: person.id, account: null } : { wallet: pot.id, account: accountId };
  const common = { user_id: user.id, entry_type: "transfer", transfer_id: transferId, loan_action: action, description, date, source: "manual", ...(note ? { note } : {}) };

  const { data: rows, error } = await supabase
    .from("transactions")
    .insert([
      { ...common, wallet_id: from.wallet, account_id: from.account, amount: -amount, type: "debit", to_wallet_id: to.wallet },
      { ...common, wallet_id: to.wallet, account_id: to.account, amount, type: "credit", to_wallet_id: null },
    ])
    .select("id");
  if (error || !rows?.length) {
    console.error("[loans] insert", error);
    return NextResponse.json({ error: "insert_failed" }, { status: 500 });
  }

  // New balance for the toast (26): + they owe you, - you owe them.
  const { data: bals } = await supabase.rpc("wallet_balances");
  const balance = Number(((bals ?? []) as { wallet_id: string; balance: number }[]).find((b) => b.wallet_id === person!.id)?.balance ?? 0);

  return NextResponse.json({ ok: true, transferId, person_id: person.id, person_name: person.name, balance }, { status: 201 });
}
