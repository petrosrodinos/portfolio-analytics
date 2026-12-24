import type { Analysis } from '@/core/analytics';
import { FEE_LABELS, type FeeKind } from '@/core/model';
import { money, share } from '@/lib/format';
import { BarList } from './BarList';
import { FeeCharges } from './FeeCharges';

export function FeeBreakdown({ analysis: a }: { analysis: Analysis }) {
  const fees = (Object.entries(a.flows.fees) as [FeeKind, number][]).filter(([, v]) => Math.abs(v) > 0.004).sort((x, y) => y[1] - x[1]);
  if (!fees.length) return <p className="mt-6 text-muted-foreground">No fees in this period.</p>;
  const max = Math.max(...fees.map(([, v]) => v));
  // "Other" and custody fees have no clearer name, so they can be opened to show each charge.
  const chargesOf = (k: FeeKind) => {
    const charges = a.transactions.filter((t) => t.type === 'fee' && t.feeKind === k).reverse();
    return {
      show: `Show ${charges.length === 1 ? 'the charge' : `${charges.length} charges`}`,
      content: <FeeCharges charges={charges} base={a.base} />,
    };
  };
  return (
    <BarList
      items={fees.map(([k, v]) => ({
        label: FEE_LABELS[k],
        value: money(v, a.base),
        fraction: v / max,
        tone: 'loss',
        note: `${share(v / a.flows.feeTotal)} of fees`,
        details: k === 'other' || k === 'custody' ? chargesOf(k) : undefined,
      }))}
    />
  );
}
