// Freedom24 "Cash flow" export (Profile → Cash flow → Export as XLS).
// Turn on "Show cash movements from trades" before exporting so buys, sells
// and currency conversions are included. The export stops at 1,000 rows, so
// export older periods separately; overlapping files are de-duplicated.

import { FEE, TX, emptyResult, makeTx, type FeeKind, type FxRate, type TxType } from '@/core/model';
import { cell, findHeader, norm, parseDate, parseNumber } from '@/core/util';
import type { Parser } from '../types';

const PLATFORM = 'freedom24';

const COLUMNS = {
  id: ['operation №', 'operation no', 'operation no.', 'operation number', '№ операции'],
  date: ['date', 'дата', 'ημερομηνία'],
  direction: ['direction', 'направление', 'κατεύθυνση'],
  comment: ['comment', 'комментарий', 'σχόλιο'],
  amount: ['amount', 'сумма', 'ποσό'],
  currency: ['currency', 'валюта', 'νόμισμα'],
};
type Col = keyof typeof COLUMNS;
const REQUIRED: Col[] = ['id', 'date', 'direction', 'amount', 'currency'];

// Symbols look like GOOG.US, VUAA.EU, GOLD_OLD.US, 06740P221.US
const SYMBOL = /\b([A-Z0-9][A-Z0-9_]*\.(?:US|EU|KZ|HK|UK|DE|[A-Z]{2,3}))\b/g;
const TRADE = /^\s*(Buy|Sell)\s+([\d.,\s]+?)\s+(\S+)\s*\(trade\s*#?(\d+)\)/i;
const CONVERSION = /([\d\s .,]+)\s([A-Z]{3})\s*→\s*([\d\s .,]+)\s([A-Z]{3})/;
const FEE_FX = /Currency exchange of trade \(([A-Z]{3})\) to a currency exchange of the service plan \(([A-Z]{3})\) is (\d+(?:\.\d+)?)/i;
const FEE_TRADE = /\(Trade\s+(\d+)\s+(buy|sell)\s+([^\s)]+)/i;

const lastSymbol = (s: string): string | null => {
  const m = [...s.matchAll(SYMBOL)];
  return m.length ? m[m.length - 1][1] : null;
};

interface Classified {
  type: TxType;
  feeKind?: FeeKind;
  symbol?: string | null;
  qty?: number;
  /** trade number, shared by a trade and its commissions */
  ref?: string;
}

export function classify(direction: string, comment: string, amount: number): Classified {
  const c = comment;
  switch (norm(direction)) {
    case 'card payment':
    case 'bank transfer':
      return { type: amount >= 0 ? TX.DEPOSIT : TX.WITHDRAWAL };
    case 'company internal transfer':
      return { type: TX.TRANSFER };
    case 'blocking':
    case 'unlock':
    case 'fee blocking':
    case 'fee unblocking':
      return { type: TX.HOLD };
    case 'trading fee': {
      const m = c.match(FEE_TRADE);
      return { type: TX.FEE, feeKind: FEE.TRADING, symbol: m?.[3] ?? null, ref: m?.[1] };
    }
    case 'negative cash balance fee':
      return { type: TX.FEE, feeKind: FEE.NEGATIVE_BALANCE };
    case 'other fees':
      if (/deposit|κατάθεσ|пополн/i.test(c)) return { type: TX.FEE, feeKind: FEE.DEPOSIT };
      if (/withdraw|debiting|ανάληψ|вывод/i.test(c)) return { type: TX.FEE, feeKind: FEE.WITHDRAWAL };
      if (/custody|depositary|депозитар/i.test(c)) return { type: TX.FEE, feeKind: FEE.CUSTODY };
      return { type: TX.FEE, feeKind: FEE.OTHER };
    case "the agent's fees on dividends payment":
      return { type: TX.FEE, feeKind: FEE.OTHER, symbol: lastSymbol(c) };
    case 'early termination of a long-term placement':
      return { type: TX.FEE, feeKind: FEE.OTHER };
    case 'dividends':
      return { type: TX.DIVIDEND, symbol: lastSymbol(c) };
    case 'taxes':
      return { type: TX.TAX, symbol: lastSymbol(c) };
    case 'maturity':
      return { type: TX.REDEMPTION, symbol: lastSymbol(c) };
    case 'last': {
      if (CONVERSION.test(c) || /conversion/i.test(c)) return { type: TX.FX };
      const t = c.match(TRADE);
      if (t) return { type: /buy/i.test(t[1]) ? TX.BUY : TX.SELL, qty: parseNumber(t[2]), symbol: t[3], ref: t[4] };
      return { type: TX.OTHER };
    }
    default: {
      const d = norm(direction);
      if (/dividend/.test(d)) return { type: TX.DIVIDEND, symbol: lastSymbol(c) };
      if (/tax/.test(d)) return { type: TX.TAX, symbol: lastSymbol(c) };
      if (/fee|commission/.test(d)) return { type: TX.FEE, feeKind: FEE.OTHER };
      return { type: TX.OTHER };
    }
  }
}

/** Exchange rates mentioned in a row: currency conversions and commission notes. */
export function ratesFrom(comment: string, date: string): FxRate[] {
  const out: FxRate[] = [];
  const conv = comment.match(CONVERSION);
  if (conv) {
    const a = parseNumber(conv[1]);
    const b = parseNumber(conv[3]);
    if (a > 0 && b > 0) out.push({ from: conv[2], to: conv[4], rate: b / a, date });
  }
  const fee = comment.match(FEE_FX);
  if (fee) out.push({ from: fee[1], to: fee[2], rate: parseNumber(fee[3]), date });
  return out.filter((r) => r.rate > 0);
}

const parser: Parser<Col> = {
  id: 'freedom24.cashflow',
  platform: PLATFORM,
  kind: 'transactions',
  label: 'Freedom24 cash flow',
  howTo: 'Profile → Cash flow → turn on "Show cash movements from trades" → Export as XLS. It exports up to 1,000 rows, so export older date ranges as extra files.',

  detect(sheet) {
    return findHeader(sheet.rows, COLUMNS, REQUIRED);
  },

  parse(sheet, header) {
    const res = emptyResult();
    let skipped = 0;
    for (const row of sheet.rows.slice(header.row + 1)) {
      const id = cell(row, header, 'id');
      const date = parseDate(cell(row, header, 'date'));
      const amount = parseNumber(cell(row, header, 'amount'));
      const currency = String(cell(row, header, 'currency') ?? '').trim().toUpperCase();
      if (id == null || id === '' || !date || !Number.isFinite(amount) || !currency) {
        skipped++;
        continue;
      }
      const comment = String(cell(row, header, 'comment') ?? '').replace(/\s+/g, ' ').trim();
      const direction = String(cell(row, header, 'direction') ?? '').trim();
      const k = classify(direction, comment, amount);
      res.transactions.push(
        makeTx({
          id: String(id),
          platform: PLATFORM,
          date,
          amount,
          currency,
          type: k.type,
          feeKind: k.feeKind,
          symbol: k.symbol,
          qty: k.qty,
          ref: k.ref,
          description: comment || direction,
        }),
      );
      res.fxRates.push(...ratesFrom(comment, date));
    }
    if (skipped) res.warnings.push(`${skipped} rows had no date, amount or currency and were skipped.`);
    if (!res.transactions.some((t) => t.type === TX.BUY || t.type === TX.SELL)) {
      res.warnings.push('No buys or sells found. Export again with "Show cash movements from trades" turned on to see results per security.');
    }
    if (res.transactions.length >= 1000) {
      res.warnings.push('This file hit the 1,000-row export limit, so it may not reach back to your first transaction. Export the earlier dates as another file.');
    }
    return res;
  },
};

export default parser;
