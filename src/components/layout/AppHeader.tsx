import { useEffect, useRef } from 'react';
import { Loader2Icon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { platformName } from '@/parsers/platforms';
import type { Portfolio } from '@/hooks/usePortfolio';
import { ThemeToggle } from './ThemeToggle';
import { Container } from './Container';

import { ACCEPT } from '@/lib/files';

const ALL = 'all';

export function AppHeader({ portfolio }: { portfolio: Portfolio }) {
  const { analysis, filter, setFilter, platforms, importFiles, busy, files } = portfolio;
  const input = useRef<HTMLInputElement>(null);
  const header = useRef<HTMLElement>(null);

  // Publish the header's height so sticky bars below it (the dashboard tabs) sit
  // right under it, even when it wraps to two rows on a phone.
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header ref={header} className="sticky top-0 z-40 bg-ink text-ink-foreground">
      <Container className="flex min-h-16 flex-wrap items-center justify-between gap-3 py-2">
        <p className="font-heading text-2xl font-extrabold leading-none">Portfolio analytics</p>
        <div className="flex flex-wrap items-center gap-2">
          {analysis && platforms.length > 1 && (
            <Select value={filter.platform || ALL} onValueChange={(v) => setFilter({ ...filter, platform: v === ALL ? '' : v })}>
              <SelectTrigger aria-label="Platform" className="h-11 min-w-36 border-white/15 bg-white/5 text-ink-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All platforms</SelectItem>
                {platforms.map((p) => (
                  <SelectItem key={p} value={p}>
                    {platformName(p)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {analysis && (
            <Select value={filter.year || ALL} onValueChange={(v) => setFilter({ ...filter, year: v === ALL ? '' : v })}>
              <SelectTrigger aria-label="Period" className="h-11 min-w-32 border-white/15 bg-white/5 text-ink-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All time</SelectItem>
                {[...analysis.years].reverse().map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {files.length > 0 && (
            <>
              <input
                ref={input}
                type="file"
                accept={ACCEPT}
                multiple
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  if (e.target.files) importFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <Button className="h-11 px-4 text-[15px]" onClick={() => input.current?.click()} disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
                Add files
              </Button>
            </>
          )}
          <ThemeToggle />
        </div>
      </Container>
    </header>
  );
}
