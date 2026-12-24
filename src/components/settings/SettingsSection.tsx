import { useEffect, useState } from 'react';
import { FileSpreadsheetIcon, RefreshCwIcon, Trash2Icon, TriangleAlertIcon } from 'lucide-react';
import { Section } from '@/components/layout/Container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ImportedFile } from '@/core/store';
import { toLocalISO } from '@/core/util';
import { dateShort, num } from '@/lib/format';
import type { Portfolio } from '@/hooks/usePortfolio';
import { BASE_CURRENCY } from '@/hooks/usePortfolio';
import { cn } from '@/lib/utils';

export function SettingsSection({ portfolio, className }: { portfolio: Portfolio; className?: string }) {
  return (
    <Section title="Files and settings" id="settings" className={cn('bg-muted/40', className)}>
      <div className="grid gap-12 lg:grid-cols-2">
        <FilesPanel files={portfolio.files} onRemove={portfolio.removeFile} onClear={portfolio.clearAll} />
        <RatesPanel portfolio={portfolio} />
      </div>
    </Section>
  );
}

function describe(f: ImportedFile) {
  if (f.kind === 'holdings') return `${num(f.result.holdings.length)} positions`;
  const d = f.result.transactions.map((t) => t.date).sort();
  return d.length ? `${num(d.length)} rows, ${dateShort(d[0])} to ${dateShort(d[d.length - 1])}` : 'no rows';
}

const firstDate = (f: ImportedFile) => f.result.transactions.reduce<string | null>((m, t) => (m == null || t.date < m ? t.date : m), null);

/** Drops the row-limit warning once another file from the same platform reaches further back. */
function visibleWarnings(f: ImportedFile, files: ImportedFile[]): string[] {
  const start = firstDate(f);
  const covered =
    start != null &&
    files.some((o) => o !== f && o.platform === f.platform && o.kind === 'transactions' && (firstDate(o) ?? start) < start);
  return covered ? f.result.warnings.filter((w) => !w.includes('1,000-row')) : f.result.warnings;
}

function FilesPanel({ files, onRemove, onClear }: { files: ImportedFile[]; onRemove: (k: string) => void; onClear: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <div>
      <h3 className="text-2xl">Imported files</h3>
      <ul className="mt-4 divide-y border-y">
        {files.map((f) => (
          <li key={f.key} className="flex items-start justify-between gap-3 py-3">
            <div className="flex min-w-0 gap-3">
              <FileSpreadsheetIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{f.name}</p>
                <p className="text-[13px] text-muted-foreground">
                  {f.label} · {describe(f)} · added {dateShort(f.importedAt)}
                </p>
                {visibleWarnings(f, files).map((w) => (
                  <p key={w} className="mt-1 flex items-start gap-1.5 text-[13px] text-loss">
                    <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
                    {w}
                  </p>
                ))}
              </div>
            </div>
            <Button variant="ghost" className="h-11 shrink-0" aria-label={`Remove ${f.name}`} onClick={() => onRemove(f.key)}>
              <Trash2Icon /> Remove
            </Button>
          </li>
        ))}
      </ul>
      <Button
        variant="destructive"
        className="mt-4 h-11"
        onClick={() => {
          if (armed) {
            onClear();
            setArmed(false);
          } else setArmed(true);
        }}
      >
        {armed ? 'Click again to remove all files' : 'Remove all files'}
      </Button>
    </div>
  );
}

function RatesPanel({ portfolio }: { portfolio: Portfolio }) {
  const { fx, live, currencies, settings, setRate } = portfolio;
  const others = currencies.filter((c) => c !== BASE_CURRENCY);
  const checked = live.fetchedAt ? new Date(live.fetchedAt).toLocaleString('en-IE', { dateStyle: 'medium', timeStyle: 'short' }) : null;

  return (
    <div>
      <h3 className="text-2xl">Exchange rates</h3>
      <p className="mt-2 text-[15px] text-muted-foreground">
        Past amounts convert at rates found in your own files, on their own dates. What you hold today converts at today's rate from the European
        Central Bank, fetched free from Frankfurter. Only currency codes are sent, never your files.
      </p>

      {others.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="outline" className="h-11" onClick={live.refresh} disabled={live.status === 'loading'}>
            <RefreshCwIcon className={live.status === 'loading' ? 'animate-spin' : ''} />
            {live.status === 'loading' ? 'Checking rates…' : 'Refresh rates'}
          </Button>
          <span className="text-[13px] text-muted-foreground" role="status">
            {live.status === 'error'
              ? "Couldn't reach the exchange rate service. Using the last rates fetched, or the latest in your files."
              : checked
                ? `Checked ${checked}.`
                : ''}
          </span>
        </div>
      )}

      {others.length === 0 && <p className="mt-4 text-muted-foreground">Everything is already in {BASE_CURRENCY}.</p>}
      <div className="mt-5 flex flex-col gap-5">
        {others.map((c) => {
          const ecb = live.rates[c];
          const data = fx.latest(c);
          const fallback = ecb
            ? `ECB rate of ${dateShort(ecb.date)}: ${ecb.rate.toFixed(5)}`
            : data
              ? `latest in your files: ${data.rate.toFixed(5)} on ${dateShort(toLocalISO(data.date))}`
              : null;
          const own = settings.rates[c] > 0;
          return (
            <div key={c} className="grid gap-1.5">
              <Label htmlFor={`rate-${c}`} className="text-[15px] font-semibold">
                1 {c} in {BASE_CURRENCY}
              </Label>
              <Input
                id={`rate-${c}`}
                type="number"
                inputMode="decimal"
                step="0.0001"
                min="0"
                className="h-11 max-w-56 text-base"
                placeholder={(ecb?.rate ?? data?.rate)?.toFixed(5) ?? 'Enter a rate'}
                defaultValue={settings.rates[c] ?? ''}
                onChange={(e) => setRate(c, e.target.value ? Number(e.target.value) : null)}
              />
              <p className="text-[13px] text-muted-foreground">
                {own
                  ? `Your rate is used for today's value. Clear it to use the ${fallback ?? 'rate from your files'}.`
                  : fallback
                    ? `Using the ${fallback}. Type a rate to use your own instead.`
                    : 'No rate found, so enter one.'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
