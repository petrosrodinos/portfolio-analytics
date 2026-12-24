// Keeps today's exchange rates for the currencies in your data, fetched on load
// and cached for a few hours. Without a connection the last cached rates are used,
// and analytics fall back to the latest rate in your own files.

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LiveRates } from '@/core/fx';
import { fetchLiveRates, MAX_AGE_MS, readCache, writeCache } from '@/lib/liveRates';

const NONE: LiveRates = {};

export type LiveStatus = 'idle' | 'loading' | 'ok' | 'error';

export function useLiveRates(base: string, currencies: string[]) {
  const [cache, setCache] = useState(() => readCache(base));
  const [status, setStatus] = useState<LiveStatus>(cache ? 'ok' : 'idle');
  const [nonce, setNonce] = useState(0);

  const wanted = useMemo(() => currencies.filter((c) => c !== base).sort().join(','), [currencies, base]);

  useEffect(() => {
    if (!wanted) return;
    const list = wanted.split(',');
    const stale = !cache || Date.now() - cache.fetchedAt > MAX_AGE_MS;
    const missing = list.some((c) => !cache?.rates[c] && !cache?.unsupported?.includes(c));
    if (!stale && !missing && nonce === 0) return;

    let cancelled = false;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    setStatus('loading');
    fetchLiveRates(base, list, ctrl.signal)
      .then((rates) => {
        if (cancelled) return;
        const next = { base, fetchedAt: Date.now(), rates, unsupported: list.filter((c) => !rates[c]) };
        writeCache(next);
        setCache(next);
        setStatus('ok');
      })
      .catch(() => {
        if (!cancelled) setStatus('error'); // offline, timed out or service down
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
      ctrl.abort();
    };
    // `cache` is read, not tracked: refetching is driven by the currency list and refresh().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, wanted, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  const rates: LiveRates = cache?.rates ?? NONE;
  return { rates, status, fetchedAt: cache?.fetchedAt ?? null, refresh };
}
