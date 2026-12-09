/** Normalise user input to E.164. 10-digit numbers are assumed Indian (+91). */
export function toE164(input: string): string | null {
  const raw = input.trim();
  const hasPlus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!hasPlus) {
    if (digits.startsWith("00")) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith("0")) digits = "91" + digits.slice(1);
    else if (digits.length === 10) digits = "91" + digits;
  }
  const e164 = "+" + digits;
  return /^\+[1-9][0-9]{7,14}$/.test(e164) ? e164 : null;
}

/** Meta sends numbers as digits without '+'. */
export function fromMeta(waId: string): string | null {
  return toE164("+" + waId.replace(/\D/g, ""));
}

export function digits(e164: string): string {
  return e164.replace(/\D/g, "");
}

/** +919876543210 -> +91 98••• ••210 */
export function maskPhone(e164: string): string {
  const d = digits(e164);
  if (d.length < 8) return e164;
  const cc = d.length > 10 ? d.slice(0, d.length - 10) : d.slice(0, 2);
  const rest = d.slice(cc.length);
  return `+${cc} ${rest.slice(0, 2)}••• ••${rest.slice(-3)}`;
}
