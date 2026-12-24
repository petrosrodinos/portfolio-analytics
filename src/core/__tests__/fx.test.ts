import { describe, expect, it } from 'vitest';
import { FxBook } from '../fx';

const book = () =>
  new FxBook('EUR').add([
    { from: 'EUR', to: 'USD', rate: 1.25, date: '2024-01-10T00:00:00' },
    { from: 'USD', to: 'EUR', rate: 0.9, date: '2024-06-01T00:00:00' },
  ]);

describe('FxBook', () => {
  it('uses the rate on or before the date, in both directions', () => {
    const fx = book();
    expect(fx.rate('USD', 'EUR', '2024-03-01T00:00:00')).toBeCloseTo(0.8);
    expect(fx.rate('USD', 'EUR', '2024-07-01T00:00:00')).toBeCloseTo(0.9);
  });

  it('uses the earliest rate for dates before any data', () => {
    expect(book().rate('USD', 'EUR', '2020-01-01T00:00:00')).toBeCloseTo(0.8);
  });

  it('converts to base and returns 1 for the base itself', () => {
    const fx = book();
    expect(fx.toBase(100, 'USD', '2024-07-01T00:00:00')).toBeCloseTo(90);
    expect(fx.toBase(100, 'EUR', '2024-07-01T00:00:00')).toBe(100);
  });

  it('values today with your own rate when set, otherwise the latest in the data', () => {
    expect(book().current('USD')).toBeCloseTo(0.9);
    const fx = new FxBook('EUR', { USD: 0.95 }).add([{ from: 'USD', to: 'EUR', rate: 0.9, date: '2024-06-01T00:00:00' }]);
    expect(fx.current('USD')).toBe(0.95);
    expect(fx.latest('USD')?.rate).toBeCloseTo(0.9);
  });

  it('falls back to your rate when the data has none, and null otherwise', () => {
    expect(new FxBook('EUR', { GBP: 1.2 }).toBase(10, 'GBP', '2024-01-01')).toBeCloseTo(12);
    expect(new FxBook('EUR').toBase(10, 'GBP', '2024-01-01')).toBeNull();
  });

  it('ignores invalid rates', () => {
    const fx = new FxBook('EUR').add([{ from: 'USD', to: 'EUR', rate: NaN, date: '2024-01-01' }]);
    expect(fx.current('USD')).toBeNull();
  });

  describe('today\'s rate', () => {
    const data = [{ from: 'USD', to: 'EUR', rate: 0.9, date: '2024-06-01T00:00:00' }];
    const live = { USD: { rate: 0.93, date: '2024-06-10' }, GBP: { rate: 1.18, date: '2024-06-10' } };

    it('prefers your rate, then the live rate, then the latest in the data', () => {
      expect(new FxBook('EUR', { USD: 0.95 }, live).add(data).today('USD')).toEqual({ rate: 0.95, source: 'yours', date: null });
      expect(new FxBook('EUR', {}, live).add(data).today('USD')).toEqual({ rate: 0.93, source: 'live', date: '2024-06-10' });
      expect(new FxBook('EUR').add(data).today('USD')).toEqual({ rate: 0.9, source: 'data', date: '2024-06-01' });
    });

    it('keeps converting past flows at their own date, not today\'s rate', () => {
      expect(new FxBook('EUR', {}, live).add(data).rate('USD', 'EUR', '2024-07-01')).toBeCloseTo(0.9);
    });

    it('uses the live rate for a currency the data never converts', () => {
      expect(new FxBook('EUR', {}, live).toBase(10, 'GBP', '2024-01-01')).toBeCloseTo(11.8);
    });
  });
});
