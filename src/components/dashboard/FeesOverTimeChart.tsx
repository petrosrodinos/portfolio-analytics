import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { Analysis } from '@/core/analytics';
import { FEE_LABELS, type FeeKind } from '@/core/model';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { monthLabel } from '@/lib/format';
import { AXIS, MoneyTooltip, moneyTick } from './chartParts';

const ORDER: FeeKind[] = ['trading', 'deposit', 'withdrawal', 'negative_balance', 'custody', 'other'];
// One distinct colour per fee kind, in ORDER: trading, deposit, withdrawal, negative balance, custody, other.
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-5)', 'var(--muted-foreground)', 'var(--chart-3)'];

export function FeesOverTimeChart({ analysis: a }: { analysis: Analysis }) {
  const kinds = ORDER.filter((k) => a.series.some((m) => m.fees[k]));
  const config: ChartConfig = Object.fromEntries(kinds.map((k) => [k, { label: FEE_LABELS[k], color: COLORS[ORDER.indexOf(k)] }]));
  const data = a.series.map((m) => ({ month: monthLabel(m.month), ...Object.fromEntries(kinds.map((k) => [k, m.fees[k] ?? 0])) }));

  if (!kinds.length) return <p className="text-muted-foreground">No fees in this period.</p>;
  return (
    <ChartContainer config={config} className="aspect-auto h-[300px] w-full">
      <BarChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" {...AXIS} minTickGap={24} />
        <YAxis {...AXIS} width={64} tickFormatter={moneyTick(a.base)} />
        <ChartTooltip content={<MoneyTooltip config={config} base={a.base} />} />
        <ChartLegend content={<ChartLegendContent />} />
        {kinds.map((k, i) => (
          <Bar key={k} dataKey={k} stackId="fees" fill={`var(--color-${k})`} radius={i === kinds.length - 1 ? [2, 2, 0, 0] : 0} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
