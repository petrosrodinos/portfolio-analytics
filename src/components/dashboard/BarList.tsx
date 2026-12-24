import { cn } from '@/lib/utils';
import { Chevron, useDisclosure } from './FeeCharges';

export interface BarItem {
  label: string;
  value: string;
  /** 0..1 share of the longest bar */
  fraction: number;
  tone?: 'gain' | 'loss' | 'neutral';
  note?: string;
  /** optional breakdown behind a show/hide toggle */
  details?: { show: string; content: React.ReactNode };
}

const BAR = { gain: 'bg-gain', loss: 'bg-loss', neutral: 'bg-foreground' };
const TEXT = { gain: 'text-gain', loss: 'text-loss', neutral: '' };

/** Label and exact value on one line, a track below (DESIGN.md → Components → Bar list). */
export function BarList({ items, footer }: { items: BarItem[]; footer?: React.ReactNode }) {
  return (
    <div className="mt-6 flex flex-col gap-4">
      {items.map((it) => (
        <Item key={it.label} item={it} />
      ))}
      {footer}
    </div>
  );
}

function Item({ item: it }: { item: BarItem }) {
  const tone = it.tone ?? 'neutral';
  const d = useDisclosure();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[15px]">
        <span>{it.label}</span>
        <span className={cn('num font-semibold whitespace-nowrap', TEXT[tone])}>{it.value}</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-sm bg-muted">
        <div className={cn('h-full rounded-sm', BAR[tone])} style={{ width: `${Math.max(1, Math.min(1, it.fraction) * 100)}%` }} />
      </div>
      {(it.note || it.details) && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
          {it.note && <p className="text-[13px] text-muted-foreground">{it.note}</p>}
          {it.details && (
            <button
              {...d.button}
              className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {d.open ? 'Hide' : it.details.show}
              <Chevron open={d.open} />
            </button>
          )}
        </div>
      )}
      {it.details && d.open && (
        <div id={d.id} className="mt-1">
          {it.details.content}
        </div>
      )}
    </div>
  );
}
