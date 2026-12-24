// Turns merged transactions and holdings into everything the dashboard shows.
// All money is converted to the base currency: flows at the rate of their own
// date, what you hold today at today's rate.

import { TX, type FeeKind, type Holding, type Transaction } from './model';
import type { FxBook, TodayRate } from './fx';
import { walkHistory, type BalancePoint, type BaseTx, type ClosedTrade } from './history';
import type { MergedData } from './store';
import { year, ym } from './util';

export interface Filter {
  platform: string; // '' = all
  year: string; // '' = all time
}

export type { BaseTx, BalancePoint, ClosedTrade } from './history';

export interface Totals {
  deposits: number;
  withdrawals: number;
  dividends: number;
  taxes: number;
  fees: Partial<Record<FeeKind, number>>;
  /** number of fee rows of each kind */
  feeCounts: Partial<Record<FeeKind, number>>;
  feeTotal: number;
  buys: number;
  sells: number;
  trades: number;
  depositCount: number;
  withdrawalCount: number;
}

export interface SecurityResult {
  symbol: string;
  currency: string | null;
  bought: number;
  sold: number;
  dividends: number;
  taxes: number;
  fees: number;
  value: number;
  held: number;
  trades: number;
  first: string | null;
  last: string | null;
  priceResult: number;
  income: number;
  total: number;
  open: boolean;
  /** Sold or held, but no purchase in the files: cost unknown, result overstated. */
  noBuy: boolean;
}

export interface MonthPoint {
  month: string; // YYYY-MM
  deposits: number;
  withdrawals: number;
  dividends: number;
  fees: Partial<Record<FeeKind, number>>;
  /** running total of deposits minus withdrawals */
  net: number;
}

export interface FeeAverage {
  kind: FeeKind;
  total: number;
  /** what the average is per, e.g. "per trade" */
  per: string;
  count: number;
  average: number | null;
  /** fee as a share of the money it was charged on (traded value, deposits…), when that applies */
  shareOf: { label: string; value: number } | null;
}

export interface TradeStats {
  /** sales with a known cost */
  count: number;
  wins: number;
  losses: number;
  winRate: number | null;
  total: number;
  average: number | null;
  averageWin: number | null;
  averageLoss: number | null;
  best: ClosedTrade | null;
  worst: ClosedTrade | null;
  /** sales left out because the purchase isn't in the files */
  unknownCost: number;
}

/**
 * The all-time result split so fees are visible: what your investments made before
 * any fee, every fee paid, and what is left. Adds up to `totalResult`.
 */
export interface ProfitAfterFees {
  /** sales with a known cost: received minus what was paid, before commissions */
  realised: number;
  /** what you hold today at market prices minus what you paid, before commissions */
  unrealised: number;
  /** dividends after tax */
  income: number;
  beforeFees: number;
  /** commissions on buys and sells */
  tradingFees: number;
  /** deposit and withdrawal commissions, negative balance interest and other charges */
  otherFees: number;
  afterFees: number;
  /** currency moves on cash, and sales or holdings whose purchase isn't in the files */
  other: number;
  /** = totalResult */
  total: number;
  /** fees as a share of the profit before fees */
  feeShare: number | null;
  /** the non-trading fees by kind, biggest first */
  otherByKind: { kind: FeeKind; total: number; count: number }[];
  /** each charge of kind "other" or "custody", newest first: these have no clearer name */
  otherCharges: BaseTx[];
}

export interface Analysis {
  base: string;
  filter: Filter;
  years: string[];
  first: string | null;
  last: string | null;
  flows: Totals;
  allTime: Totals;
  holdings: (Holding & { currency: string; base: number })[];
  snapshotDates: { platform: string; asOf: string }[];
  cash: { currency: string; amount: number; base: number }[];
  /** Today's rate for each currency you hold; null when there is none. */
  ratesUsed: { currency: string; today: TodayRate | null }[];
  holdingsValue: number;
  cashValue: number;
  currentValue: number;
  hasHoldings: boolean;
  netContributed: number;
  totalResult: number;
  returnPct: number | null;
  securities: SecurityResult[];
  breakdown: { label: string; value: number }[];
  series: MonthPoint[];
  dividendsByYear: { year: string; gross: number; tax: number }[];
  transactions: BaseTx[];
  missingRates: string[];
  /** end-of-day balance over all time (cash + holdings at cost) */
  balance: BalancePoint[];
  /** sales in the period, oldest first */
  trades: ClosedTrade[];
  tradeStats: TradeStats;
  feeAverages: FeeAverage[];
  /** fees ÷ (deposits + withdrawals + trades) in the period */
  averageFeePerTransaction: number | null;
  profitAfterFees: ProfitAfterFees;
}

