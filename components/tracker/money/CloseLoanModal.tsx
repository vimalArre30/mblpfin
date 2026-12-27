"use client";

import { useState } from "react";
import Sheet, { ghostBtn, inputCls, inr, labelCls, primaryBtn, selectCls } from "./Sheet";
import { CLOSING_CATEGORIES, closingFor } from "@/lib/tracker/money";
import { todayLocalISO } from "@/lib/tracker/dates";
import { notifyTrackerChanged } from "@/lib/tracker/changed";

/** Close a loan or chit (65-67): the leftover becomes one gain or cost entry. */
export default function CloseLoanModal({
  person,
  balance,
  onDone,
  onClose,
}: {
  person: { id: string; name: string };
  balance: number;
  onDone: (msg: string) => void;
  onClose: () => void;
}) {
  const c = closingFor(balance, person.name);
  const [category, setCategory] = useState<string>(c?.category ?? "");
  const [date, setDate] = useState(todayLocalISO());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  if (!c) return null;
  const gain = c.entry_type === "income";
  const options = gain ? CLOSING_CATEGORIES.gain : CLOSING_CATEGORIES.cost;

  async function save() {
    setSaving(true);
    const res = await fetch(`/api/tracker/loans/${person.id}/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, date }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "Couldn't close.");
    notifyTrackerChanged();
    onDone(`${person.name} closed: ${gain ? "gain" : "cost"} ${inr(data.amount, true)} recorded`);
  }

  return (
    <Sheet
      title={`Close ${person.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={ghostBtn} onClick={onClose}>Cancel</button>
          <button type="button" className={primaryBtn} disabled={saving} onClick={save}>
            {saving ? "Closing…" : `Close and record ${inr(c.amount)}`}
          </button>
        </>
      }
    >
      <div className="rounded-xl border border-dashed border-white/20 p-3 flex justify-between text-sm">
        <span className="text-white/70">{gain ? "You received more than you paid" : "You paid more than you got back"}</span>
        <b className={gain ? "text-green-400" : "text-red-400"}>{inr(c.amount, true)}</b>
      </div>
      <p className="text-sm text-white/55">
        Closing records this as {gain ? <b>income</b> : <b>an expense</b>}: what {person.name} {gain ? "earned" : "cost"} you.
        {" "}{person.name} then moves to Settled. Only this one entry counts as income or spending; the instalments and payout never did.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Record it as</label>
          <select className={selectCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Date</label>
          <input type="date" className={`${inputCls} [color-scheme:dark]`} value={date} max={todayLocalISO()} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <p className="text-xs text-white/40">Only close it once it has really ended: the last instalment paid, or nothing more coming back.</p>
      {error && <p className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{error}</p>}
    </Sheet>
  );
}
