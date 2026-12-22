import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTotals } from "@/lib/tracker/totals";
import type { Account, AccountWalletBalance } from "@/lib/tracker/money";
import WalletsClient from "./WalletsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Wallets — MBL PFin",
};

export default async function WalletsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/tracker/login");

  // Balances come from SQL (migrations 008 and 011): wallet_balances for every
  // wallet, account_wallet_balances for each (account, wallet) pair.
  const [{ data: wallets }, totals, { data: accounts }, { data: rows }] = await Promise.all([
    supabase.from("wallets").select("*").order("created_at"),
    getTotals(supabase, { include: ["wallets"] }),
    supabase.from("accounts").select("id, name, kind, note, sort, archived_at").order("sort").order("created_at"),
    supabase.rpc("account_wallet_balances", { p_to: null }),
  ]);

  const balances: Record<string, number> = {};
  for (const w of totals.wallets ?? []) balances[w.wallet_id] = w.balance;

  const accountRows: AccountWalletBalance[] = ((rows ?? []) as Record<string, unknown>[]).map((r) => ({
    account_id: (r.account_id as string | null) ?? null,
    wallet_id: String(r.wallet_id),
    balance: Number(r.balance ?? 0),
    entries: Number(r.entries ?? 0),
  }));

  return (
    <WalletsClient
      initialWallets={wallets ?? []}
      balances={balances}
      accounts={(accounts ?? []) as Account[]}
      accountRows={accountRows}
    />
  );
}
