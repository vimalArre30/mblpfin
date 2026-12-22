"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AddEntryModal from "../AddEntryModal";
import type { Wallet } from "../CreateWalletModal";
import CheckStatementModal from "./CheckStatementModal";
import CloseLoanModal from "./CloseLoanModal";
import { inr } from "./Sheet";
import { LOAN_ACTIONS, sideOf, type LoanAction } from "@/lib/tracker/money";

/** Top of a person / loan / chit page (31, 34): the net, the four actions, check and Close. */
export default function PersonPanel({
  person,
  balance,
  wallets,
}: {
  person: { id: string; name: string; amount_unset: boolean | null };
  balance: number;
  wallets: Wallet[];
}) {
  const router = useRouter();
  const [loan, setLoan] = useState<LoanAction | null>(null);
  const [check, setCheck] = useState(false);
  const [close, setClose] = useState(false);
  const [toast, setToast] = useState("");
  const side = sideOf(balance, !!person.amount_unset);

  function done(msg: string) {
    setCheck(false);
    setClose(false);
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
    router.refresh();
  }

  const heading = person.amount_unset
    ? "Amount not set yet"
    : side === "owed_to_you" ? `${person.name} owes you`
    : side === "you_owe" ? `You owe ${person.name}`
    : `You and ${person.name} are settled`;

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6" style={{ borderLeft: "4px solid #7C3AED" }}>
      <p className="text-sm text-white/55">{heading}</p>
      <p className={`text-3xl font-bold mt-1 ${side === "owed_to_you" ? "text-green-400" : side === "you_owe" ? "text-red-400" : "text-white"}`}>
        {person.amount_unset ? "—" : inr(Math.abs(balance), true)}
      </p>
      <p className="text-xs text-white/40 mt-2">
        One running balance. Lending or repaying moves it towards &ldquo;owes you&rdquo;; borrowing or getting money back moves it towards &ldquo;you owe&rdquo;. It switches sides by itself.
      </p>
      <div className="flex flex-wrap gap-2 mt-4">
        {LOAN_ACTIONS.map((a) => {
          const primary = (side === "owed_to_you" && a.value === "got_back") || (side === "you_owe" && a.value === "repay");
          return (
            <button
              key={a.value}
              type="button"
              onClick={() => setLoan(a.value)}
              className={`text-sm font-semibold rounded-xl px-4 py-2 transition ${primary ? "bg-white text-[#0F1E40]" : "border border-white/20 text-white/75 hover:border-white/40"}`}
            >
              {a.label}
            </button>
          );
        })}
        {(side === "you_owe" || person.amount_unset) && (
          <button type="button" onClick={() => setCheck(true)} className="text-sm font-semibold rounded-xl px-4 py-2 border border-white/20 text-white/75 hover:border-white/40">
            Check against statement
          </button>
        )}
        {!person.amount_unset && Math.abs(balance) >= 0.005 && (
          <button type="button" onClick={() => setClose(true)} className="text-sm font-semibold rounded-xl px-4 py-2 border border-white/20 text-white/75 hover:border-white/40">
            Close…
          </button>
        )}
      </div>
      {toast && <p className="mt-3 text-sm text-green-300">{toast}</p>}

      {loan && (
        <AddEntryModal
          wallets={wallets}
          defaultLoan={{ action: loan, personId: person.id }}
          onCreated={() => { setLoan(null); router.refresh(); }}
          onClose={() => setLoan(null)}
        />
      )}
      {check && (
        <CheckStatementModal
          mode="loan"
          loan={person}
          appFigure={-balance}
          onDone={done}
          onClose={() => setCheck(false)}
        />
      )}
      {close && <CloseLoanModal person={person} balance={balance} onDone={done} onClose={() => setClose(false)} />}
    </div>
  );
}
