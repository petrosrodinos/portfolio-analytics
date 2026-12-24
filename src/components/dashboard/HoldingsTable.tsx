import { TriangleAlertIcon } from 'lucide-react';
import type { Analysis } from '@/core/analytics';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dateShort, money, num } from '@/lib/format';
import { describeSource } from '@/lib/liveRates';
import { platformName } from '@/parsers/platforms';
import { cn } from '@/lib/utils';

export function HoldingsTable({ analysis: a }: { analysis: Analysis }) {
  const B = a.base;
  const snaps = a.snapshotDates.map((s) => `${platformName(s.platform)}, ${dateShort(s.asOf)}`).join('; ');
  const rates = a.ratesUsed
    .map(({ currency, today }) => (today ? `1 ${currency} = ${today.rate.toFixed(4)} ${B} (${describeSource(today)})` : `no ${currency} rate yet`))
    .join('; ');
  const negative = a.cash.filter((c) => c.amount < -0.004);
  const showPlatform = !a.filter.platform && new Set(a.holdings.map((h) => h.platform)).size > 1;

  return (
    <>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {a.hasHoldings ? `From your positions export (${snaps}).` : 'No positions file uploaded yet.'}
        {rates && ` Converted at ${rates}. You can change it under Files and settings.`}
      </p>

      {negative.length > 0 && (
        <Alert className="mt-4 border-l-4 border-l-loss">
          <TriangleAlertIcon />
          <AlertTitle>Negative cash: {negative.map((c) => money(c.amount, c.currency)).join(', ')}</AlertTitle>
          <AlertDescription>You're borrowing this from the platform and paying interest on it every day. Deposit or sell enough to bring it back to zero.</AlertDescription>
        </Alert>
      )}

      <Table className="num mt-4 text-[14px]">
        <TableHeader>
          <TableRow>
            <TableHead>Holding</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead className="text-right">Value</TableHead>
            <TableHead className="text-right">In {B}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {a.holdings.map((h) => (
            <TableRow key={`${h.platform}:${h.symbol}`}>
              <TableCell className="font-semibold">
                {h.symbol}
                {showPlatform && <span className="ml-2 text-[13px] font-normal text-muted-foreground">{platformName(h.platform)}</span>}
              </TableCell>
              <TableCell className="text-right">{num(h.qty, 4)}</TableCell>
              <TableCell className="text-right">{money(h.value, h.currency)}</TableCell>
              <TableCell className="text-right">{money(h.base, B)}</TableCell>
            </TableRow>
          ))}
          {a.cash.map((c) => (
            <TableRow key={`cash:${c.currency}`}>
              <TableCell className="font-semibold">Cash {c.currency}</TableCell>
              <TableCell />
              <TableCell className={cn('text-right', c.amount < 0 && 'text-loss')}>{money(c.amount, c.currency)}</TableCell>
              <TableCell className={cn('text-right', c.amount < 0 && 'text-loss')}>{money(c.base, B)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3} className="font-semibold">Total</TableCell>
            <TableCell className="text-right font-semibold">{money(a.currentValue, B)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </>
  );
}
