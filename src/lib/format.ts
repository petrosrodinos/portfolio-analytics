// Money, number and date formatting. See DESIGN.md → Typography.

const cache = new Map<string, Intl.NumberFormat>();
function nf(currency: string, digits: number): Intl.NumberFormat {
  const k = `${currency}|${digits}`;
  let f = cache.get(k);
  if (!f) {
    try {
      f = new Intl.NumberFormat('en-IE', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits });
    } catch {
      f = new Intl.NumberFormat('en-IE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    }
    cache.set(k, f);
  }
  return f;
}

// True minus sign plus a word joiner, so a line never breaks between the sign and the amount.
const MINUS = '\u2212\u2060';

/** €1,234.56 with a true minus sign. */
export const money = (v: number, currency = 'EUR', digits = 2) => nf(currency, digits).format(v || 0).replace('-', MINUS);
export const moneyRound = (v: number, currency = 'EUR') => money(v, currency, 0);
/** Always shows the sign: +€12.00, −€3.40 */
export const signed = (v: number, currency = 'EUR', digits = 2) =>
  (v > 0.004 ? '+' : v < -0.004 ? MINUS : '') + money(Math.abs(v), currency, digits);
export const pct = (v: number | null, digits = 1) =>
  v == null || !Number.isFinite(v) ? '–' : `${v > 0 ? '+' : v < 0 ? MINUS : ''}${Math.abs(v * 100).toFixed(digits)}%`;
export const share = (v: number, digits = 0) => `${Math.abs(v * 100).toFixed(digits)}%`;
export const num = (v: number | null, digits = 0) =>
  v == null || !Number.isFinite(v) ? '–' : v.toLocaleString('en-IE', { maximumFractionDigits: digits });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dateShort = (iso: string | null | undefined) =>
  iso ? `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}` : '–';
export const monthLabel = (k: string) => `${MONTHS[+k.slice(5, 7) - 1]} ${k.slice(2, 4)}`;

/** Tailwind text colour for a signed value. */
export const toneClass = (v: number) => (v > 0.004 ? 'text-gain' : v < -0.004 ? 'text-loss' : '');
