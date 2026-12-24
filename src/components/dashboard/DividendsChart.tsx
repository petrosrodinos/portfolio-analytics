import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { Analysis } from '@/core/analytics';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { AXIS, MoneyTooltip, moneyTick } from './chartParts';

const config = {
  net: { label: 'Dividends after tax', color: 'var(--gain)' },
  tax: { label: 'Tax withheld', color: 'var(--chart-3)' },
} satisfies ChartConfig;

export function DividendsChart({ analysis: a }: { analysis: Analysis }) {
  if (!a.dividendsByYear.length) return <p className="mt-6 text-muted-foreground">No dividends yet.</p>;
  const data = a.dividendsByYear.map((d) => ({ year: d.year, net: d.gross - d.tax, tax: d.tax }));
  return (
    <ChartContainer config={config} className="mt-6 aspect-auto h-[280px] w-full">
      <BarChart data={data} margin={{ left: 8, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="year" {...AXIS} />
        <YAxis {...AXIS} width={56} tickFormatter={moneyTick(a.base)} />
        <ChartTooltip content={<MoneyTooltip config={config} base={a.base} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="net" stackId="d" fill="var(--color-net)" />
        <Bar dataKey="tax" stackId="d" fill="var(--color-tax)" radius={[2, 2, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
