import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchLiveRates } from '../liveRates';

afterEach(() => vi.unstubAllGlobals());

const respond = (body: unknown, ok = true, status = 200) =>
  vi.fn().mockResolvedValue({ ok, status, json: () => Promise.resolve(body) });

describe('fetchLiveRates', () => {
  it('asks only for the other currencies and inverts the rates to "1 unit in base"', async () => {
    const fetch = respond({ base: 'EUR', date: '2026-12-23', rates: { USD: 1.25, GBP: 0.8 } });
    vi.stubGlobal('fetch', fetch);
    const rates = await fetchLiveRates('EUR', ['EUR', 'USD', 'GBP', 'USD']);
    expect(String(fetch.mock.calls[0][0])).toBe('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP');
    expect(rates.USD).toEqual({ rate: 0.8, date: '2026-12-23' });
    expect(rates.GBP.rate).toBeCloseTo(1.25);
  });

  it('makes no request when everything is in the base currency', async () => {
    const fetch = respond({});
    vi.stubGlobal('fetch', fetch);
    expect(await fetchLiveRates('EUR', ['EUR'])).toEqual({});
    expect(fetch).not.toHaveBeenCalled();
  });

  it('fails when the service answers with an error', async () => {
    vi.stubGlobal('fetch', respond({}, false, 503));
    await expect(fetchLiveRates('EUR', ['USD'])).rejects.toThrow('503');
  });
});