export function analyze(data: MergedData, fx: FxBook, filter: Filter): Analysis {
  const missing = new Set<string>();
  const toBase = (t: Transaction) => {
    const v = fx.toBase(t.amount, t.currency, t.date);
    if (v == null) {
      missing.add(t.currency);
      return 0;
    }
    return v;
  };
  const nowRate = (currency: string) => {
    const r = fx.current(currency);
    if (r == null) missing.add(currency);
    return r ?? 0;
  };

  const onPlatform = (p: string) => !filter.platform || p === filter.platform;
  const all: BaseTx[] = data.transactions.filter((t) => onPlatform(t.platform)).map((t) => ({ ...t, base: toBase(t) }));
  const period = filter.year ? all.filter((t) => year(t.date) === filter.year) : all;

  const flows = totals(period);
  const allTime = totals(all);

  // ---- What you hold now ----
  const tradeCurrency = new Map<string, string>();
  for (const t of all) if ((t.type === TX.BUY || t.type === TX.SELL) && t.symbol) tradeCurrency.set(t.symbol, t.currency);

  const holdings: Analysis['holdings'] = [];
  const snapshotDates: Analysis['snapshotDates'] = [];
  for (const [platform, snap] of data.snapshots) {
    if (!onPlatform(platform)) continue;
    snapshotDates.push({ platform, asOf: snap.asOf });
    for (const h of snap.holdings) {
      const currency = h.currency ?? tradeCurrency.get(h.symbol) ?? fx.base;
      holdings.push({ ...h, currency, base: nowRate(currency) * h.value });
    }
  }
  holdings.sort((a, b) => b.base - a.base);

  const cashByCurrency = new Map<string, number>();
  for (const t of all) cashByCurrency.set(t.currency, (cashByCurrency.get(t.currency) ?? 0) + t.amount);
  const cash = [...cashByCurrency]
    .filter(([, v]) => Math.abs(v) >= 0.005)
    .map(([currency, amount]) => ({ currency, amount, base: nowRate(currency) * amount }));

  const valued = new Set([...holdings.map((h) => h.currency), ...cash.map((c) => c.currency)]);
  const ratesUsed: Analysis['ratesUsed'] = [...valued]
    .filter((c) => c !== fx.base)
    .map((c) => ({ currency: c, today: fx.today(c) }));

  const holdingsValue = sum(holdings.map((h) => h.base));
  const cashValue = sum(cash.map((c) => c.base));
  const currentValue = holdingsValue + cashValue;

  // ---- Overall result (always all-time) ----
  const netContributed = allTime.deposits - allTime.withdrawals;
  const totalResult = currentValue - netContributed;
  const returnPct = allTime.deposits > 0 ? totalResult / allTime.deposits : null;

  // ---- Per security ----
  const securities = perSecurity(all, holdings);
  const history = walkHistory(all, fx);
  const trades = filter.year ? history.trades.filter((t) => year(t.date) === filter.year) : history.trades;
  const operations = flows.depositCount + flows.withdrawalCount + flows.trades;

  // ---- Profit before and after fees (always all-time) ----
  const realised = sum(history.trades.filter((t) => t.costKnown).map((t) => t.pnl + t.fees));
  const heldValue = new Map<string, number>();
  for (const h of holdings) heldValue.set(h.symbol, (heldValue.get(h.symbol) ?? 0) + h.base);
  let unrealised = 0;
  for (const [symbol, value] of heldValue) {
    const p = history.open.get(symbol);
    if (p) unrealised += value - (p.cost - p.fees);
  }
  const dividendsNet = allTime.dividends - allTime.taxes;
  const beforeFees = realised + unrealised + dividendsNet;
  const tradingFees = allTime.fees.trading ?? 0;
  const otherFees = allTime.feeTotal - tradingFees;
  const afterFees = beforeFees - allTime.feeTotal;
  const profitAfterFees: ProfitAfterFees = {
    realised,
    unrealised,
    income: dividendsNet,
    beforeFees,
    tradingFees,
    otherFees,
    afterFees,
    other: totalResult - afterFees,
    total: totalResult,
    feeShare: beforeFees > 0 ? allTime.feeTotal / beforeFees : null,
    otherByKind: (Object.entries(allTime.fees) as [FeeKind, number][])
      .filter(([k, v]) => k !== 'trading' && Math.abs(v) > 0.004)
      .sort((x, y) => y[1] - x[1])
      .map(([kind, total]) => ({ kind, total, count: allTime.feeCounts[kind] ?? 0 })),
    otherCharges: all.filter((t) => t.type === TX.FEE && (t.feeKind === 'other' || t.feeKind === 'custody')).reverse(),
  };

  // ---- Where the result came from ----
  const investments = sum(securities.map((s) => s.priceResult));
  const income = allTime.dividends - allTime.taxes;
  const breakdown = [
    { label: 'Price changes on stocks and ETFs', value: investments },
    { label: 'Dividends after tax', value: income },
    { label: 'Fees', value: -allTime.feeTotal },
    { label: 'Currency moves on cash, and other', value: totalResult - investments - income + allTime.feeTotal },
  ];

  // ---- Time series ----
  let running = filter.year ? sum(all.filter((t) => year(t.date) < filter.year && (t.type === TX.DEPOSIT || t.type === TX.WITHDRAWAL)).map((t) => t.base)) : 0;
  const months = new Map(monthRange(period).map((m) => [m, { month: m, deposits: 0, withdrawals: 0, dividends: 0, fees: {}, net: 0 } as MonthPoint]));
  for (const t of period) {
    const m = months.get(ym(t.date));
    if (!m) continue;
    if (t.type === TX.DEPOSIT) m.deposits += t.base;
    else if (t.type === TX.WITHDRAWAL) m.withdrawals += -t.base;
    else if (t.type === TX.DIVIDEND || t.type === TX.TAX) m.dividends += t.base;
    else if (t.type === TX.FEE && t.feeKind) m.fees[t.feeKind] = (m.fees[t.feeKind] ?? 0) - t.base;
  }
  const series = [...months.values()].map((m) => {
    running += m.deposits - m.withdrawals;
    return { ...m, net: running };
  });

  const divByYear = new Map<string, { year: string; gross: number; tax: number }>();
  for (const t of all) {
    if (t.type !== TX.DIVIDEND && t.type !== TX.TAX) continue;
    const y = year(t.date);
    const e = divByYear.get(y) ?? { year: y, gross: 0, tax: 0 };
    if (t.type === TX.DIVIDEND) e.gross += t.base;
    else e.tax += -t.base;
    divByYear.set(y, e);
  }

  return {
    base: fx.base,
    filter,
    years: [...new Set(all.map((t) => year(t.date)))].sort(),
    first: all[0]?.date ?? null,
    last: all[all.length - 1]?.date ?? null,
    flows,
    allTime,
    holdings,
    snapshotDates,
    cash,
    ratesUsed,
    holdingsValue,
    cashValue,
    currentValue,
    hasHoldings: snapshotDates.length > 0,
    netContributed,
    totalResult,
    returnPct,
    securities,
    breakdown,
    series,
    dividendsByYear: [...divByYear.values()].sort((a, b) => a.year.localeCompare(b.year)),
    transactions: period,
    missingRates: [...missing],
    balance: history.balance,
    trades,
    tradeStats: tradeStats(trades),
    feeAverages: feeAverages(flows),
    averageFeePerTransaction: operations ? flows.feeTotal / operations : null,
    profitAfterFees,
  };
}

