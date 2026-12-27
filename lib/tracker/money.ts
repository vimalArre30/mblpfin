/**
 * Pots, accounts and what's owed (migration 011).
 * Pure helpers shared by the API routes and the screens, so both apply the
 * same rules. Item numbers refer to "08 - Wallets and accounts - how it works".
 */

export type AccountKind = "bank" | "cash" | "broker";
export type WalletKind = "pot" | "person";
export type WalletGroup = "everyday" | "set_aside" | "projects" | "investments" | "business";
export type LoanAction = "lend" | "got_back" | "borrow" | "repay";

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  note: string | null;
  sort: number;
  archived_at: string | null;
}

export interface AccountWalletBalance {
  account_id: string | null;
  wallet_id: string;
  balance: number;
  entries: number;
}

export interface WalletAccounts {
  id: string;
  kind?: WalletKind | null;
  main_account_id?: string | null;
  upi_account_id?: string | null;
  cash_account_id?: string | null;
}

export const ACCOUNT_KINDS: { value: AccountKind; label: string }[] = [
  { value: "bank", label: "Bank" },
  { value: "cash", label: "Cash" },
  { value: "broker", label: "Broker" },
];

export const WALLET_GROUPS: { value: WalletGroup; label: string }[] = [
  { value: "everyday", label: "Everyday" },
  { value: "set_aside", label: "Set aside" },
  { value: "projects", label: "Projects" },
  { value: "investments", label: "Investments" },
  { value: "business", label: "Business" },
];

export const LOAN_ACTIONS: { value: LoanAction; label: string; past: string }[] = [
  { value: "lend", label: "Lend", past: "Lent to" },
  { value: "got_back", label: "Got back", past: "Got back from" },
  { value: "borrow", label: "Borrow", past: "Borrowed from" },
  { value: "repay", label: "Repay", past: "Repaid" },
];

export const CLOSING_CATEGORIES = {
  gain: ["Chit gain", "Loan forgiven"],
  cost: ["Chit cost", "Loan written off"],
} as const;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Item 13: which account an entry defaults to, from how it was paid. */
export function defaultAccountFor(
  wallet: WalletAccounts | null | undefined,
  paidVia?: string | null
): string | null {
  if (!wallet) return null;
  const via = (paidVia ?? "").toLowerCase();
  if (via && /cash/.test(via) && wallet.cash_account_id) return wallet.cash_account_id;
  if (via && /(upi|gpay|google pay|phonepe|paytm)/.test(via) && wallet.upi_account_id)
    return wallet.upi_account_id;
  return wallet.main_account_id ?? null;
}

/** Money leaves the pot for these two actions, and arrives for the other two. */
export function loanMovesOut(action: LoanAction): boolean {
  return action === "lend" || action === "repay";
}

/** Items 1, 31: + they owe you, - you owe them, 0 settled. */
export function sideOf(balance: number, amountUnset = false): "owed_to_you" | "you_owe" | "settled" {
  if (amountUnset) return "you_owe";
  if (balance >= 0.995) return "owed_to_you";
  if (balance <= -0.995) return "you_owe";
  return "settled";
}

/** Items 37-39: statement minus app, to the paisa. */
export function statementGap(statement: number, app: number): number {
  return round2(statement - app);
}

/**
 * Items 65-66: what Close records. A negative balance means you received more
 * than you paid (a gain, income); a positive one means you paid more than you
 * got back (a cost, expense).
 */
export function closingFor(balance: number, name: string): {
  entry_type: "income" | "expense";
  amount: number;
  category: string;
} | null {
  const b = round2(balance);
  if (Math.abs(b) < 0.005) return null;
  const chit = /chit/i.test(name);
  if (b < 0) return { entry_type: "income", amount: -b, category: chit ? "Chit gain" : "Loan forgiven" };
  return { entry_type: "expense", amount: b, category: chit ? "Chit cost" : "Loan written off" };
}

/** Item 16: same pot needs two different accounts, otherwise it isn't a move at all. */
export function transferProblem(
  fromWallet: string,
  toWallet: string,
  fromAccount?: string | null,
  toAccount?: string | null
): "same_wallet_same_account" | null {
  if (fromWallet !== toWallet) return null;
  if (!fromAccount || !toAccount || fromAccount === toAccount) return "same_wallet_same_account";
  return null;
}

/** Sum the (account, wallet) rows into per-account totals. */
export function accountTotals(rows: AccountWalletBalance[]): Map<string | null, number> {
  const m = new Map<string | null, number>();
  for (const r of rows) m.set(r.account_id, round2((m.get(r.account_id) ?? 0) + Number(r.balance)));
  return m;
}

/** Today in India as YYYY-MM-DD, safe on a UTC server. */
export function istToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
