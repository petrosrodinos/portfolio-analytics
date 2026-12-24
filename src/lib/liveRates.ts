// Today's exchange rates from Frankfurter (https://frankfurter.dev): free, no API key,
// published by the European Central Bank each working day around 16:00 CET.
// Only currency codes are sent, never your files or amounts.

import type { LiveRates, TodayRate } from '@/core/fx';
import { dateShort } from './format';

const API = 'https://api.frankfurter.dev/v1/latest';
const CACHE_KEY = 'portfolio-analytics.live-rates';
/** ECB rates change once per working day, so a few hours is fresh enough. */
export const MAX_AGE_MS = 6 * 60 * 60 * 1000;

export interface LiveRatesCache {
  base: string;
  fetchedAt: number;
  rates: LiveRates;
  /** Requested currencies the ECB doesn't publish, so they aren't asked for again. */
  unsupported?: string[];
}

/** Returns 1 unit of each currency in `base`. Currencies the ECB doesn't publish are left out. */
export async function fetchLiveRates(base: string, currencies: string[], signal?: AbortSignal): Promise<LiveRates> {
  const wanted = [...new Set(currencies)].filter((c) => c !== base && /^[A-Z]{3}$/.test(c));
  if (!wanted.length) return {};
  const url = `${API}?base=${encodeURIComponent(base)}&symbols=${wanted.map(encodeURIComponent).join(',')}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Exchange rate service answered ${res.status}`);
  const body = (await res.json()) as { date?: string; rates?: Record<string, number> };
  const out: LiveRates = {};
  for (const [c, perBase] of Object.entries(body.rates ?? {})) {
    // The API gives units of c per 1 base; the app needs base per 1 unit of c.
    if (perBase > 0) out[c] = { rate: 1 / perBase, date: body.date ?? '' };
  }
  return out;
}

export function readCache(base: string): LiveRatesCache | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as LiveRatesCache | null;
    return c && c.base === base && c.rates ? c : null;
  } catch {
    return null;
  }
}

export function writeCache(cache: LiveRatesCache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* storage unavailable: rates are fetched again next time */
  }
}

/** Where today's rate came from, in words: "your rate", "ECB rate of 23 Dec 2026" … */
export function describeSource(t: TodayRate): string {
  if (t.source === 'yours') return 'your rate';
  if (t.source === 'live') return `ECB rate of ${dateShort(t.date)}`;
  return `latest in your data, ${dateShort(t.date)}`;
}
