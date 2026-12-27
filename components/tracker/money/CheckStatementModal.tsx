"use client";

import { useState } from "react";
import Sheet, { ghostBtn, inputCls, inr, labelCls, primaryBtn, selectCls } from "./Sheet";
import { statementGap, type Account } from "@/lib/tracker/money";
import { todayLocalISO } from "@/lib/tracker/dates";
import { notifyTrackerChanged } from "@/lib/tracker/changed";

type PotShare = { id: string; name: string; emoji: string | null; share: number };

/**
 * Check against statement (35-42).
 *  account mode: app figure = every pot's balance in the account; the gap goes
 *                to one pot (default: the one with the largest share).
 *  loan mode:    app figure = what you owe on the loan.
 * The server recomputes the app figure before writing; this preview only shows it.
 */
export default function CheckStatementModal({
  mode,
  account,
  pots,
  appFigure,
  loan,
  onDone,
  onClose,
}: {
  mode: "account" | "loan";
  account?: Account;
  pots?: PotShare[];
  appFigure: number;
  loan?: { id: string; name: string };
  onDone: (msg: string) => void;
  onClose: () => void;
}) {
  const sorted = [...(pots ?? [])].sort((a, b) => Math.abs(b.share) - Math.abs(a.share));
  const [statement, setStatement] = useState("");
  const [potId, setPotId] = useState(sorted[0]?.id ?? "");
  const [date, setDate] = useState(todayLocalISO());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const v = parseFloat(statement.replace(/[,₹\s]/g, ""));
  const gap = Number.isFinite(v) ? statementGap(mode === "loan" ? -v : v, mode === "loan" ? -appFigure : appFigure) : null;

  const what =
    mode === "loan" ? "Outstanding on the loan statement"
    : account?.kind === "cash" ? "Cash you counted"
    : account?.kind === "broker" ? "Holdings at cost (from the broker)"
    : "Balance on the bank statement";

  async function save() {
    if (!Number.isFinite(v)) return setError("Type the figure from your statement first.");
    if (mode === "account" && !potId) return setError("Choose which pot the difference goes to.");
    setSaving(true);
    const res = await fetch("/api/tracker/adjustments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        mode === "account"
          ? { scope: "account", account_id: account!.id, wallet_id: potId, statement: v, date }
          : { scope: "loan", wallet_id: loan!.id, statement: v, date }
      ),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "Couldn't save.");
    notifyTrackerChanged();
    const name = mode === "account" ? account!.name : loan!.name;
    onDone(data.matched ? `${name} matches. Nothing to adjust.` : `${name} now matches: ${data.gap > 0 ? "+" : ""}${inr(data.gap, true)} adjustment`);
  }

  return (
    <Sheet
      title={`Check ${mode === "account" ? account?.name : loan?.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={ghostBtn} onClick={onClose}>Cancel</button>
          <button type="button" className={primaryBtn} disabled={saving} onClick={save}>
            {saving ? "Saving…" : gap === 0 ? "They match" : "Add balance adjustment"}
          </button>
        </>
      }
    >
      <div>
        <label className={labelCls}>{what}</label>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/50 text-sm">₹</span>
          <input className={`${inputCls} pl-8`} inputMode="decimal" value={statement} onChange={(e) => { setStatement(e.target.value); setError(""); }} placeholder="0" autoFocus />
        </div>
      </div>
      <div className="rounded-xl border border-dashed border-white/20 p-3 text-sm space-y-1">
        <div className="flex justify-between text-white/60"><span>MBL PFin shows</span><b className="text-white">{inr(appFigure, true)}</b></div>
        <div className="flex justify-between text-white/60"><span>Statement</span><b className="text-white">{Number.isFinite(v) ? inr(v, true) : "—"}</b></div>
        {gap !== null && (
          <div className="flex justify-between pt-2 mt-1 border-t border-white/15 font-semibold">
            <span>{gap === 0 ? "They match" : "Difference (statement minus app)"}</span>
            <span className={gap > 0 ? "text-green-400" : gap < 0 ? "text-red-400" : "text-white"}>{gap > 0 ? "+" : ""}{inr(gap, true)}</span>
          </div>
        )}
      </div>
      {mode === "account" && (
        <div>
          <label className={labelCls}>Put the difference in</label>
          <select className={selectCls} value={potId} onChange={(e) => setPotId(e.target.value)}>
            {sorted.map((p) => <option key={p.id} value={p.id}>{p.emoji ?? ""} {p.name}</option>)}
          </select>
        </div>
      )}
      <div>
        <label className={labelCls}>Statement date</label>
        <input type="date" className={`${inputCls} [color-scheme:dark]`} value={date} max={todayLocalISO()} onChange={(e) => setDate(e.target.value)} />
      </div>
      <p className="text-xs text-white/40">
        This adds one <b>Balance adjustment</b>. It changes the balance only: it isn&apos;t income or spending and doesn&apos;t show in Insights.
      </p>
      {error && <p className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{error}</p>}
    </Sheet>
  );
}
