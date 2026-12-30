/**
 * An account's opening balance as a transactions row (see
 * app/api/tracker/accounts/[id]/opening). Positive means money was in the
 * account; negative is allowed for an overdrawn account or a card balance.
 * Returns null when the amount is not a usable number.
 */
export function openingEntry(raw: number): { amount: number; type: "credit" | "debit" } | null {
  if (!Number.isFinite(raw)) return null;
  const amount = Math.round(raw * 100) / 100;
  if (Math.abs(amount) > 1e11) return null;
  return { amount: Object.is(amount, -0) ? 0 : amount, type: amount < 0 ? "debit" : "credit" };
}

/**
 * Default date for a new opening balance: the day before the account's
 * first entry, so the opening sits before everything else; today if the
 * account has no entries yet. Dates are YYYY-MM-DD.
 */
export function defaultOpeningDate(firstEntryDate: string | null, today: string): string {
  if (!firstEntryDate) return today;
  const d = new Date(firstEntryDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export type OpeningLineIn = { wallet_id?: unknown; amount?: unknown; holding?: unknown };
export type OpeningLine = { wallet_id: string; amount: number; type: "credit" | "debit"; holding: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Cleans an account's opening lines: one per pot, or per fund per pot on a
 * broker account. Lines with a zero amount are dropped. The same pot can
 * appear more than once only with different funds. Returns the lines, or an
 * error message a person can act on.
 */
export function cleanOpeningLines(raw: unknown): { lines: OpeningLine[] } | { error: string } {
  if (!Array.isArray(raw)) return { error: "lines_required" };
  if (raw.length > 60) return { error: "Too many lines. Keep it under 60." };
  const out: OpeningLine[] = [];
  const seen = new Set<string>();
  for (const r of raw as OpeningLineIn[]) {
    const e = openingEntry(Number(r?.amount));
    if (!e) return { error: "Each line needs an amount as a number." };
    if (e.amount === 0) continue;
    const wid = typeof r.wallet_id === "string" ? r.wallet_id : "";
    if (!UUID.test(wid)) return { error: "Pick the pot for each line." };
    const h = typeof r.holding === "string" ? r.holding.trim().replace(/\s+/g, " ") : "";
    if (h.length > 80) return { error: "Keep fund names under 80 characters." };
    const key = wid + "|" + h.toLowerCase();
    if (seen.has(key)) return { error: h ? `${h} appears twice for the same pot. Add them together.` : "The same pot appears twice. Add them together." };
    seen.add(key);
    out.push({ wallet_id: wid, amount: e.amount, type: e.type, holding: h || null });
  }
  return { lines: out };
}

/**
 * Check against statement, split across pots: for each pot, the target it
 * should hold in this account and what it holds now (as at the check's date).
 * Returns one adjustment per pot that is off by at least a paisa.
 */
export function splitAdjustments(
  targets: { wallet_id: string; target: number }[],
  current: Map<string, number>,
): { wallet_id: string; gap: number; from: number; to: number }[] {
  const out: { wallet_id: string; gap: number; from: number; to: number }[] = [];
  for (const t of targets) {
    const from = Math.round((current.get(t.wallet_id) ?? 0) * 100) / 100;
    const to = Math.round(t.target * 100) / 100;
    const gap = Math.round((to - from) * 100) / 100;
    if (Math.abs(gap) >= 0.005) out.push({ wallet_id: t.wallet_id, gap, from, to });
  }
  return out;
}
