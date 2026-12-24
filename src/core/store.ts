// Imported files: parsing, merging and saving on this device.
//
// Only the raw rows are saved. Files are parsed again on every load, so parser
// fixes and newly supported platforms apply to files uploaded earlier.

import { parseWorkbook, type FileKind, type RawWorkbook } from '@/parsers';
import type { FxRate, Holding, ParseResult, PlatformId, Transaction } from './model';
import { emptyResult } from './model';
import type { RateOverrides } from './fx';

const KEY = 'portfolio-analytics.v2';

export interface StoredFile extends RawWorkbook {
  key: string;
  importedAt: string;
}

export interface ImportedFile extends StoredFile {
  recognised: boolean;
  parserId: string | null;
  platform: PlatformId | null;
  kind: FileKind | null;
  label: string;
  result: ParseResult;
}

export interface Settings {
  rates: RateOverrides;
}

export const fileKey = (f: RawWorkbook) => `${f.name}|${f.size}|${f.lastModified}`;

/** Adds the parser and parsed result to a stored file. */
export function hydrate(raw: StoredFile): ImportedFile {
  let parsed: ReturnType<typeof parseWorkbook> = null;
  try {
    parsed = parseWorkbook(raw);
  } catch (e) {
    console.error(`Could not parse ${raw.name}`, e);
  }
  if (!parsed) {
    const result = emptyResult();
    result.warnings.push('This file is not a format the dashboard knows yet.');
    return { ...raw, recognised: false, parserId: null, platform: null, kind: null, label: 'Not recognised', result };
  }
  const { parser, result } = parsed;
  return { ...raw, recognised: true, parserId: parser.id, platform: parser.platform, kind: parser.kind, label: parser.label, result };
}

export function loadState(): { files: ImportedFile[]; settings: Settings } {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s && Array.isArray(s.files)) {
      return { files: (s.files as StoredFile[]).map(hydrate), settings: { rates: {}, ...s.settings } };
    }
  } catch {
    /* storage unavailable or corrupt */
  }
  return { files: [], settings: { rates: {} } };
}

/** Returns false when the browser refuses (private mode, quota). */
export function saveState(files: ImportedFile[], settings: Settings): boolean {
  try {
    const stored: StoredFile[] = files.map(({ key, name, size, lastModified, importedAt, sheets }) => ({ key, name, size, lastModified, importedAt, sheets }));
    localStorage.setItem(KEY, JSON.stringify({ files: stored, settings }));
    return true;
  } catch {
    return false;
  }
}

export interface MergedData {
  transactions: Transaction[];
  fxRates: FxRate[];
  /** Newest positions export per platform. */
  snapshots: Map<PlatformId, { asOf: string; holdings: Holding[] }>;
}

/**
 * Merges every imported file.
 * Transactions are de-duplicated by platform + id, so overlapping exports are fine.
 */
export function merge(files: ImportedFile[]): MergedData {
  const tx = new Map<string, Transaction>();
  const fxRates: FxRate[] = [];
  const snapshots: MergedData['snapshots'] = new Map();
  for (const f of files) {
    if (!f.recognised || !f.platform) continue;
    const r = f.result;
    for (const t of r.transactions) tx.set(`${t.platform}:${t.id}`, t);
    fxRates.push(...r.fxRates);
    if (f.kind === 'holdings' && r.asOf) {
      const prev = snapshots.get(f.platform);
      if (!prev || r.asOf > prev.asOf) snapshots.set(f.platform, { asOf: r.asOf, holdings: r.holdings });
    }
  }
  const transactions = [...tx.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { transactions, fxRates, snapshots };
}
