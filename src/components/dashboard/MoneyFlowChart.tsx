import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts';
import type { Analysis } from '@/core/analytics';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { monthLabel } from '@/lib/format';
import { AXIS, MoneyTooltip, moneyTick } from './chartParts';

const config = {
  deposits: { label: 'Deposits', color: 'var(--chart-1)' },
  withdrawals: { label: 'Withdrawals', color: 'var(--chart-3)' },
  net: { label: 'Money in minus money out (running)', color: 'var(--chart-2)' },
} satisfies ChartConfig;

export function MoneyFlowChart({ analysis: a }: { analysis: Analysis }) {
  const data = a.series.map((m) => ({ month: monthLabel(m.month), deposits: m.deposits, withdrawals: -m.withdrawals, net: m.net }));
  return (
    <ChartContainer config={config} className="aspect-auto h-[340px] w-full sm:h-[400px]">
      <ComposedChart data={data} margin={{ left: 8, right: 8, top: 8 }} stackOffset="sign">
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" {...AXIS} minTickGap={24} />
        <YAxis {...AXIS} width={72} tickFormatter={moneyTick(a.base)} />
        <ReferenceLine y={0} stroke="var(--border)" />
        <ChartTooltip content={<MoneyTooltip config={config} base={a.base} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="deposits" stackId="flow" fill="var(--color-deposits)" radius={2} />
        <Bar dataKey="withdrawals" stackId="flow" fill="var(--color-withdrawals)" radius={2} />
        <Line dataKey="net" type="monotone" stroke="var(--color-net)" strokeWidth={2} dot={false} />
      </ComposedChart>
    </ChartContainer>
  );
}
