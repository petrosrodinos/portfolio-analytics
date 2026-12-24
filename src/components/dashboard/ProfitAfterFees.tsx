import { Fragment } from 'react';
import type { Analysis } from '@/core/analytics';
import { FEE_LABELS } from '@/core/model';
import { money, num, share, signed, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Chevron, FeeCharges, useDisclosure } from './FeeCharges';

/** Profit before every fee, the fees, and what's left: a short statement that adds up to the total result. */
export function ProfitAfterFees({ analysis: a }: { analysis: Analysis }) {
  const p = a.profitAfterFees;
  const fees = p.tradingFees + p.otherFees;
  const other = useDisclosure();

  return (
    <div className="mt-6">
      <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
        <Figure label="Profit before fees" value={signed(p.beforeFees, a.base)} tone={p.beforeFees} />
        <Figure
          label="Fees paid"
          value={signed(-fees, a.base)}
          tone={-fees}
          note={p.feeShare != null ? `${share(p.feeShare, 1)} of the profit before fees` : undefined}
        />
        <Figure label="Profit after fees" value={signed(p.afterFees, a.base)} tone={p.afterFees} strong />
      </dl>

      <table className="num mt-6 w-full text-[15px]">
        <caption className="sr-only">How the profit after fees adds up</caption>
        <tbody>
          <Row label="Sales" note="what you received minus what you paid, before commissions" value={p.realised} base={a.base} />
          <Row label="What you still hold" note="today's market value minus what you paid" value={p.unrealised} base={a.base} />
          <Row label="Dividends after tax" value={p.income} base={a.base} />
          <Row label="Profit before fees" value={p.beforeFees} base={a.base} total />
          <Row label="Trading commissions" note="on every buy and sell" value={-p.tradingFees} base={a.base} />
          <tr className={cn(!other.open && 'border-b')}>
            <th scope="row" className="py-1 pr-4 text-left font-[inherit]">
              <button
                {...other.button}
                className="group -mx-2 flex min-h-11 w-[calc(100%+1rem)] flex-col items-start rounded-md px-2 py-1.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  Other fees
                  <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold group-hover:border-foreground/40">
                    {other.open ? 'Hide breakdown' : 'Show breakdown'}
                    <Chevron open={other.open} />
                  </span>
                </span>
                <span className="block text-[13px] font-normal text-muted-foreground">deposits, withdrawals, negative balance interest and other charges</span>
              </button>
            </th>
            <td className={cn('py-2.5 text-right align-top whitespace-nowrap', toneClass(-p.otherFees))}>{money(-p.otherFees, a.base)}</td>
          </tr>
        </tbody>

        {other.open && (
          <tbody id={other.id} className="border-b">
            {p.otherByKind.map((k) => {
              const charges = k.kind === 'other' || k.kind === 'custody' ? p.otherCharges.filter((t) => t.feeKind === k.kind) : [];
              return (
                <Fragment key={k.kind}>
                  <tr className="align-top text-[14px]">
                    <th scope="row" className="border-l-2 border-border py-2 pr-4 pl-6 text-left font-normal">
                      {FEE_LABELS[k.kind]}
                      <span className="block text-[13px] text-muted-foreground">
                        {num(k.count)} {k.count === 1 ? 'charge' : 'charges'}
                      </span>
                    </th>
                    <td className="py-2 text-right whitespace-nowrap text-muted-foreground">{money(-k.total, a.base)}</td>
                  </tr>
                  {charges.length > 0 && (
                    <tr>
                      <td colSpan={2} className="border-l-2 border-border pb-2 pl-6">
                        <FeeCharges base={a.base} charges={charges} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        )}

        <tbody>
          <Row label="Profit after fees" value={p.afterFees} base={a.base} total />
          <Row label="Currency moves on cash, and items with unknown cost" value={p.other} base={a.base} />
          <Row label="Total gain or loss" note="same as at the top" value={p.total} base={a.base} total />
        </tbody>
      </table>
      <p className="mt-3 text-[13px] text-muted-foreground">
        All time, in euros. Sales whose purchase isn't in your files have no known cost, so they sit in the last line instead of in Sales.
      </p>
    </div>
  );
}

function Figure({ label, value, tone, note, strong }: { label: string; value: string; tone: number; note?: string; strong?: boolean }) {
  return (
    <div className={cn('bg-background p-4', strong && 'bg-muted/40')}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('num font-heading text-[34px] leading-tight font-extrabold', toneClass(tone))}>{value}</dd>
      {note && <dd className="text-[13px] text-muted-foreground">{note}</dd>}
    </div>
  );
}

function Row({ label, note, value, base, total }: { label: string; note?: string; value: number; base: string; total?: boolean }) {
  return (
    <tr className={cn('border-b', total && 'border-foreground/40 font-semibold')}>
      <th scope="row" className="py-2.5 pr-4 text-left font-[inherit]">
        {label}
        {note && <span className="block text-[13px] font-normal text-muted-foreground">{note}</span>}
      </th>
      <td className={cn('py-2.5 text-right align-top whitespace-nowrap', toneClass(value))}>{total ? signed(value, base) : value < 0 ? money(value, base) : signed(value, base)}</td>
    </tr>
  );
}
