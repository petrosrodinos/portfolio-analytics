// Parser registry. To support a new platform, import its parsers here and add
// them to PARSERS. Each uploaded file is offered to every parser in order; the
// first whose detect() recognises a sheet reads it.

import type { ParseResult } from '@/core/model';
import freedom24CashFlow from './freedom24/cashFlow';
import freedom24Positions from './freedom24/positions';
import type { Parser, RawWorkbook } from './types';
// import wealthyhoodTransactions from './wealthyhood/transactions';

export const PARSERS: Parser[] = [
  freedom24CashFlow as Parser,
  freedom24Positions as Parser,
  // wealthyhoodTransactions as Parser,
];

export function parseWorkbook(file: RawWorkbook): { parser: Parser; result: ParseResult } | null {
  for (const sheet of file.sheets) {
    for (const parser of PARSERS) {
      const header = parser.detect(sheet);
      if (header) return { parser, result: parser.parse(sheet, header, file) };
    }
  }
  return null;
}

export type { Parser, RawWorkbook, SheetData, FileKind } from './types';
