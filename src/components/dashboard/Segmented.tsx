import { cn } from '@/lib/utils';

/** A row of mutually exclusive options (chart ranges, sort orders). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  fill,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** stretch to the full width, options sharing it equally (e.g. in a form grid) */
  fill?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={cn('inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1', fill && 'flex w-full')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 min-w-11 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
            fill && 'flex-1',
            o.value === value && 'bg-background text-foreground shadow-sm',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Independent on/off chips, e.g. which chart series to show. */
export function ToggleChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; color: string }[];
  value: T[];
  onChange: (v: T[]) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn(
              'inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
              on ? 'border-foreground/30 text-foreground' : 'text-muted-foreground opacity-70 hover:opacity-100',
            )}
          >
            <span className="size-2.5 rounded-full" style={{ background: on ? o.color : 'transparent', boxShadow: `inset 0 0 0 1.5px ${o.color}` }} />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
