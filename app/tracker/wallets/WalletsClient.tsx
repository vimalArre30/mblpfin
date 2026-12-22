"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import CreateWalletModal, {
  type Wallet,
} from "@/components/tracker/CreateWalletModal";
import SetOpeningBalanceModal from "@/components/tracker/SetOpeningBalanceModal";
import AddEntryModal from "@/components/tracker/AddEntryModal";
import AccountModal from "@/components/tracker/money/AccountModal";
import WalletAccountsModal from "@/components/tracker/money/WalletAccountsModal";
import CheckStatementModal from "@/components/tracker/money/CheckStatementModal";
import CloseLoanModal from "@/components/tracker/money/CloseLoanModal";
import { inr } from "@/components/tracker/money/Sheet";
import { sideOf, WALLET_GROUPS, type Account, type AccountWalletBalance, type LoanAction } from "@/lib/tracker/money";

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
    </svg>
  );
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M12 2a10 10 0 1 0 10 10" strokeLinecap="round" />
    </svg>
  );
}

function WalletCard({
  wallet,
  onDelete,
  onEdit,
  onAccounts,
  isDeleting,
  balance,
  chips,
}: {
  wallet: Wallet;
  onDelete: () => void;
  onEdit: () => void;
  onAccounts?: () => void;
  isDeleting: boolean;
  balance?: number;
  chips?: { label: string; amount: number }[];
}) {
  const [hovered, setHovered] = useState(false);
  const accent = wallet.color ?? "#2563EB";

  return (
    <div
      className="relative group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link
        href={`/tracker/wallets/${wallet.id}`}
        data-ga="wallet_card_click"
        data-ga-wallet-id={wallet.id}
        className="block bg-white/5 border border-white/10 rounded-xl p-5 transition-colors hover:bg-white/[0.08]"
        style={{ borderLeft: `4px solid ${accent}` }}
      >
        <div className="text-3xl mb-3 leading-none">{wallet.emoji ?? "💼"}</div>
        <p className="font-semibold text-white text-base leading-snug">
          {wallet.name}
        </p>
        {balance !== undefined && (
          <p className={`text-lg font-bold mt-1 ${balance < 0 ? "text-red-400" : "text-white"}`}>{inr(balance, true)}</p>
        )}
        {chips && chips.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {chips.map((c) => (
              <span key={c.label} className="text-[11px] bg-white/8 border border-white/12 rounded-full px-2 py-0.5 text-white/60">
                {c.label} {inr(c.amount)}
              </span>
            ))}
          </div>
        )}
        <p className="text-xs text-white/30 mt-2">View transactions →</p>
      </Link>

      {/* Action buttons — visible on hover */}
      {(hovered || isDeleting) && (
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {onAccounts && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onAccounts();
              }}
              className="text-white/30 hover:text-white/70 transition text-xs font-semibold"
              aria-label={`Accounts for ${wallet.name}`}
              title="Accounts"
            >
              🏦
            </button>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              onEdit();
            }}
            className="text-white/30 hover:text-white/70 transition"
            aria-label={`Set opening balance for ${wallet.name}`}
            title="Set opening balance"
          >
            <PencilIcon className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              onDelete();
            }}
            disabled={isDeleting}
            className="text-white/30 hover:text-red-400 transition disabled:opacity-50"
            aria-label={`Delete ${wallet.name}`}
          >
            {isDeleting ? (
              <SpinnerIcon className="w-4 h-4 animate-spin" />
            ) : (
              <TrashIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default function WalletsClient({
  initialWallets,
  balances,
  accounts: initialAccounts,
  accountRows,
}: {
  initialWallets: Wallet[];
  balances: Record<string, number>;
  accounts: Account[];
  accountRows: AccountWalletBalance[];
}) {
  const router = useRouter();
  const [wallets, setWallets] = useState<Wallet[]>(initialWallets);
  const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
  const [view, setView] = useState<"pots" | "accounts" | "owed">("pots");
  const [showModal, setShowModal] = useState(false);
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [loanAction, setLoanAction] = useState<LoanAction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [accountsFor, setAccountsFor] = useState<Wallet | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null | "new">(null);
  const [checkAccount, setCheckAccount] = useState<Account | null>(null);
  const [checkLoan, setCheckLoan] = useState<Wallet | null>(null);
  const [closeLoan, setCloseLoan] = useState<Wallet | null>(null);
  const [toast, setToast] = useState("");

  const supabase = createClient();
  const pots = wallets.filter((w) => w.kind !== "person");
  const people = wallets.filter((w) => w.kind === "person");
  const accountName = (id: string | null) => (id ? accounts.find((a) => a.id === id)?.name ?? "Account" : "No account yet");
  const bal = (id: string) => balances[id] ?? 0;

  function done(msg: string) {
    setCheckAccount(null);
    setCheckLoan(null);
    setCloseLoan(null);
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
    router.refresh();
  }

  async function handleDelete(wallet: Wallet) {
    const confirmed = window.confirm(`Delete "${wallet.name}"? This cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(wallet.id);
    const { error } = await supabase.from("wallets").delete().eq("id", wallet.id);
    if (!error) setWallets((prev) => prev.filter((w) => w.id !== wallet.id));
    setDeletingId(null);
  }

  function handleCreated(wallet: Wallet) {
    setWallets((prev) => [...prev, wallet]);
    setShowModal(false);
  }

  const chipsFor = (w: Wallet) =>
    accountRows
      .filter((r) => r.wallet_id === w.id && Math.abs(r.balance) >= 0.5)
      .map((r) => ({ label: accountName(r.account_id), amount: r.balance }));
  const unplacedFor = (w: Wallet) => accountRows.filter((r) => r.wallet_id === w.id && r.account_id === null).reduce((a, r) => a + r.entries, 0);

  const card = (w: Wallet, withChips: boolean) => (
    <WalletCard
      key={w.id}
      wallet={w}
      balance={bal(w.id)}
      chips={withChips ? chipsFor(w) : undefined}
      onDelete={() => handleDelete(w)}
      onEdit={() => setEditingWallet(w)}
      onAccounts={w.kind === "person" ? undefined : () => setAccountsFor(w)}
      isDeleting={deletingId === w.id}
    />
  );

  // ── Pots ──
  const groups = [...WALLET_GROUPS.map((g) => ({ key: g.value as string, label: g.label })), { key: "", label: "Other pots" }];
  const potsView = (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <p className="text-xs text-white/45">In your pots</p>
          <p className="text-xl font-bold text-white mt-1">{inr(pots.reduce((a, w) => a + bal(w.id), 0))}</p>
        </div>
        <button type="button" onClick={() => setView("owed")} className="text-left bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/[0.08]">
          <p className="text-xs text-white/45">Owed to you ›</p>
          <p className="text-xl font-bold text-green-400 mt-1">{inr(people.filter((p) => sideOf(bal(p.id), !!p.amount_unset) === "owed_to_you").reduce((a, p) => a + bal(p.id), 0))}</p>
        </button>
        <button type="button" onClick={() => setView("owed")} className="text-left bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/[0.08]">
          <p className="text-xs text-white/45">You owe ›</p>
          <p className="text-xl font-bold text-red-400 mt-1">{inr(people.filter((p) => !p.amount_unset && sideOf(bal(p.id)) === "you_owe").reduce((a, p) => a - bal(p.id), 0))}</p>
          {people.some((p) => p.amount_unset) && <p className="text-xs text-white/35 mt-1">{people.filter((p) => p.amount_unset).length} still to add from statements</p>}
        </button>
      </div>
      {groups.map((g) => {
        const ws = pots.filter((w) => (w.wallet_group ?? "") === g.key);
        if (!ws.length) return null;
        return (
          <section key={g.key} className="mb-8">
            <h2 className="flex justify-between text-sm font-semibold text-white/70 mb-3">
              <span>{g.label}</span>
              <span>{inr(ws.reduce((a, w) => a + bal(w.id), 0))}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{ws.map((w) => card(w, true))}</div>
          </section>
        );
      })}
    </>
  );

  // ── Accounts ──
  const accountsView = (
    <>
      <p className="text-sm text-white/45 mb-5 max-w-2xl">
        Each card is a real account. The lines inside are the pots whose money sits there; together they should equal what your bank shows.
        Moving money between accounts for the same pot is an internal move, not spending.
      </p>
      {accounts.length === 0 ? (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center">
          <p className="text-white/60 text-sm mb-4">Add the places your money sits: each bank account, your cash, your broker.</p>
          <button type="button" onClick={() => setEditingAccount("new")} className="bg-white text-navy-dark text-sm font-semibold rounded-xl px-6 py-2.5">+ New account</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.filter((a) => !a.archived_at).map((a) => {
            const rows = accountRows.filter((r) => r.account_id === a.id && Math.abs(r.balance) >= 0.005);
            const total = rows.reduce((s, r) => s + r.balance, 0);
            return (
              <div key={a.id} className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col gap-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold text-white">{a.kind === "cash" ? "💵" : a.kind === "broker" ? "📈" : "🏦"} {a.name}</p>
                    {a.note && <p className="text-xs text-white/40">{a.note}</p>}
                  </div>
                  <button type="button" onClick={() => setEditingAccount(a)} className="text-xs text-white/35 hover:text-white/70">Edit</button>
                </div>
                <p className={`text-2xl font-bold ${total < 0 ? "text-red-400" : "text-white"}`}>{inr(total, true)}</p>
                {rows.length === 0 ? (
                  <p className="text-xs text-white/35">Nothing here yet.</p>
                ) : (
                  rows.map((r) => {
                    const w = wallets.find((x) => x.id === r.wallet_id);
                    return (
                      <div key={r.wallet_id} className="flex justify-between text-sm border-t border-dashed border-white/10 pt-1.5">
                        <span className="text-white/70">{w?.emoji ?? ""} {w?.name ?? "Wallet"}</span>
                        <span className={r.balance < 0 ? "text-red-400" : "text-white"}>{inr(r.balance, true)}</span>
                      </div>
                    );
                  })
                )}
                <button type="button" onClick={() => setCheckAccount(a)} className="mt-2 self-start text-sm font-semibold border border-white/20 rounded-xl px-4 py-2 text-white/80 hover:border-white/40">
                  {a.kind === "cash" ? "Check against what you count" : "Check against statement"}
                </button>
              </div>
            );
          })}
        </div>
      )}
      {(() => {
        const rows = accountRows.filter((r) => r.account_id === null && r.entries > 0 && wallets.find((w) => w.id === r.wallet_id)?.kind !== "person");
        if (!rows.length || accounts.length === 0) return null;
        return (
          <section className="mt-8">
            <h2 className="text-sm font-semibold text-white/70 mb-2">Not placed in an account yet</h2>
            <p className="text-xs text-white/40 mb-3">Entries from before accounts existed. Set each pot&apos;s main account (🏦 on its card) to place them.</p>
            <div className="bg-white/5 border border-white/10 rounded-xl divide-y divide-white/10">
              {rows.map((r) => {
                const w = wallets.find((x) => x.id === r.wallet_id);
                return (
                  <button key={r.wallet_id} type="button" onClick={() => w && setAccountsFor(w)} className="w-full flex justify-between px-4 py-2.5 text-sm text-left hover:bg-white/[0.04]">
                    <span className="text-white/75">{w?.emoji ?? ""} {w?.name} <span className="text-white/35">· {r.entries} entries</span></span>
                    <span className="text-white">{inr(r.balance, true)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}
    </>
  );

  // ── Owed ──
  const owedRow = (p: Wallet) => {
    const b = bal(p.id);
    const side = sideOf(b, !!p.amount_unset);
    return (
      <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
        <Link href={`/tracker/wallets/${p.id}`} className="min-w-0 flex-1">
          <p className="font-semibold text-white truncate">{p.emoji ?? "🤝"} {p.name}</p>
        </Link>
        {p.amount_unset ? (
          <button type="button" onClick={() => setCheckLoan(p)} className="text-xs font-semibold text-amber-300">Add from statement</button>
        ) : side === "settled" ? (
          <span className="text-xs font-semibold text-green-300 bg-green-500/15 rounded-full px-2.5 py-0.5">Settled</span>
        ) : (
          <span className="flex items-center gap-3">
            <b className={side === "owed_to_you" ? "text-green-400" : "text-red-400"}>{inr(Math.abs(b), true)}</b>
            <button type="button" onClick={() => setCloseLoan(p)} className="text-xs text-white/35 hover:text-white/70">Close…</button>
          </span>
        )}
      </div>
    );
  };
  const owedList = (side: "owed_to_you" | "you_owe") => {
    const ps = people.filter((p) => sideOf(bal(p.id), !!p.amount_unset) === side);
    const total = ps.filter((p) => !p.amount_unset).reduce((a, p) => a + Math.abs(bal(p.id)), 0);
    const unset = ps.filter((p) => p.amount_unset).length;
    return (
      <section>
        <h2 className="flex justify-between font-semibold text-white mb-2">
          <span>{side === "owed_to_you" ? "Owed to you" : "You owe"}</span>
          <span className={side === "owed_to_you" ? "text-green-400" : "text-red-400"}>{inr(total)}{unset ? ` + ${unset} to add` : ""}</span>
        </h2>
        {ps.length ? (
          <div className="bg-white/5 border border-white/10 rounded-xl divide-y divide-white/10">{ps.map(owedRow)}</div>
        ) : (
          <p className="text-sm text-white/40">{side === "owed_to_you" ? "Nobody owes you right now." : "You don't owe anyone right now."}</p>
        )}
        <div className="flex gap-2 mt-3">
          <button type="button" onClick={() => setLoanAction(side === "owed_to_you" ? "lend" : "borrow")} className="text-sm font-semibold border border-white/20 rounded-xl px-4 py-2 text-white/80 hover:border-white/40">
            {side === "owed_to_you" ? "+ Lend money" : "+ Borrow money"}
          </button>
          <button type="button" onClick={() => setLoanAction(side === "owed_to_you" ? "got_back" : "repay")} className="text-sm font-semibold border border-white/20 rounded-xl px-4 py-2 text-white/80 hover:border-white/40">
            {side === "owed_to_you" ? "Got money back" : "Repay"}
          </button>
        </div>
      </section>
    );
  };
  const settled = people.filter((p) => sideOf(bal(p.id), !!p.amount_unset) === "settled");
  const owedView = (
    <>
      <p className="text-sm text-white/45 mb-5 max-w-2xl">
        Each person, loan or chit has one running balance. If they owe you, they&apos;re on the left; if you owe them, on the right; at zero, settled.
        Lending, borrowing and repaying never count as spending or income. EMIs stay as spending.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {owedList("owed_to_you")}
        {owedList("you_owe")}
      </div>
      {settled.length > 0 && (
        <section className="mt-8">
          <h2 className="font-semibold text-white mb-2">Settled <span className="text-sm font-normal text-white/40">nothing owed either way</span></h2>
          <div className="bg-white/5 border border-white/10 rounded-xl divide-y divide-white/10 opacity-80">{settled.map(owedRow)}</div>
        </section>
      )}
    </>
  );

  return (
    <>
      <main className="max-w-content mx-auto px-6 py-12">
        <div className="flex flex-wrap items-start justify-between mb-6 gap-4">
          <div>
            <h1 className="font-playfair text-3xl font-bold text-white">Wallets</h1>
            <p className="mt-1.5 text-white/45 text-sm">
              {view === "pots" ? `${pots.length} pot${pots.length !== 1 ? "s" : ""} · what your money is for`
                : view === "accounts" ? `${accounts.filter((a) => !a.archived_at).length} accounts · each should match its statement`
                : "Who owes you, and what you owe"}
            </p>
          </div>
          <div className="flex gap-2">
            {view === "accounts" ? (
              <button type="button" onClick={() => setEditingAccount("new")} className="flex items-center gap-1.5 bg-white text-navy-dark text-sm font-semibold rounded-xl px-5 py-2.5 hover:bg-white/90 transition">+ New account</button>
            ) : view === "owed" ? (
              <button type="button" onClick={() => setLoanAction("lend")} className="flex items-center gap-1.5 bg-white text-navy-dark text-sm font-semibold rounded-xl px-5 py-2.5 hover:bg-white/90 transition">+ Lend or borrow</button>
            ) : (
              <button data-ga="new_wallet_click" data-ga-cta-location="wallets" onClick={() => setShowModal(true)} className="flex items-center gap-1.5 bg-white text-navy-dark text-sm font-semibold rounded-xl px-5 py-2.5 hover:bg-white/90 transition">
                <span className="text-base leading-none">+</span> New Wallet
              </button>
            )}
          </div>
        </div>

        <div className="inline-flex gap-1 bg-white/8 rounded-xl p-1 mb-8" role="tablist" aria-label="Wallets view">
          {(["pots", "accounts", "owed"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              type="button"
              onClick={() => setView(v)}
              className={`px-4 py-1.5 text-sm font-semibold rounded-lg transition ${view === v ? "bg-white text-[#0F1E40]" : "text-white/50 hover:text-white/80"}`}
            >
              {v === "pots" ? "Pots" : v === "accounts" ? "Accounts" : "Owed"}
            </button>
          ))}
        </div>

        {toast && <p className="mb-4 text-sm text-green-300 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2">{toast}</p>}

        {wallets.length === 0 && view === "pots" ? (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-16 text-center">
            <div className="text-5xl mb-5">👛</div>
            <h2 className="font-playfair text-xl font-semibold text-white mb-2">No wallets yet</h2>
            <p className="text-white/40 text-sm mb-6 max-w-xs mx-auto">Create your first wallet to start tracking where your money lives.</p>
            <button data-ga="new_wallet_click" data-ga-cta-location="wallets" onClick={() => setShowModal(true)} className="bg-white text-navy-dark text-sm font-semibold rounded-xl px-6 py-2.5 hover:bg-white/90 transition">+ New Wallet</button>
          </div>
        ) : view === "pots" ? potsView : view === "accounts" ? accountsView : owedView}
      </main>

      {showModal && <CreateWalletModal onCreated={handleCreated} onClose={() => setShowModal(false)} />}

      {editingWallet && (
        <SetOpeningBalanceModal wallet={editingWallet} onSaved={() => setEditingWallet(null)} onClose={() => setEditingWallet(null)} />
      )}

      {accountsFor && (
        <WalletAccountsModal
          wallet={accountsFor}
          accounts={accounts.filter((a) => !a.archived_at)}
          unplaced={unplacedFor(accountsFor)}
          onSaved={(w) => { setWallets((prev) => prev.map((x) => (x.id === w.id ? { ...x, ...w } : x))); setAccountsFor(null); router.refresh(); }}
          onClose={() => setAccountsFor(null)}
        />
      )}

      {editingAccount && (
        <AccountModal
          account={editingAccount === "new" ? null : editingAccount}
          onSaved={(a) => { setAccounts((prev) => (prev.some((x) => x.id === a.id) ? prev.map((x) => (x.id === a.id ? a : x)) : [...prev, a])); setEditingAccount(null); router.refresh(); }}
          onClose={() => setEditingAccount(null)}
        />
      )}

      {checkAccount && (() => {
        const rows = accountRows.filter((r) => r.account_id === checkAccount.id);
        const shares = pots.map((w) => ({ id: w.id, name: w.name, emoji: w.emoji, share: rows.find((r) => r.wallet_id === w.id)?.balance ?? 0 }));
        return (
          <CheckStatementModal
            mode="account"
            account={checkAccount}
            pots={shares}
            appFigure={rows.reduce((s, r) => s + r.balance, 0)}
            onDone={done}
            onClose={() => setCheckAccount(null)}
          />
        );
      })()}

      {checkLoan && (
        <CheckStatementModal mode="loan" loan={checkLoan} appFigure={-bal(checkLoan.id)} onDone={done} onClose={() => setCheckLoan(null)} />
      )}

      {closeLoan && <CloseLoanModal person={closeLoan} balance={bal(closeLoan.id)} onDone={done} onClose={() => setCloseLoan(null)} />}

      <button
        data-ga="add_entry_click" data-ga-cta-location="wallets" onClick={() => setShowAddEntry(true)}
        className="sm:hidden fixed bottom-6 right-5 z-40 flex items-center gap-2 bg-white text-navy-dark font-semibold text-sm rounded-2xl px-5 py-3 shadow-lg shadow-black/40 hover:bg-white/90 transition"
        aria-label="Add Entry"
      >
        <span className="text-lg leading-none">+</span> Add Entry
      </button>

      {(showAddEntry || loanAction) && (
        <AddEntryModal
          wallets={wallets}
          defaultLoan={loanAction ? { action: loanAction } : undefined}
          onCreated={() => { setShowAddEntry(false); setLoanAction(null); router.refresh(); }}
          onClose={() => { setShowAddEntry(false); setLoanAction(null); }}
        />
      )}
    </>
  );
}
