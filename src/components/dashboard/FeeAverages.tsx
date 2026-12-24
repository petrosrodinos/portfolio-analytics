import type { Analysis } from '@/core/analytics';
import { FEE_LABELS } from '@/core/model';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { money, num } from '@/lib/format';

const pct2 = (v: number) => `${(v * 100).toFixed(v < 0.01 ? 2 : 1)}%`;

export function FeeAverages({ analysis: a }: { analysis: Analysis }) {
  const f = a.flows;
  const ops = f.depositCount + f.withdrawalCount + f.trades;
  if (!a.feeAverages.length) return <p className="mt-6 text-muted-foreground">No fees in this period.</p>;

  return (
    <>
      <div className="mt-6 rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Average fee per transaction</p>
        <p className="num font-heading text-[34px] font-extrabold leading-tight text-loss">
          {a.averageFeePerTransaction == null ? '–' : money(a.averageFeePerTransaction, a.base)}
        </p>
        <p className="text-[13px] text-muted-foreground">
          {money(f.feeTotal, a.base)} in fees over {num(ops)} transactions ({num(f.depositCount)} deposits, {num(f.withdrawalCount)} withdrawals,{' '}
          {num(f.trades)} trades).
        </p>
      </div>

      <Table className="num mt-4 text-[14px]">
        <TableHeader>
          <TableRow>
            <TableHead>Fee</TableHead>
            <TableHead className="text-right">Average</TableHead>
            <TableHead className="text-right">Share</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {a.feeAverages.map((r) => (
            <TableRow key={r.kind}>
              <TableCell>
                <span className="font-semibold">{FEE_LABELS[r.kind]}</span>
                <span className="block text-[13px] text-muted-foreground">{money(r.total, a.base)} total</span>
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <span className="font-semibold">{r.average == null ? '–' : money(r.average, a.base)}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {r.per}, ×{num(r.count)}
                </span>
              </TableCell>
              <TableCell className="max-w-36 text-right whitespace-normal">
                {r.shareOf ? (
                  <>
                    <span className="font-semibold">{pct2(r.shareOf.value)}</span>
                    <span className="block text-[13px] text-muted-foreground">{r.shareOf.label}</span>
                  </>
                ) : (
                  '–'
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
