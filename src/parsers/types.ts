import type { ParseResult, PlatformId } from '@/core/model';
import type { Header, Row } from '@/core/util';

export interface SheetData {
  name: string;
  rows: Row[];
}

/** An uploaded file as plain rows. Saved as-is so it can be parsed again later. */
export interface RawWorkbook {
  name: string;
  size: number;
  lastModified: number;
  sheets: SheetData[];
}

export type FileKind = 'transactions' | 'holdings';

/**
 * One export format of one platform.
 * detect() looks at a sheet and returns its header when it recognises it.
 * parse() turns the rows into the shared model.
 */
export interface Parser<K extends string = string> {
  id: string;
  platform: PlatformId;
  kind: FileKind;
  label: string;
  /** Where in the platform to find this export. Shown on the upload screen. */
  howTo: string;
  detect(sheet: SheetData): Header<K> | null;
  parse(sheet: SheetData, header: Header<K>, file: RawWorkbook): ParseResult;
}
