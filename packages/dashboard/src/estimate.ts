/**
 * Estimates: a number and a unit in the form, saved as text such as "3 days"
 * or "5 points", so older free-text estimates still read.
 */

/** The usual ways a team sizes work. */
export const ESTIMATE_UNITS = [
  { id: 'points', one: 'point', many: 'points' },
  { id: 'hours', one: 'hour', many: 'hours' },
  { id: 'days', one: 'day', many: 'days' },
  { id: 'weeks', one: 'week', many: 'weeks' },
] as const;

/** "3 days" → 3 and days. Older text that names no unit reads as days. */
export function parseEstimate(text: string | null | undefined): { amount: string; unit: string } {
  const found = /^\s*(\d+(?:[.,]\d+)?)\s*([a-z]*)/i.exec(text ?? '');
  if (!found) return { amount: '', unit: 'days' };
  const word = found[2]!.toLowerCase();
  const unit =
    ESTIMATE_UNITS.find((u) => word && (u.id.startsWith(word) || word.startsWith(u.one)))?.id ??
    (word.startsWith('p') || word === 'sp'
      ? 'points'
      : word.startsWith('h')
        ? 'hours'
        : word.startsWith('w')
          ? 'weeks'
          : 'days');
  return { amount: found[1]!.replace(',', '.'), unit };
}

/** 3 and days → "3 days"; nothing, zero or not a number → no estimate. */
export function formatEstimate(amount: string, unit: string): string | null {
  const n = Number(amount.replace(',', '.'));
  if (!amount.trim() || !Number.isFinite(n) || n <= 0) return null;
  const kind = ESTIMATE_UNITS.find((u) => u.id === unit) ?? ESTIMATE_UNITS[2];
  const shown = String(Math.round(n * 100) / 100);
  return `${shown} ${n === 1 ? kind.one : kind.many}`;
}

/** The estimate a form sends: the number and unit, or older plain text. */
export function estimateFromForm(form: FormData): string | null {
  const get = (name: string) => {
    const entry = form.get(name);
    return typeof entry === 'string' ? entry : '';
  };
  if (form.has('estimateAmount')) return formatEstimate(get('estimateAmount'), get('estimateUnit'));
  return get('estimate').trim() || null;
}

/** Whether the form says anything about the estimate. */
export function formHasEstimate(form: FormData): boolean {
  return form.has('estimateAmount') || form.has('estimate');
}