function perSecurity(all: BaseTx[], holdings: Analysis['holdings']): SecurityResult[] {
  type Acc = Omit<SecurityResult, 'priceResult' | 'income' | 'total' | 'open' | 'noBuy'>;
  const map = new Map<string, Acc>();
  const get = (symbol: string): Acc => {
    let s = map.get(symbol);
    if (!s) {
      s = { symbol, currency: null, bought: 0, sold: 0, dividends: 0, taxes: 0, fees: 0, value: 0, held: 0, trades: 0, first: null, last: null };
      map.set(symbol, s);
    }
    return s;
  };
  for (const t of all) {
    if (!t.symbol) continue;
    const s = get(t.symbol);
    switch (t.type) {
      case TX.BUY: s.bought += -t.base; s.trades++; s.currency = t.currency; break;
      case TX.SELL:
      case TX.REDEMPTION: s.sold += t.base; s.trades++; s.currency ??= t.currency; break;
      case TX.DIVIDEND: s.dividends += t.base; break;
      case TX.TAX: s.taxes += -t.base; break;
      case TX.FEE: s.fees += -t.base; break;
      default: continue;
    }
    s.first ??= t.date;
    s.last = t.date;
  }
  for (const h of holdings) {
    const s = get(h.symbol);
    s.value += h.base;
    s.held += h.qty;
    s.currency ??= h.currency;
  }
  return [...map.values()]
    .filter((s) => s.trades > 0 || s.value > 0)
    .map((s) => {
      const priceResult = s.sold + s.value - s.bought;
      return {
        ...s,
        priceResult,
        income: s.dividends - s.taxes,
        total: priceResult + s.dividends - s.taxes - s.fees,
        open: s.value > 0,
        noBuy: s.bought === 0 && (s.sold > 0 || s.value > 0),
      };
    })
    .sort((a, b) => b.total - a.total);
}

