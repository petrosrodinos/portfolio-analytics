// End-to-end check of merging and analytics on a small synthetic portfolio.
import { describe, expect, it } from 'vitest';
import { analyze } from '../analytics';
import { FxBook } from '../fx';
import { hydrate, merge, type StoredFile } from '../store';

const HEADER = ['Operation №', 'Date', 'Direction', 'Comment', 'Amount', 'Currency'];
const file = (name: string, rows: unknown[][], lastModified = 0): StoredFile => ({
  key: name,
  name,
  size: 1,
  lastModified,
  importedAt: '2024-01-01T00:00:00',
  sheets: [{ name: 'S', rows: rows as StoredFile['sheets'][0]['rows'] }],
});

const cash = file('cash.xlsx', [
  HEADER,
  [1, '02/01/2024 10:00', 'Card payment', '', 1000, 'EUR'],
  [2, '02/01/2024 10:05', 'Other fees', 'Commission for deposit', -5, 'EUR'],
  [3, '03/01/2024 10:00', 'Last', 'Conversion 990.00 EUR → 1100.00 USD', -990, 'EUR'],
  [4, '03/01/2024 10:00', 'Last', 'Conversion 990.00 EUR → 1100.00 USD', 1100, 'USD'],
  [5, '04/01/2024 10:00', 'Last', 'Buy 10 AAA.US (trade 77)', -1000, 'USD'],
  [6, '04/01/2024 10:00', 'Trading fee', 'Fee (Trade 77 buy AAA.US)', -2, 'USD'],
  [7, '01/06/2025 10:00', 'Dividends', 'Dividends AAA.US', 10, 'USD'],
  [8, '01/06/2025 10:00', 'Taxes', 'Tax AAA.US', -1.5, 'USD'],
]);
// The same row again in an overlapping export must not be counted twice.
const overlap = file('cash-older.xlsx', [HEADER, [1, '02/01/2024 10:00', 'Card payment', '', 1000, 'EUR']]);
const positions = file('positions.xlsx', [['Ticker', 'Qty', 'Price', 'Value'], ['AAA.US', 10, 120, 1200]], Date.parse('2025-06-02T00:00:00'));

describe('analyze', () => {
  const data = merge([cash, overlap, positions].map(hydrate));
  const usdToEur = 990 / 1100; // 0.9 from the conversion
  const a = analyze(data, new FxBook('EUR').add(data.fxRates), { platform: '', year: '' });

  it('de-duplicates overlapping exports', () => {
    expect(data.transactions).toHaveLength(8);
    expect(a.allTime.depositCount).toBe(1);
  });

  it('adds up deposits, fees and dividends in euros', () => {
    expect(a.allTime.deposits).toBeCloseTo(1000);
    expect(a.allTime.feeTotal).toBeCloseTo(5 + 2 * usdToEur);
    expect(a.allTime.fees.deposit).toBeCloseTo(5);
    expect(a.allTime.dividends - a.allTime.taxes).toBeCloseTo(8.5 * usdToEur);
  });

  it("values what you hold today and the total result", () => {
    const usdCash = 1100 - 1000 - 2 + 10 - 1.5;
    expect(a.cash.find((c) => c.currency === 'USD')?.amount).toBeCloseTo(usdCash);
    expect(a.currentValue).toBeCloseTo((1200 + usdCash) * usdToEur + 5);
    expect(a.totalResult).toBeCloseTo(a.currentValue - 1000);
  });

  it('breaks the result down so the parts add up to the total', () => {
    const sum = a.breakdown.reduce((s, b) => s + b.value, 0);
    expect(sum).toBeCloseTo(a.totalResult);
  });

  it('works out the result per security', () => {
    const s = a.securities.find((x) => x.symbol === 'AAA.US')!;
    expect(s.bought).toBeCloseTo(1000 * usdToEur);
    expect(s.value).toBeCloseTo(1200 * usdToEur);
    expect(s.total).toBeCloseTo((1200 - 1000 + 8.5 - 2) * usdToEur);
    expect(s.noBuy).toBe(false);
  });

  it('filters flows by year but keeps the overall result all-time', () => {
    const y = analyze(data, new FxBook('EUR').add(data.fxRates), { platform: '', year: '2025' });
    expect(y.flows.deposits).toBe(0);
    expect(y.flows.dividends).toBeGreaterThan(0);
    expect(y.totalResult).toBeCloseTo(a.totalResult);
    expect(y.years).toEqual(['2024', '2025']);
  });

  it('averages fees per operation they belong to', () => {
    const trading = a.feeAverages.find((f) => f.kind === 'trading')!;
    expect(trading).toMatchObject({ per: 'per trade', count: 1 });
    expect(trading.average).toBeCloseTo(2 * usdToEur);
    expect(trading.shareOf?.value).toBeCloseTo(2 / 1000);
    const deposit = a.feeAverages.find((f) => f.kind === 'deposit')!;
    expect(deposit).toMatchObject({ per: 'per deposit', count: 1, average: 5 });
    expect(a.averageFeePerTransaction).toBeCloseTo((5 + 2 * usdToEur) / 2);
  });

  it('builds a balance history ending at cash plus holdings at cost', () => {
    const last = a.balance[a.balance.length - 1];
    expect(last.invested).toBeCloseTo(1000 * usdToEur);
    expect(last.net).toBeCloseTo(1000);
  });

  it('splits the total result into profit before fees, fees and the rest', () => {
    const p = a.profitAfterFees;
    expect(p.total).toBeCloseTo(a.totalResult);
    expect(p.beforeFees).toBeCloseTo(p.realised + p.unrealised + p.income);
    expect(p.afterFees).toBeCloseTo(p.beforeFees - a.allTime.feeTotal);
    expect(p.afterFees + p.other).toBeCloseTo(a.totalResult);
    expect(p.tradingFees + p.otherFees).toBeCloseTo(a.allTime.feeTotal);
  });
});
