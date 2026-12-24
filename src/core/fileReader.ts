// Reads an uploaded .xlsx, .xls or .csv file into plain rows, entirely in the browser.
// Date cells become local "YYYY-MM-DDTHH:MM:SS" text so rows can be saved as JSON
// and parsed again later.

import type { RawWorkbook } from '@/parsers/types';
import { toLocalISO, type Cell, type Row } from './util';

export async function readWorkbook(file: File): Promise<RawWorkbook> {
  // Loaded on demand so the first screen stays light.
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  return {
    name: file.name,
    size: file.size,
    lastModified: file.lastModified || Date.now(),
    sheets: wb.SheetNames.map((name) => ({
      name,
      rows: XLSX.utils
        .sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: true, defval: null, blankrows: false })
        .map((row): Row => row.map((c): Cell => (c instanceof Date ? toLocalISO(c) : (c as Cell)))),
    })),
  };
}
