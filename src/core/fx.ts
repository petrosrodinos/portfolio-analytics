// Exchange rates.
// - Past flows convert at rates found in the uploaded data itself (currency
//   conversions, commission notes), on or before each flow's date.
// - Today's holdings and cash convert at today's rate: the one you set, else the
//   live rate (European Central Bank, see src/lib/liveRates.ts), else the latest
//   rate in your data.
// Your rate and the live rate also fill gaps for currencies the data never converts.

import type { FxRate } from './model';
import { toLocalISO } from './util';

interface Point {
  t: number;
  rate: number;
}

export type RateOverrides = Record<string, number>;

/** Today's rates from an outside source: 1 unit of the currency = `rate` units of base. */
export type LiveRates = Record<string, { rate: number; date: string }>;

export type RateSource = 'yours' | 'live' | 'data';
export interface TodayRate {
  rate: number;
  source: RateSource;
  /** ISO date of the rate; null for your own rate */
  date: string | null;
}

export class FxBook {
  readonly base: string;
  readonly overrides: RateOverrides;
  readonly live: LiveRates;
  private series = new Map<string, Point[]>();

  constructor(base: string, overrides: RateOverrides = {}, live: LiveRates = {}) {
    this.base = base;
    this.overrides = overrides;
    this.live = live;
  }

  add(points: FxRate[]): this {
    for (const p of points) {
      if (!(p.rate > 0) || p.from === p.to) continue;
      const t = Date.parse(p.date);
      this.push(`${p.from}>${p.to}`, t, p.rate);
      this.push(`${p.to}>${p.from}`, t, 1 / p.rate);
    }
    for (const s of this.series.values()) s.sort((a, b) => a.t - b.t);
    return this;
  }

  private push(key: string, t: number, rate: number) {
    const s = this.series.get(key);
    if (s) s.push({ t, rate });
    else this.series.set(key, [{ t, rate }]);
  }

  /** Rate on or just before the date; the earliest known rate for earlier dates. */
  rate(from: string, to: string, date: string): number | null {
    if (from === to) return 1;
    const s = this.series.get(`${from}>${to}`);
    if (!s?.length) {
      // No history for this pair: fall back to today's rate.
      if (to === this.base) return this.today(from)?.rate ?? null;
      if (from === this.base) {
        const r = this.today(to)?.rate;
        return r ? 1 / r : null;
      }
      return null;
    }
    const t = Date.parse(date);
    let lo = 0;
    let hi = s.length - 1;
    let best = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (s[mid].t <= t) {
        best = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return s[best].rate;
  }

  /** The rate used to value what you hold today, and where it came from. */
  today(from: string): TodayRate | null {
    if (this.overrides[from] > 0) return { rate: this.overrides[from], source: 'yours', date: null };
    const live = this.live[from];
    if (live && live.rate > 0) return { rate: live.rate, source: 'live', date: live.date };
    const l = this.latest(from);
    return l ? { rate: l.rate, source: 'data', date: toLocalISO(l.date).slice(0, 10) } : null;
  }

  current(from: string): number | null {
    if (from === this.base) return 1;
    return this.today(from)?.rate ?? null;
  }

  /** The newest rate found in the data, ignoring overrides. */
  latest(from: string): { rate: number; date: Date } | null {
    const s = this.series.get(`${from}>${this.base}`);
    if (!s?.length) return null;
    const p = s[s.length - 1];
    return { rate: p.rate, date: new Date(p.t) };
  }

  toBase(amount: number, currency: string, date: string): number | null {
    const r = this.rate(currency, this.base, date);
    return r == null ? null : amount * r;
  }
}
