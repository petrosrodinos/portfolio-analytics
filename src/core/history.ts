// Replays every transaction in date order to rebuild what the exports don't state
// directly: the account balance on each day and the result of each sale.
//
// Exports contain no past share prices, so holdings are valued at what you paid
// (average cost). Today's market value comes from the positions export instead.

import { TX, type Transaction } from './model';
import type { FxBook } from './fx';

/** A transaction with its amount in the base currency at the rate of its date. */
export interface BaseTx extends Transaction {
  base: number;
}

export interface ClosedTrade {
  date: string;
  symbol: string;
  currency: string;
  qty: number | null;
  /** what the sale brought in, after its own commissions (base currency) */
  proceeds: number;
  /** average cost of the shares sold, including purchase commissions */
  cost: number;
  /** after commissions */
  pnl: number;
  pct: number | null;
  /** commissions inside this result: the sale's own plus its share of the purchase commissions */
  fees: number;
  /** false when the files don't hold the purchase, so the cost is unknown */
  costKnown: boolean;
  ref: string | null;
}

export interface BalancePoint {
  /** YYYY-MM-DD, end of day */
  date: string;
  /** cash in every currency, converted at that day's rate */
  cash: number;
  /** holdings at what you paid for them, before commissions */
  invested: number;
  total: number;
  /** deposits minus withdrawals so far */
  net: number;
}

interface Position {
  qty: number;
  /** cost including purchase commissions, for profit per sale */
  cost: number;
  /** cost without commissions, for the balance */
  book: number;
  /** purchase commissions inside `cost` */
  fees: number;
  /** false once a buy without a quantity appears */
  qtyKnown: boolean;
}

export interface OpenPosition {
  /** what you paid for the shares still held, including purchase commissions */
  cost: number;
  /** the purchase commissions inside `cost` */
  fees: number;
}

export interface History {
  trades: ClosedTrade[];
  balance: BalancePoint[];
  /** cost still tied up in each security at the end */
  open: Map<string, OpenPosition>;
  /** commissions linked to a buy or sell by trade number (inside trade and holding results) */
  tradeCommissions: number;
}

export function walkHistory(all: BaseTx[], fx: FxBook): History {
  // Commissions are separate rows that share the trade number with their trade.
  const tradeRefs = new Set(all.flatMap((t) => ((t.type === TX.BUY || t.type === TX.SELL) && t.ref ? [t.ref] : [])));
  const feeByRef = new Map<string, number>();
  for (const t of all) {
    if (t.type === TX.FEE && t.ref && tradeRefs.has(t.ref)) feeByRef.set(t.ref, (feeByRef.get(t.ref) ?? 0) - t.base);
  }
  const tradeCommissions = [...feeByRef.values()].reduce((a, b) => a + b, 0);

  const positions = new Map<string, Position>();
  const cash = new Map<string, number>();
  const trades: ClosedTrade[] = [];
  const balance: BalancePoint[] = [];
  let net = 0;

  const closeDay = (day: string) => {
    let c = 0;
    for (const [cur, amount] of cash) if (Math.abs(amount) >= 0.005) c += amount * (fx.rate(cur, fx.base, `${day}T23:59:59`) ?? 0);
    let invested = 0;
    for (const p of positions.values()) invested += p.book;
    balance.push({ date: day, cash: c, invested, total: c + invested, net });
  };

  let day: string | null = null;
  for (const t of all) {
    const d = t.date.slice(0, 10);
    if (day && d !== day) closeDay(day);
    day = d;

    cash.set(t.currency, (cash.get(t.currency) ?? 0) + t.amount);
    if (t.type === TX.DEPOSIT || t.type === TX.WITHDRAWAL) net += t.base;
    if (!t.symbol) continue;
    const fee = t.ref ? (feeByRef.get(t.ref) ?? 0) : 0;

    if (t.type === TX.BUY) {
      const p = positions.get(t.symbol) ?? { qty: 0, cost: 0, book: 0, fees: 0, qtyKnown: true };
      p.cost += -t.base + fee;
      p.book += -t.base;
      p.fees += fee;
      if (t.qty && t.qty > 0) p.qty += t.qty;
      else p.qtyKnown = false;
      positions.set(t.symbol, p);
    } else if (t.type === TX.SELL || t.type === TX.REDEMPTION) {
      const p = positions.get(t.symbol);
      const sellFee = t.type === TX.SELL ? fee : 0;
      const proceeds = t.base - sellFee;
      let cost = 0;
      let buyFees = 0;
      let costKnown = false;
      if (p && p.cost > 0) {
        const partial = t.type === TX.SELL && !!t.qty && p.qtyKnown && p.qty > 0;
        const frac = partial ? Math.min(1, t.qty! / p.qty) : 1;
        // Selling more than the files show you bought means part of the cost is missing.
        costKnown = !(partial && t.qty! > p.qty + 1e-9);
        cost = p.cost * frac;
        buyFees = p.fees * frac;
        p.cost -= cost;
        p.fees -= buyFees;
        p.book -= p.book * frac;
        p.qty = partial ? Math.max(0, p.qty - t.qty!) : 0;
        if (frac >= 1 || p.qty < 1e-9) Object.assign(p, { qty: 0, cost: 0, book: 0, fees: 0, qtyKnown: true });
      }
      const pnl = proceeds - cost;
      trades.push({
        date: t.date,
        symbol: t.symbol,
        currency: t.currency,
        qty: t.qty,
        proceeds,
        cost,
        pnl,
        pct: cost > 0 ? pnl / cost : null,
        fees: sellFee + buyFees,
        costKnown,
        ref: t.ref,
      });
    }
  }
  if (day) closeDay(day);
  const open = new Map<string, OpenPosition>();
  for (const [symbol, p] of positions) if (p.cost > 0.004) open.set(symbol, { cost: p.cost, fees: p.fees });
  return { trades, balance, open, tradeCommissions };
}
