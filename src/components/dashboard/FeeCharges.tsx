import { useId, useState } from 'react';
import { ChevronDownIcon } from 'lucide-react';
import type { BaseTx } from '@/core/analytics';
import { dateShort, money } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Show/hide control for a breakdown (DESIGN.md → Components → Disclosure). */
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  const id = useId();
  const button = {
    type: 'button' as const,
    'aria-expanded': open,
    'aria-controls': id,
    onClick: () => setOpen((o) => !o),
  };
  return { open, id, button };
}

export function Chevron({ open, className }: { open: boolean; className?: string }) {
  return <ChevronDownIcon aria-hidden="true" className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180', className)} />;
}

/** Individual fee charges: date, what the platform called it, amount in its own currency and in euros. */
export function FeeCharges({ charges, base, id, className }: { charges: BaseTx[]; base: string; id?: string; className?: string }) {
  return (
    <ul id={id} className={cn('num divide-y rounded-md border bg-muted/40 text-[14px]', className)}>
      {charges.map((t) => (
        <li key={`${t.platform}:${t.id}`} className="flex items-start justify-between gap-4 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-pretty">{t.description.trim() || 'Fee'}</p>
            <p className="text-[13px] text-muted-foreground">
              {dateShort(t.date)}
              {t.symbol && ` · ${t.symbol}`}
            </p>
          </div>
          <div className="text-right whitespace-nowrap">
            <p className="font-semibold text-loss">{money(-t.base, base)}</p>
            {t.currency !== base && <p className="text-[13px] text-muted-foreground">{money(-t.amount, t.currency)}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
