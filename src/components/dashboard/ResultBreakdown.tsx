import type { Analysis } from '@/core/analytics';
import { signed, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { BarList } from './BarList';

export function ResultBreakdown({ analysis: a }: { analysis: Analysis }) {
  if (!a.hasHoldings) {
    return <p className="mt-6 text-muted-foreground">Upload an open positions export to see this.</p>;
  }
  const max = Math.max(1, ...a.breakdown.map((b) => Math.abs(b.value)));
  return (
    <BarList
      items={a.breakdown.map((b) => ({
        label: b.label,
        value: signed(b.value, a.base),
        fraction: Math.abs(b.value) / max,
        tone: b.value >= 0 ? 'gain' : 'loss',
      }))}
      footer={
        <div className="flex items-baseline justify-between border-t-2 border-foreground pt-3 font-heading text-2xl font-extrabold">
          <span>Total</span>
          <span className={cn('num', toneClass(a.totalResult))}>{signed(a.totalResult, a.base)}</span>
        </div>
      }
    />
  );
}
