// Synthetic history: no real account data.
import { describe, expect, it } from 'vitest';
import { FxBook } from '../fx';
import { walkHistory, type BaseTx } from '../history';
import { makeTx, type TxType } from '../model';

let n = 0;
const tx = (date: string, type: TxType, amount: number, extra: Partial<BaseTx> = {}): BaseTx => ({
  ...makeTx({ id: ++n, platform: 'test', date: `${date}T12:00:00`, type, amount, currency: 'EUR', feeKind: type === 'fee' ? 'trading' : undefined }),
  base: amount,
  ...extra,
});

const all: BaseTx[] = [
  tx('2024-01-01', 'deposit', 1000),
  tx('2024-01-02', 'buy', -500, { symbol: 'AAA', qty: 10, ref: '1' }),
  tx('2024-01-02', 'fee', -5, { symbol: 'AAA', ref: '1' }),
  tx('2024-02-01', 'sell', 240, { symbol: 'AAA', qty: 4, ref: '2' }),
  tx('2024-02-01', 'fee', -2, { symbol: 'AAA', ref: '2' }),
  tx('2024-03-01', 'sell', 100, { symbol: 'BBB', qty: 1, ref: '3' }), // never bought in these files
  tx('2024-04-01', 'sell', 270, { symbol: 'AAA', qty: 6, ref: '4' }),
];

describe('walkHistory', () => {
  const { trades, balance } = walkHistory(all, new FxBook('EUR'));

  it('works out each sale against the average cost, commissions included', () => {
    // Cost of 10 shares = 500 + 5 commission → 50.50 each.
    expect(trades[0]).toMatchObject({ symbol: 'AAA', proceeds: 238, costKnown: true });
    expect(trades[0].cost).toBeCloseTo(202);
    expect(trades[0].pnl).toBeCloseTo(36);
    expect(trades[2].cost).toBeCloseTo(303);
    expect(trades[2].pnl).toBeCloseTo(-33);
  });

  it('records the commissions inside each result', () => {
    // sale fee 2 + 4/10 of the 5 purchase commission
    expect(trades[0].fees).toBeCloseTo(4);
    expect(trades[2].fees).toBeCloseTo(3);
  });

  it('marks sales without a known purchase', () => {
    expect(trades[1]).toMatchObject({ symbol: 'BBB', costKnown: false, cost: 0 });
  });

  it('realised results add up to what came in minus what went out', () => {
    const aaa = trades.filter((t) => t.symbol === 'AAA').reduce((s, t) => s + t.pnl, 0);
    expect(aaa).toBeCloseTo(240 + 270 - 500 - 5 - 2);
  });

  it('records the end-of-day balance as cash plus holdings at cost', () => {
    expect(balance.map((b) => b.date)).toEqual(['2024-01-01', '2024-01-02', '2024-02-01', '2024-03-01', '2024-04-01']);
    expect(balance[1]).toMatchObject({ cash: 495, invested: 500, total: 995, net: 1000 });
    expect(balance[2].invested).toBeCloseTo(300);
    expect(balance[4]).toMatchObject({ invested: 0, net: 1000 });
    expect(balance[4].cash).toBeCloseTo(1000 - 500 - 5 + 240 - 2 + 100 + 270);
  });

  it('keeps the cost of shares still held, with its commissions', () => {
    const h = walkHistory(all.slice(0, 5), new FxBook('EUR'));
    expect(h.open.get('AAA')?.cost).toBeCloseTo(303);
    expect(h.open.get('AAA')?.fees).toBeCloseTo(3);
    expect(h.tradeCommissions).toBeCloseTo(7);
  });
});
