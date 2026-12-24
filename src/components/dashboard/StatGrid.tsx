import { cn } from '@/lib/utils';

export interface Stat {
  label: string;
  value: string;
  note?: string;
  tone?: 'gain' | 'loss';
}

/** A row of labelled figures, on the page background (the hero has its own). */
export function StatGrid({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4', className)}>
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col gap-1 bg-background p-4">
          <dt className="text-sm text-muted-foreground">{s.label}</dt>
          <dd className={cn('num font-heading text-[26px] font-extrabold leading-tight sm:text-[30px]', s.tone === 'gain' && 'text-gain', s.tone === 'loss' && 'text-loss')}>
            {s.value}
          </dd>
          {s.note && <dd className="text-[13px] text-muted-foreground">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