function tradeStats(trades: ClosedTrade[]): TradeStats {
  const known = trades.filter((t) => t.costKnown);
  const wins = known.filter((t) => t.pnl > 0);
  const losses = known.filter((t) => t.pnl < 0);
  const avg = (xs: ClosedTrade[]) => (xs.length ? sum(xs.map((t) => t.pnl)) / xs.length : null);
  const byPnl = [...known].sort((a, b) => b.pnl - a.pnl);
  return {
    count: known.length,
    wins: wins.length,
    losses: losses.length,
    winRate: known.length ? wins.length / known.length : null,
    total: sum(known.map((t) => t.pnl)),
    average: avg(known),
    averageWin: avg(wins),
    averageLoss: avg(losses),
    best: byPnl[0] ?? null,
    worst: byPnl.length ? byPnl[byPnl.length - 1] : null,
    unknownCost: trades.length - known.length,
  };
}

function feeAverages(f: Totals): FeeAverage[] {
  const basis: Record<FeeKind, { per: string; count: number; of?: { label: string; amount: number } }> = {
    trading: { per: 'per trade', count: f.trades, of: { label: 'of the value traded', amount: f.buys + f.sells } },
    deposit: { per: 'per deposit', count: f.depositCount, of: { label: 'of the money deposited', amount: f.deposits } },
    withdrawal: { per: 'per withdrawal', count: f.withdrawalCount, of: { label: 'of the money withdrawn', amount: f.withdrawals } },
    negative_balance: { per: 'per day charged', count: f.feeCounts.negative_balance ?? 0 },
    custody: { per: 'per charge', count: f.feeCounts.custody ?? 0 },
    other: { per: 'per charge', count: f.feeCounts.other ?? 0 },
  };
  return (Object.entries(f.fees) as [FeeKind, number][])
    .filter(([, total]) => Math.abs(total) > 0.004)
    .sort((a, b) => b[1] - a[1])
    .map(([kind, total]) => {
      const b = basis[kind];
      // A fee charged with no matching operation in the period (e.g. a deposit fee
      // whose deposit fell in the previous year) is averaged per charge instead.
      const count = b.count || f.feeCounts[kind] || 0;
      return {
        kind,
        total,
        per: b.count ? b.per : 'per charge',
        count,
        average: count ? total / count : null,
        shareOf: b.of && b.of.amount > 0 ? { label: b.of.label, value: total / b.of.amount } : null,
      };
    });
}

function totals(list: BaseTx[]): Totals {
  const t: Totals = { deposits: 0, withdrawals: 0, dividends: 0, taxes: 0, fees: {}, feeCounts: {}, feeTotal: 0, buys: 0, sells: 0, trades: 0, depositCount: 0, withdrawalCount: 0 };
  for (const x of list) {
    switch (x.type) {
      case TX.DEPOSIT: t.deposits += x.base; t.depositCount++; break;
      case TX.WITHDRAWAL: t.withdrawals += -x.base; t.withdrawalCount++; break;
      case TX.DIVIDEND: t.dividends += x.base; break;
      case TX.TAX: t.taxes += -x.base; break;
      case TX.FEE:
        if (x.feeKind) {
          t.fees[x.feeKind] = (t.fees[x.feeKind] ?? 0) - x.base;
          t.feeCounts[x.feeKind] = (t.feeCounts[x.feeKind] ?? 0) + 1;
        }
        t.feeTotal += -x.base;
        break;
      case TX.BUY: t.buys += -x.base; t.trades++; break;
      case TX.SELL: t.sells += x.base; t.trades++; break;
      default: break;
    }
  }
  return t;
}

function monthRange(list: { date: string }[]): string[] {
  if (!list.length) return [];
  const last = ym(list[list.length - 1].date);
  let [y, m] = ym(list[0].date).split('-').map(Number);
  const out: string[] = [];
  for (let guard = 0; guard < 1200; guard++) {
    const k = `${y}-${String(m).padStart(2, '0')}`;
    out.push(k);
    if (k >= last) break;
    if (++m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
