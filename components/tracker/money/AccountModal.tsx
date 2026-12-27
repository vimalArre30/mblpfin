"use client";

import { useState } from "react";
import Sheet, { ghostBtn, inputCls, labelCls, primaryBtn } from "./Sheet";
import { ACCOUNT_KINDS, type Account, type AccountKind } from "@/lib/tracker/money";
import { notifyTrackerChanged } from "@/lib/tracker/changed";

/** Add or rename an account: where money actually sits (item 7). */
export default function AccountModal({
  account,
  onSaved,
  onClose,
}: {
  account?: Account | null;
  onSaved: (a: Account) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(account?.name ?? "");
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? "bank");
  const [note, setNote] = useState(account?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(archived?: boolean) {
    if (!name.trim()) return setError("Give the account a name, for example HDFC Salary or Cash.");
    setSaving(true);
    const res = await fetch(account ? `/api/tracker/accounts/${account.id}` : "/api/tracker/accounts", {
      method: account ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), kind, note: note.trim() || null, ...(archived !== undefined ? { archived } : {}) }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "Couldn't save the account.");
    notifyTrackerChanged();
    onSaved(data.account);
  }

  return (
    <Sheet
      title={account ? "Edit account" : "New account"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={ghostBtn} onClick={onClose}>Cancel</button>
          <button type="button" className={primaryBtn} disabled={saving} onClick={() => save()}>
            {saving ? "Saving…" : "Save account"}
          </button>
        </>
      }
    >
      <p className="text-sm text-white/50">
        An account is where money physically sits: a bank account, your cash, or a broker. Pots say what the money is for.
      </p>
      <div>
        <label className={labelCls}>Name</label>
        <input className={inputCls} value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="e.g. HDFC Salary, ICICI Wealth, Cash, Kite" autoFocus />
      </div>
      <div>
        <label className={labelCls}>Type</label>
        <div className="flex gap-2">
          {ACCOUNT_KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              onClick={() => setKind(k.value)}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg border transition ${
                kind === k.value ? "bg-white/15 text-white border-white/40" : "text-white/45 border-white/15 hover:text-white/70"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className={labelCls}>Short description <span className="text-white/25 font-normal">(optional)</span></label>
        <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Salary lands here, EMIs go out" />
      </div>
      {account && (
        <button type="button" onClick={() => save(!account.archived_at)} className="text-xs text-white/40 hover:text-white/70 underline">
          {account.archived_at ? "Bring this account back" : "Archive this account (old entries keep it)"}
        </button>
      )}
      {error && <p className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{error}</p>}
    </Sheet>
  );
}
