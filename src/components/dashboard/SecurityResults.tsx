import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, XAxis, YAxis } from 'recharts';
import type { Analysis } from '@/core/analytics';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { money, signed, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { AXIS, MoneyTooltip, moneyTick } from './chartParts';

const config = { total: { label: 'Total result' } } satisfies ChartConfig;

export function SecurityResults({ analysis: a }: { analysis: Analysis }) {
  const list = a.securities;
  const unknown = list.filter((s) => s.noBuy).map((s) => s.symbol);
  if (!list.length) return <p className="text-muted-foreground">No trades found.</p>;

  return (
    <>
      <p className="-mt-3 text-[15px] text-muted-foreground">
        {list.length} securities, {list.filter((s) => s.open).length} still held.
        {unknown.length > 0 && ` No purchase was found for ${unknown.join(', ')}, so the cost counts as zero.`}
      </p>

      <ChartContainer config={config} className="mt-6 aspect-auto w-full" style={{ height: Math.max(180, list.length * 28 + 40) }}>
        <BarChart data={list} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" {...AXIS} tickFormatter={moneyTick(a.base)} />
          <YAxis type="category" dataKey="symbol" {...AXIS} width={96} interval={0} />
          <ReferenceLine x={0} stroke="var(--border)" />
          <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={<MoneyTooltip config={config} base={a.base} />} />
          <Bar dataKey="total" radius={2} barSize={16}>
            {list.map((s) => (
              <Cell key={s.symbol} fill={s.total >= 0 ? 'var(--gain)' : 'var(--loss)'} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>

      <div className="mt-8">
        <Table className="num text-[14px]">
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 bg-background">Security</TableHead>
              <TableHead className="text-right">Bought</TableHead>
              <TableHead className="text-right">Sold</TableHead>
              <TableHead className="text-right">Value now</TableHead>
              <TableHead className="text-right">Dividends net</TableHead>
              <TableHead className="text-right">Fees</TableHead>
              <TableHead className="text-right">Total result</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((s) => (
              <TableRow key={s.symbol}>
                <TableCell className="sticky left-0 bg-background font-semibold">
                  <span className="flex items-center gap-2">
                    {s.symbol}
                    {s.open && <Badge variant="secondary">held</Badge>}
                    {s.noBuy && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="destructive" tabIndex={0}>cost unknown</Badge>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-64">No purchase of this security is in your files, so its result counts everything received as profit.</TooltipContent>
                      </Tooltip>
                    )}
                  </span>
                </TableCell>
                <TableCell className="text-right">{money(s.bought, a.base)}</TableCell>
                <TableCell className="text-right">{money(s.sold, a.base)}</TableCell>
                <TableCell className="text-right">{s.open ? money(s.value, a.base) : '–'}</TableCell>
                <TableCell className="text-right">{money(s.income, a.base)}</TableCell>
                <TableCell className="text-right">{money(s.fees, a.base)}</TableCell>
                <TableCell className={cn('text-right font-semibold', toneClass(s.total))}>{signed(s.total, a.base)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
