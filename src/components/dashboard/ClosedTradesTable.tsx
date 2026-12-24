import { useMemo, useState } from 'react';
import type { Analysis } from '@/core/analytics';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dateShort, money, num, pct, signed, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Segmented } from './Segmented';

type Show = 'all' | 'wins' | 'losses';
type Sort = 'newest' | 'best' | 'worst';

export function ClosedTradesTable({ analysis: a }: { analysis: Analysis }) {
  const [show, setShow] = useState<Show>('all');
  const [sort, setSort] = useState<Sort>('newest');

  const rows = useMemo(() => {
    const list = a.trades.filter((t) => (show === 'wins' ? t.costKnown && t.pnl > 0 : show === 'losses' ? t.costKnown && t.pnl < 0 : true));
    const by = { newest: (x: typeof list[0], y: typeof list[0]) => y.date.localeCompare(x.date), best: (x: typeof list[0], y: typeof list[0]) => y.pnl - x.pnl, worst: (x: typeof list[0], y: typeof list[0]) => x.pnl - y.pnl }[sort];
    return [...list].sort(by);
  }, [a.trades, show, sort]);

  if (!a.trades.length) return <p className="text-muted-foreground">No sales in this period.</p>;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Which sales"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'All' },
            { value: 'wins', label: 'Profits' },
            { value: 'losses', label: 'Losses' },
          ]}
        />
        <Segmented
          label="Sort sales"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'newest', label: 'Newest' },
            { value: 'best', label: 'Biggest profit' },
            { value: 'worst', label: 'Biggest loss' },
          ]}
        />
        <span className="text-[15px] text-muted-foreground">{num(rows.length)} sales</span>
      </div>

      <Table className="num mt-4 text-[14px]">
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Security</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead className="text-right">Received</TableHead>
            <TableHead className="text-right">Cost</TableHead>
            <TableHead className="text-right">Profit or loss</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((t, i) => (
            <TableRow key={`${t.ref ?? t.date}-${t.symbol}-${i}`}>
              <TableCell className="whitespace-nowrap">{dateShort(t.date)}</TableCell>
              <TableCell className="font-semibold">{t.symbol}</TableCell>
              <TableCell className="text-right">{num(t.qty, 4)}</TableCell>
              <TableCell className="text-right">{money(t.proceeds, a.base)}</TableCell>
              <TableCell className="text-right">{t.costKnown ? money(t.cost, a.base) : <Badge variant="destructive">unknown</Badge>}</TableCell>
              <TableCell className={cn('text-right whitespace-nowrap font-semibold', t.costKnown && toneClass(t.pnl))}>
                {t.costKnown ? (
                  <>
                    {signed(t.pnl, a.base)}
                    <span className="block text-[13px] font-normal text-muted-foreground">
                      {pct(t.pct)}
                      {t.fees > 0.004 && <> · after {money(t.fees, a.base)} fees</>}
                    </span>
                  </>
                ) : (
                  '–'
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
