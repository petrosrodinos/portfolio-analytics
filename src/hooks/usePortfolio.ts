// App state: imported files, settings and filters, plus the derived analysis.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { analyze, type Filter } from '@/core/analytics';
import { readWorkbook } from '@/core/fileReader';
import { FxBook } from '@/core/fx';
import { fileKey, hydrate, loadState, merge, saveState, type ImportedFile, type Settings } from '@/core/store';
import { toLocalISO } from '@/core/util';
import { useLiveRates } from './useLiveRates';

export const BASE_CURRENCY = 'EUR';

export function usePortfolio() {
  const [initial] = useState(loadState);
  const [files, setFiles] = useState<ImportedFile[]>(initial.files);
  const [settings, setSettings] = useState<Settings>(initial.settings);
  const [filter, setFilter] = useState<Filter>({ platform: '', year: '' });
  const [busy, setBusy] = useState(false);

  // Save on every change; warn once if the browser refuses.
  const warned = useRef(false);
  useEffect(() => {
    if (!saveState(files, settings) && !warned.current) {
      warned.current = true;
      toast.warning('This browser would not keep your files, so you will need to upload them again next time.');
    }
  }, [files, settings]);

  const merged = useMemo(() => merge(files), [files]);
  const currencies = useMemo(() => [...new Set(merged.transactions.map((t) => t.currency))].sort(), [merged]);
  const live = useLiveRates(BASE_CURRENCY, currencies);
  const fx = useMemo(() => new FxBook(BASE_CURRENCY, settings.rates, live.rates).add(merged.fxRates), [merged, settings.rates, live.rates]);
  const hasTransactions = files.some((f) => f.kind === 'transactions');
  const analysis = useMemo(() => (hasTransactions ? analyze(merged, fx, filter) : null), [hasTransactions, merged, fx, filter]);

  const platforms = useMemo(() => [...new Set(files.flatMap((f) => (f.platform ? [f.platform] : [])))], [files]);

  // Drop filters that no longer match the data.
  useEffect(() => {
    if (filter.year && analysis && !analysis.years.includes(filter.year)) setFilter((f) => ({ ...f, year: '' }));
    if (filter.platform && !platforms.includes(filter.platform)) setFilter((f) => ({ ...f, platform: '' }));
  }, [analysis, filter, platforms]);

  const importFiles = useCallback(async (list: FileList | File[]) => {
    const incoming = [...list];
    if (!incoming.length) return;
    setBusy(true);
    const added: ImportedFile[] = [];
    for (const file of incoming) {
      try {
        const wb = await readWorkbook(file);
        const record = hydrate({ ...wb, key: fileKey(wb), importedAt: toLocalISO(new Date()) });
        if (!record.recognised) {
          toast.error(`${file.name} isn't a format this dashboard knows yet.`);
          continue;
        }
        added.push(record);
        const what = record.kind === 'holdings' ? `${record.result.holdings.length} positions` : `${record.result.transactions.length} rows`;
        toast.success(`${file.name} read as ${record.label}`, { description: what });
      } catch (e) {
        toast.error(`${file.name} could not be read`, { description: e instanceof Error ? e.message : String(e) });
      }
    }
    if (added.length) {
      const keys = new Set(added.map((f) => f.key));
      setFiles((prev) => [...prev.filter((f) => !keys.has(f.key)), ...added]);
    }
    setBusy(false);
  }, []);

  const removeFile = useCallback((key: string) => setFiles((prev) => prev.filter((f) => f.key !== key)), []);
  const clearAll = useCallback(() => setFiles([]), []);
  const setRate = useCallback((currency: string, value: number | null) => {
    setSettings((s) => {
      const rates = { ...s.rates };
      if (value && value > 0) rates[currency] = value;
      else delete rates[currency];
      return { ...s, rates };
    });
  }, []);

  return { files, settings, filter, setFilter, analysis, fx, live, currencies, platforms, busy, importFiles, removeFile, clearAll, setRate };
}

export type Portfolio = ReturnType<typeof usePortfolio>;
