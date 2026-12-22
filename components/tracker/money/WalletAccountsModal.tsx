"use client";

import { useState } from "react";
import Sheet, { ghostBtn, labelCls, primaryBtn, selectCls } from "./Sheet";
import { WALLET_GROUPS, type Account, type WalletGroup } from "@/lib/tracker/money";
import type { Wallet } from "../CreateWalletModal";
import { notifyTrackerChanged } from "@/lib/tracker/changed";

/**
 * A pot's settings (items 8-10, 55): its group, its main account, and the
 * accounts UPI and cash payments come from. Can also place every entry that
 * has no account yet on the main account (balances don't change).
 */
export default function WalletAccountsModal({
  wallet,
  accounts,
  unplaced,
  onSaved,
  onClose,
}: {
  wallet: Wallet;
  accounts: Account[];
  unplaced: number;
  onSaved: (w: Wallet) => void;
  onClose: () => void;
}) {
  const [group, setGroup] = useState<WalletGroup | "">((wallet.wallet_group as WalletGroup) ?? "");
  const [main, setMain] = useState(wallet.main_account_id ?? "");
  const [upi, setUpi] = useState(wallet.upi_account_id ?? "");
  const [cash, setCash] = useState(wallet.cash_account_id ?? "");
  const [place, setPlace] = useState(unplaced > 0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (place && !main) return setError("Choose a main account to place the old entries on.");
    setSaving(true);
    const res = await fetch(`/api/tracker/wallets/${wallet.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        wallet_group: group || null,
        main_account_id: main || null,
        upi_account_id: upi || null,
        cash_account_id: cash || null,
        assign_unplaced: place && unplaced > 0,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "Couldn't save.");
    notifyTrackerChanged();
    onSaved(data.wallet);
  }

  const options = (
    <>
      <option value="">None</option>
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>{a.name}</option>
      ))}
    </>
  );

  return (
    <Sheet
      title={`${wallet.emoji ?? ""} ${wallet.name}: accounts`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={ghostBtn} onClick={onClose}>Cancel</button>
          <button type="button" className={primaryBtn} disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</button>
        </>
      }
    >
      <div>
        <label className={labelCls}>Group</label>
        <select className={selectCls} value={group} onChange={(e) => setGroup(e.target.value as WalletGroup | "")}>
          <option value="">Not set</option>
          {WALLET_GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
      </div>
      {accounts.length === 0 ? (
        <p className="text-sm text-amber-300/80 bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-2">
          Add your accounts first (Wallets → Accounts → New account).
        </p>
      ) : (
        <>
          <div>
            <label className={labelCls}>Main account</label>
            <select className={selectCls} value={main} onChange={(e) => setMain(e.target.value)}>{options}</select>
            <p className="text-xs text-white/35 mt-1">Where this pot&apos;s money usually sits. New entries default to it.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>UPI payments from</label>
              <select className={selectCls} value={upi} onChange={(e) => setUpi(e.target.value)}>{options}</select>
            </div>
            <div>
              <label className={labelCls}>Cash payments from</label>
              <select className={selectCls} value={cash} onChange={(e) => setCash(e.target.value)}>{options}</select>
            </div>
          </div>
          {unplaced > 0 && (
            <label className="flex items-start gap-2 text-sm text-white/70">
              <input type="checkbox" className="mt-1" checked={place} onChange={(e) => setPlace(e.target.checked)} />
              <span>
                Place the {unplaced.toLocaleString("en-IN")} older entr{unplaced === 1 ? "y" : "ies"} with no account on the main account.
                <span className="block text-xs text-white/35">Balances don&apos;t change, only where they sit. Fix the real split later with Check against statement.</span>
              </span>
            </label>
          )}
        </>
      )}
      {error && <p className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{error}</p>}
    </Sheet>
  );
}
