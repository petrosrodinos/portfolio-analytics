import { useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, XAxis, YAxis } from 'recharts';
import type { Analysis, BalancePoint } from '@/core/analytics';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { dateShort, money, signed, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { AXIS, MoneyTooltip, moneyTick } from './chartParts';
import { Segmented, ToggleChips } from './Segmented';

type Range = '1m' | '3m' | '6m' | 'ytd' | '1y' | '3y' | 'all';
const RANGES: { value: Range; label: string }[] = [
  { value: '1m', label: '1M' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: 'ytd', label: 'YTD' },
  { value: '1y', label: '1Y' },
  { value: '3y', label: '3Y' },
  { value: 'all', label: 'All' },
];

type Series = 'total' | 'invested' | 'cash' | 'net';
const config = {
  total: { label: 'Balance', color: 'var(--chart-1)' },
  invested: { label: 'Invested, at cost', color: 'var(--chart-2)' },
  cash: { label: 'Cash', color: 'var(--chart-3)' },
  net: { label: 'Money put in (net)', color: 'var(--chart-5)' },
} satisfies ChartConfig;
const SERIES = (Object.keys(config) as Series[]).map((k) => ({ value: k, label: config[k].label, color: config[k].color }));

const DAY = 86_400_000;
const ts = (d: string) => Date.parse(`${d}T00:00:00`);

/** First day shown for a range, counted back from the last day in the data. */
function rangeStart(range: Range, last: string): string | null {
  if (range === 'all') return null;
  const d = new Date(ts(last));
  if (range === 'ytd') return `${last.slice(0, 4)}-01-01`;
  const months = { '1m': 1, '3m': 3, '6m': 6, '1y': 12, '3y': 36 }[range];
  d.setMonth(d.getMonth() - months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Points inside the range, starting with the balance carried into its first day. */
function slice(points: BalancePoint[], start: string | null): BalancePoint[] {
  if (!start) return points;
  const i = points.findIndex((p) => p.date >= start);
  if (i < 0) return points.length ? [{ ...points[points.length - 1], date: start }] : [];
  const inside = points.slice(i);
  if (i > 0 && inside[0].date > start) inside.unshift({ ...points[i - 1], date: start });
  return inside;
}

export function BalanceChart({ analysis: a }: { analysis: Analysis }) {
  const [range, setRange] = useState<Range>('all');
  const [shown, setShown] = useState<Series[]>(['total', 'net']);
  const last = a.balance[a.balance.length - 1]?.date ?? null;

  const points = useMemo(() => (last ? slice(a.balance, rangeStart(range, last)) : []), [a.balance, range, last]);
  const data = useMemo(() => points.map((p) => ({ ...p, t: ts(p.date) })), [points]);

  if (!last || !data.length) return <p className="text-muted-foreground">No transactions yet.</p>;
  const first = points[0];
  const end = points[points.length - 1];
  const spanDays = (ts(end.date) - ts(first.date)) / DAY;
  const tick = (t: number) => {
    const d = new Date(t);
    return spanDays > 400
      ? d.toLocaleDateString('en-IE', { month: 'short', year: '2-digit' })
      : d.toLocaleDateString('en-IE', { day: 'numeric', month: 'short' });
  };
  const change = end.total - first.total;
  const netChange = end.net - first.net;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Time range" options={RANGES} value={range} onChange={setRange} />
        <ToggleChips label="Lines shown" options={SERIES} value={shown} onChange={setShown} />
      </div>

      <p className="mt-4 text-[15px]">
        From <span className="num font-semibold">{money(first.total, a.base)}</span> on {dateShort(first.date)} to{' '}
        <span className="num font-semibold">{money(end.total, a.base)}</span> on {dateShort(end.date)}:{' '}
        <span className={cn('num font-semibold', toneClass(change))}>{signed(change, a.base)}</span>
.
        {Math.abs(netChange) > 0.5 && (
          <span className="text-muted-foreground">
            {' '}
            Over the same time you {netChange > 0 ? 'put in' : 'took out'} <span className="num">{money(Math.abs(netChange), a.base)}</span> net.
          </span>
        )}
        {a.hasHoldings && (
          <span className="text-muted-foreground">
            {' '}
            At today's prices it's worth <span className="num font-semibold text-foreground">{money(a.currentValue, a.base)}</span>.
          </span>
        )}
      </p>

      <ChartContainer config={config} className="mt-4 aspect-auto h-[340px] w-full sm:h-[420px]">
        <ComposedChart data={data} margin={{ left: 8, right: 16, top: 12 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} {...AXIS} tickFormatter={tick} minTickGap={32} />
          <YAxis {...AXIS} width={72} tickFormatter={moneyTick(a.base)} />
          <ReferenceLine y={0} stroke="var(--border)" />
          <ChartTooltip
            content={
              <MoneyTooltip config={config} base={a.base} labelFormatter={(_, p) => dateShort((p?.[0]?.payload as BalancePoint | undefined)?.date)} />
            }
          />
          {shown.includes('total') && (
            <Area dataKey="total" type="stepAfter" stroke="var(--color-total)" strokeWidth={2.5} fill="var(--color-total)" fillOpacity={0.12} isAnimationActive={false} />
          )}
          {shown.includes('invested') && <Line dataKey="invested" type="stepAfter" stroke="var(--color-invested)" strokeWidth={1.75} dot={false} isAnimationActive={false} />}
          {shown.includes('cash') && <Line dataKey="cash" type="stepAfter" stroke="var(--color-cash)" strokeWidth={1.75} dot={false} isAnimationActive={false} />}
          {shown.includes('net') && (
            <Line dataKey="net" type="stepAfter" stroke="var(--color-net)" strokeWidth={1.75} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
          )}
          {a.hasHoldings && (
            <ReferenceDot
              x={ts(end.date)}
              y={a.currentValue}
              r={5}
              fill="var(--gain)"
              stroke="var(--background)"
              strokeWidth={2}
              label={{ value: 'Today, at market prices', position: 'insideTopRight', fill: 'var(--foreground)', fontSize: 12, offset: 12 }}
            />
          )}
        </ComposedChart>
      </ChartContainer>
    </>
  );
}
