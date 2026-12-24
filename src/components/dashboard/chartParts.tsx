// Shared chart pieces so every chart follows DESIGN.md → Charts.

import type { ChartConfig } from '@/components/ui/chart';
import { ChartTooltipContent } from '@/components/ui/chart';
import { money, moneyRound } from '@/lib/format';

export const AXIS = { tickLine: false, axisLine: false, tickMargin: 8, fontSize: 12 } as const;

export const moneyTick = (base: string) => (v: number) => moneyRound(v, base);

/** Tooltip that shows each series with its colour and the exact amount in cents. */
export function MoneyTooltip({ config, base, ...props }: React.ComponentProps<typeof ChartTooltipContent> & { config: ChartConfig; base: string }) {
  return (
    <ChartTooltipContent
      {...props}
      formatter={(value, name, item) => (
        <div className="flex w-full items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-muted-foreground">
            <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: (item?.color as string) || (item?.payload?.fill as string) }} />
            {config[String(name)]?.label ?? name}
          </span>
          <span className="num font-medium text-foreground">{money(Number(value), base)}</span>
        </div>
      )}
    />
  );
}
