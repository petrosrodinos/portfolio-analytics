// Template for a new platform parser (for example Wealthyhood).
//
// 1. Copy this file to src/parsers/<platform>/<export>.ts
// 2. Fill in COLUMNS with the header names of that platform's export.
// 3. Map each row to a transaction type in classify().
// 4. Register it in src/parsers/index.ts and set ready: true in platforms.ts.
// 5. Add a test next to it with a few synthetic rows (see freedom24/__tests__).
//
// Merging, de-duplication, currency conversion and every chart work
// automatically once rows are in the shared model (src/core/model.ts).

import { FEE, TX, emptyResult, makeTx, type FeeKind, type TxType } from '@/core/model';
import { cell, findHeader, norm, parseDate, parseNumber } from '@/core/util';
import type { Parser } from './types';

const PLATFORM = 'example';

const COLUMNS = {
  id: ['transaction id', 'id'],
  date: ['date', 'settlement date'],
  type: ['type', 'transaction type'],
  symbol: ['ticker', 'symbol'],
  qty: ['quantity', 'shares'],
  amount: ['amount', 'total'],
  currency: ['currency'],
  description: ['description', 'details'],
};
type Col = keyof typeof COLUMNS;
const REQUIRED: Col[] = ['date', 'type', 'amount'];

function classify(type: unknown): { type: TxType; feeKind?: FeeKind } {
  switch (norm(type)) {
    case 'deposit': return { type: TX.DEPOSIT };
    case 'withdrawal': return { type: TX.WITHDRAWAL };
    case 'buy': return { type: TX.BUY };
    case 'sell': return { type: TX.SELL };
    case 'dividend': return { type: TX.DIVIDEND };
    case 'fee': return { type: TX.FEE, feeKind: FEE.OTHER };
    default: return { type: TX.OTHER };
  }
}

const parser: Parser<Col> = {
  id: `${PLATFORM}.transactions`,
  platform: PLATFORM,
  kind: 'transactions', // or 'holdings' for a positions export
  label: 'Example transactions',
  howTo: 'Where in the platform to find and export this file.',

  detect(sheet) {
    return findHeader(sheet.rows, COLUMNS, REQUIRED);
  },

  parse(sheet, header) {
    const res = emptyResult();
    sheet.rows.slice(header.row + 1).forEach((row, i) => {
      const date = parseDate(cell(row, header, 'date'));
      const amount = parseNumber(cell(row, header, 'amount'));
      if (!date || !Number.isFinite(amount)) return;
      const k = classify(cell(row, header, 'type'));
      res.transactions.push(
        makeTx({
          id: String(cell(row, header, 'id') ?? `${date}-${i}`),
          platform: PLATFORM,
          date,
          amount, // signed: money in +, money out −
          currency: String(cell(row, header, 'currency') ?? 'GBP').toUpperCase(),
          type: k.type,
          feeKind: k.feeKind,
          symbol: (cell(row, header, 'symbol') as string | null | undefined) ?? null,
          qty: parseNumber(cell(row, header, 'qty')) || null,
          description: String(cell(row, header, 'description') ?? ''),
        }),
      );
      // If the export shows exchange rates, add them so other currencies convert accurately:
      // res.fxRates.push({ from: 'GBP', to: 'EUR', rate: 1.17, date });
    });
    return res;
  },
};

export default parser;
