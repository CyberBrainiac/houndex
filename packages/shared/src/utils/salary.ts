// Helpers for salaries (openspec change 261217-1343, DO8, design.md §4).

/** The currencies of a salary. */
export type SalaryCurrency = 'UAH' | 'USD' | 'EUR';

/** A monthly salary read from a text. `min` or `max` is `null` when the text gives one end. */
export interface SalaryText {
  readonly min: number | null;
  readonly max: number | null;
  readonly currency: SalaryCurrency;
  readonly period: 'month';
}

/** The currency signs and words of a salary text. */
const CURRENCY_TOKEN = /\$|€|₴|грн\.?/giu;

const CURRENCY_OF: Readonly<Record<string, SalaryCurrency>> = {
  $: 'USD',
  '€': 'EUR',
  '₴': 'UAH',
  грн: 'UAH',
  'грн.': 'UAH',
};

/** A whole number, also with a space between the groups of three digits (`25 000`). */
const NUMBER = String.raw`\d{1,3}(?: \d{3})+|\d+`;

/** `від` or `до` before one amount, or a range of two amounts with a dash. */
const AMOUNTS = new RegExp(
  String.raw`^(?:(від|до) )?(${NUMBER})(?: ?[-‐‑–—−] ?(${NUMBER}))?$`,
  'u',
);

/** The number of a matched amount, or `null` when it is too large to be exact. */
function toNumber(text: string): number | null {
  const value = Number(text.replaceAll(' ', ''));
  return Number.isSafeInteger(value) ? value : null;
}

/**
 * Reads a monthly salary from a text such as `$3000–4500`, `від $1200` or `25 000 грн`, or
 * returns `null` (salary range, currency).
 */
export function parseSalaryText(text: string): SalaryText | null {
  const currencies = new Set(
    (text.match(CURRENCY_TOKEN) ?? []).map(
      (token) => CURRENCY_OF[token.toLowerCase()],
    ),
  );
  if (currencies.size !== 1) return null;
  const [currency] = [...currencies];
  if (!currency) return null;
  // Each kind of space is one space, so `25 000` with a no-break space also reads.
  const amounts = text
    .replace(CURRENCY_TOKEN, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
  const match = AMOUNTS.exec(amounts);
  if (!match) return null;
  const [, word, first, second] = match;
  const from = toNumber(first ?? '');
  if (from === null) return null;
  if (second !== undefined) {
    const to = toNumber(second);
    if (to === null || from > to) return null;
    return { min: from, max: to, currency, period: 'month' };
  }
  if (word === 'від')
    return { min: from, max: null, currency, period: 'month' };
  if (word === 'до') return { min: null, max: from, currency, period: 'month' };
  return { min: from, max: from, currency, period: 'month' };
}
