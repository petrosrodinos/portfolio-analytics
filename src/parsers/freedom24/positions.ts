// Freedom24 "Open positions" export (Profile → Portfolio → Open positions → Export as XLS).
// Gives what you hold right now, which the dashboard needs for today's value.

import { emptyResult } from '@/core/model';
import { cell, findHeader, parseNumber, toLocalISO } from '@/core/util';
import type { Parser } from '../types';

const PLATFORM = 'freedom24';

const COLUMNS = {
  symbol: ['ticker', 'тикер'],
  qty: ['qty', 'quantity', 'кол-во'],
  avgPrice: ['entry price', 'цена входа'],
  price: ['price', 'цена'],
  value: ['value', 'стоимость'],
};
type Col = keyof typeof COLUMNS;
const REQUIRED: Col[] = ['symbol', 'qty', 'price', 'value'];

const num = (v: unknown) => {
  const n = parseNumber(v);
  return Number.isFinite(n) ? n : null;
};

const parser: Parser<Col> = {
  id: 'freedom24.positions',
  platform: PLATFORM,
  kind: 'holdings',
  label: 'Freedom24 open positions',
  howTo: "Profile → Portfolio → Open positions → Export as XLS. Upload a fresh one whenever you want today's value.",

  detect(sheet) {
    // Cash flow exports have no Ticker column, so the two never clash.
    return findHeader(sheet.rows, COLUMNS, REQUIRED);
  },

  parse(sheet, header, file) {
    const res = emptyResult();
    res.asOf = toLocalISO(new Date(file.lastModified || Date.now()));
    for (const row of sheet.rows.slice(header.row + 1)) {
      const symbol = String(cell(row, header, 'symbol') ?? '').trim();
      const qty = num(cell(row, header, 'qty'));
      if (!symbol || qty == null || /^total/i.test(symbol)) continue;
      res.holdings.push({
        platform: PLATFORM,
        symbol,
        qty,
        avgPrice: num(cell(row, header, 'avgPrice')),
        price: num(cell(row, header, 'price')),
        value: num(cell(row, header, 'value')) ?? 0,
        // Freedom24 shows values in the trading currency. US listings trade in USD;
        // for anything else analytics use the currency of your own trades in it.
        currency: symbol.endsWith('.US') ? 'USD' : null,
        asOf: res.asOf,
      });
    }
    if (!res.holdings.length) res.warnings.push('No positions found in this file.');
    return res;
  },
};

export default parser;
