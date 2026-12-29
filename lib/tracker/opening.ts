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
