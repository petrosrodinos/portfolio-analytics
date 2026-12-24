// Synthetic rows shaped like a Freedom24 cash flow export. Not real account data.
import { describe, expect, it } from 'vitest';
import { parseWorkbook } from '../..';
import type { RawWorkbook } from '../../types';
import { classify, ratesFrom } from '../cashFlow';

const HEADER = ['Operation №', 'Date', 'Direction', 'Comment', 'Amount', 'Currency'];

const workbook = (rows: (string | number)[][]): RawWorkbook => ({
  name: 'cash.xlsx',
  size: 1,
  lastModified: 0,
  sheets: [{ name: 'Sheet1', rows: [['Cash flow'], HEADER, ...rows] }],
});

describe('classify', () => {
  it.each([
    ['Card payment', '', 500, { type: 'deposit' }],
    ['Bank transfer', '', -200, { type: 'withdrawal' }],
    ['Blocking', '', -10, { type: 'hold' }],
    ['Negative cash balance fee', '', -0.5, { type: 'fee', feeKind: 'negative_balance' }],
    ['Other fees', 'Commission for deposit', -2, { type: 'fee', feeKind: 'deposit' }],
    ['Other fees', 'Χρέωση κατάθεσης', -2, { type: 'fee', feeKind: 'deposit' }],
    ['Other fees', 'Commission for withdrawal', -7, { type: 'fee', feeKind: 'withdrawal' }],
    ['Other fees', 'Something else', -1, { type: 'fee', feeKind: 'other' }],
    ['Dividends', 'Dividends on AAA.US', 3, { type: 'dividend', symbol: 'AAA.US' }],
    ['Taxes', 'Tax withheld BBB.US', -0.45, { type: 'tax', symbol: 'BBB.US' }],
    ['Last', 'Conversion 100.00 EUR → 110.00 USD', -100, { type: 'fx' }],
  ])('%s / %s', (direction, comment, amount, expected) => {
    expect(classify(direction, comment, amount)).toMatchObject(expected);
  });

  it('reads trading fees with their symbol', () => {
    expect(classify('Trading fee', 'Commission (Trade 123 buy AAA.US)', -1.2)).toEqual({ type: 'fee', feeKind: 'trading', symbol: 'AAA.US', ref: '123' });
  });

  it('reads buys and sells with quantity and symbol', () => {
    expect(classify('Last', 'Buy 2.5 AAA.US (trade #123)', -250)).toEqual({ type: 'buy', qty: 2.5, symbol: 'AAA.US', ref: '123' });
    expect(classify('Last', 'Sell 1 BBB.US (trade 456)', 90)).toMatchObject({ type: 'sell', symbol: 'BBB.US' });
  });
});

describe('ratesFrom', () => {
  it('reads conversions', () => {
    const [r] = ratesFrom('Conversion 1 000.00 EUR → 1 100.00 USD', '2024-01-01');
    expect(r).toMatchObject({ from: 'EUR', to: 'USD' });
    expect(r.rate).toBeCloseTo(1.1);
  });

  it('reads the rate in commission notes, even when a full stop follows it', () => {
    const [r] = ratesFrom('Currency exchange of trade (USD) to a currency exchange of the service plan (EUR) is 0.9100.', '2024-01-01');
    expect(r).toEqual({ from: 'USD', to: 'EUR', rate: 0.91, date: '2024-01-01' });
  });
});

describe('Freedom24 cash flow parser', () => {
  it('is detected and reads every row into the shared model', () => {
    const parsed = parseWorkbook(
      workbook([
        [1, '02/01/2024 10:00:00', 'Card payment', '', 1000, 'EUR'],
        [2, '03/01/2024 10:00:00', 'Last', 'Conversion 1000.00 EUR → 1100.00 USD', -1000, 'EUR'],
        [3, '03/01/2024 10:00:00', 'Last', 'Conversion 1000.00 EUR → 1100.00 USD', 1100, 'USD'],
        [4, '04/01/2024 10:00:00', 'Last', 'Buy 10 AAA.US (trade 77)', -1000, 'USD'],
        [5, '04/01/2024 10:00:00', 'Trading fee', 'Fee (Trade 77 buy AAA.US)', -2, 'USD'],
        ['', '', '', '', '', ''],
      ]),
    );
    expect(parsed?.parser.id).toBe('freedom24.cashflow');
    const r = parsed!.result;
    expect(r.transactions.map((t) => t.type)).toEqual(['deposit', 'fx', 'fx', 'buy', 'fee']);
    expect(r.transactions[0]).toMatchObject({ id: '1', platform: 'freedom24', date: '2024-01-02T10:00:00', amount: 1000, currency: 'EUR' });
    expect(r.fxRates).toHaveLength(2);
    expect(r.warnings).toEqual(['1 rows had no date, amount or currency and were skipped.']);
  });

  it('warns when the export has no trade rows', () => {
    const r = parseWorkbook(workbook([[1, '02/01/2024', 'Card payment', '', 100, 'EUR']]))!.result;
    expect(r.warnings.some((w) => w.includes('Show cash movements from trades'))).toBe(true);
  });
});
