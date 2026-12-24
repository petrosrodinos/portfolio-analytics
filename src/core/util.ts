// Small helpers shared by parsers and analytics.

export type Cell = string | number | boolean | null;
export type Row = Cell[];

export const norm = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Parses "6 668.42", "1,234.50", "1.234,50", "-0.84" or a number. Returns NaN when it cannot. */
export function parseNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  if (v == null) return NaN;
  let s = String(v).replace(/[\s  ']/g, '').replace(/[^\d.,+-]/g, '');
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = /,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
  }
  return s ? Number(s) : NaN;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Local ISO string without a timezone, so dates never shift by a day. */
export function toLocalISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Accepts a Date, an Excel serial number, "DD/MM/YYYY hh:mm:ss" or ISO text. */
export function parseDate(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) return toLocalISO(v);
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const u = new Date(Math.round((v - 25569) * 86400000));
    return toLocalISO(new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds()));
  }
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return toLocalISO(new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)));
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return toLocalISO(new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)));
  return null;
}

export interface Header<K extends string> {
  row: number;
  cols: Partial<Record<K, number>>;
}

/**
 * Finds the header row of a sheet.
 * columns: { key: ['alias one', 'alias two'] }. required: keys that must be present.
 */
export function findHeader<K extends string>(
  rows: Row[],
  columns: Record<K, string[]>,
  required: K[],
  scan = 15,
): Header<K> | null {
  for (let r = 0; r < Math.min(rows.length, scan); r++) {
    const cells = (rows[r] ?? []).map(norm);
    const cols: Partial<Record<K, number>> = {};
    for (const key of Object.keys(columns) as K[]) {
      const i = cells.findIndex((c) => columns[key].includes(c));
      if (i >= 0) cols[key] = i;
    }
    if (required.every((k) => cols[k] !== undefined)) return { row: r, cols };
  }
  return null;
}

/** Reads a cell by header key; undefined when the column is missing. */
export const cell = <K extends string>(row: Row, h: Header<K>, key: K): Cell | undefined => {
  const i = h.cols[key];
  return i === undefined ? undefined : row[i];
};

export const ym = (iso: string) => iso.slice(0, 7);
export const year = (iso: string) => iso.slice(0, 4);
