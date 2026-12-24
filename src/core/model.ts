// The shared data model. Every platform parser turns its own export into these
// shapes, so analytics and UI never need to know which platform data came from.

export const TX = {
  DEPOSIT: 'deposit', // money you put into the platform
  WITHDRAWAL: 'withdrawal', // money you took out
  BUY: 'buy', // cash paid for a security (amount is negative)
  SELL: 'sell', // cash received for a security (amount is positive)
  REDEMPTION: 'redemption', // a bond or fund paid back at maturity
  FX: 'fx', // one leg of a currency conversion
  DIVIDEND: 'dividend',
  TAX: 'tax', // withholding tax on dividends
  FEE: 'fee', // any cost; see FeeKind
  TRANSFER: 'transfer', // moving cash between your own accounts
  HOLD: 'hold', // temporary blocks that cancel out; ignored in analysis
  OTHER: 'other',
} as const;
export type TxType = (typeof TX)[keyof typeof TX];

export const FEE = {
  TRADING: 'trading',
  DEPOSIT: 'deposit',
  WITHDRAWAL: 'withdrawal',
  NEGATIVE_BALANCE: 'negative_balance',
  CUSTODY: 'custody',
  OTHER: 'other',
} as const;
export type FeeKind = (typeof FEE)[keyof typeof FEE];

export const FEE_LABELS: Record<FeeKind, string> = {
  trading: 'Trading commissions',
  deposit: 'Deposit commissions',
  withdrawal: 'Withdrawal commissions',
  negative_balance: 'Negative balance interest',
  custody: 'Custody and account fees',
  other: 'Other fees',
};

export const TX_LABELS: Record<TxType, string> = {
  deposit: 'Deposit',
  withdrawal: 'Withdrawal',
  buy: 'Buy',
  sell: 'Sell',
  redemption: 'Redemption',
  fx: 'Currency conversion',
  dividend: 'Dividend',
  tax: 'Tax',
  fee: 'Fee',
  transfer: 'Own transfer',
  hold: 'Block / unblock',
  other: 'Other',
};

/** Platform identifier, e.g. "freedom24". Registered in src/parsers/platforms.ts. */
export type PlatformId = string;

/**
 * A normalised transaction.
 * amount is signed from your point of view: money in is positive, money out negative.
 * date is a local ISO string, "YYYY-MM-DDTHH:MM:SS".
 */
export interface Transaction {
  id: string;
  platform: PlatformId;
  account: string;
  date: string;
  type: TxType;
  feeKind: FeeKind | null;
  amount: number;
  currency: string;
  symbol: string | null;
  qty: number | null;
  /** The platform's trade number, linking a buy or sell to its commissions. */
  ref: string | null;
  description: string;
}

/** A position held at the time of an export. value is in the position's currency. */
export interface Holding {
  platform: PlatformId;
  symbol: string;
  qty: number;
  avgPrice: number | null;
  price: number | null;
  value: number;
  /** null when the export does not say; analytics then use the currency of your trades in it. */
  currency: string | null;
  asOf: string;
}

/** An exchange rate seen in the data: 1 unit of `from` = `rate` units of `to`. */
export interface FxRate {
  from: string;
  to: string;
  rate: number;
  date: string;
}

/** What every parser returns. */
export interface ParseResult {
  transactions: Transaction[];
  holdings: Holding[];
  fxRates: FxRate[];
  warnings: string[];
  /** For holdings files: when the snapshot was taken. */
  asOf: string | null;
}

type TxInput = Pick<Transaction, 'platform' | 'date' | 'type' | 'amount' | 'currency'> & {
  id: string | number;
  account?: string;
  feeKind?: FeeKind | null;
  symbol?: string | null;
  qty?: number | null;
  ref?: string | number | null;
  description?: string;
};

export function makeTx(f: TxInput): Transaction {
  return {
    id: String(f.id),
    platform: f.platform,
    account: f.account ?? '',
    date: f.date,
    type: f.type,
    feeKind: f.type === TX.FEE ? (f.feeKind ?? FEE.OTHER) : null,
    amount: Number(f.amount) || 0,
    currency: f.currency,
    symbol: f.symbol ?? null,
    qty: f.qty ?? null,
    ref: f.ref == null || f.ref === '' ? null : String(f.ref),
    description: f.description ?? '',
  };
}

export function emptyResult(): ParseResult {
  return { transactions: [], holdings: [], fxRates: [], warnings: [], asOf: null };
}
