import { TriangleAlertIcon } from 'lucide-react';
import type { Analysis } from '@/core/analytics';
import { Container } from '@/components/layout/Container';
import { dateShort, money, moneyRound, pct, signed } from '@/lib/format';
import { platformName } from '@/parsers/platforms';
import { cn } from '@/lib/utils';

export function HeroSummary({ analysis: a }: { analysis: Analysis }) {
  const B = a.base;
  const f = a.flows;
  const inYear = a.filter.year ? ` in ${a.filter.year}` : '';
  const scope = `${a.filter.platform ? platformName(a.filter.platform) : 'All platforms'} · ${a.filter.year || 'all time'} · ${dateShort(a.first)} to ${dateShort(a.last)}`;

  const title = a.hasHoldings
    ? a.totalResult >= 0
      ? `You're up ${moneyRound(a.totalResult, B)} overall`
      : `You're down ${moneyRound(-a.totalResult, B)} overall`
    : a.netContributed >= 0
      ? `You've put in ${moneyRound(a.netContributed, B)} net`
      : `You've taken out ${moneyRound(-a.netContributed, B)} more than you put in`;

  const summary = a.hasHoldings
    ? `You put in ${moneyRound(a.allTime.deposits, B)} and took out ${moneyRound(a.allTime.withdrawals, B)}. What's left is worth ${moneyRound(a.currentValue, B)} today, after paying ${moneyRound(a.allTime.feeTotal, B)} in fees.`
    : 'Upload an open positions export too, to see what your investments are worth today and your total gain or loss.';

  const kpis = [
    { label: `Deposited${inYear}`, value: money(f.deposits, B), note: `${f.depositCount} deposits` },
    { label: `Withdrawn${inYear}`, value: money(f.withdrawals, B), note: `${f.withdrawalCount} withdrawals` },
    {
      label: 'Worth today',
      value: a.hasHoldings ? money(a.currentValue, B) : '–',
      note: a.hasHoldings ? `${money(a.holdingsValue, B)} invested, ${money(a.cashValue, B)} cash` : 'Needs a positions file',
    },
    {
      label: 'Total gain or loss',
      value: a.hasHoldings ? signed(a.totalResult, B) : '–',
      note: a.hasHoldings ? `${pct(a.returnPct)} of all deposits` : '',
    },
    { label: `Fees paid${inYear}`, value: money(f.feeTotal, B), note: f.deposits ? `${pct(f.feeTotal / f.deposits).replace('+', '')} of deposits` : '' },
    { label: `Dividends after tax${inYear}`, value: money(f.dividends - f.taxes, B), note: `${money(f.taxes, B)} tax withheld` },
  ];

  return (
    <div className="bg-primary text-primary-foreground">
      <Container className="py-10 sm:py-14">
        <p className="text-[15px] font-semibold opacity-85">{scope}</p>
        <h1 className="mt-3 max-w-[16ch] text-[44px] leading-none sm:text-7xl lg:text-[88px]">{title}</h1>
        <p className="mt-5 max-w-[62ch] text-lg opacity-95">{summary}</p>

        {a.missingRates.length > 0 && (
          <p className="mt-5 flex max-w-[70ch] items-start gap-2 rounded-md bg-ink/85 px-4 py-3 text-[15px] text-ink-foreground">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
            No exchange rate for {a.missingRates.join(', ')}. Set one under Files and settings so those amounts count.
          </p>
        )}

        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/35 bg-white/35 md:grid-cols-3 xl:grid-cols-6">
          {kpis.map((k) => (
            <div key={k.label} className="flex flex-col gap-1 bg-primary p-4">
              <dt className="text-sm opacity-90">{k.label}</dt>
              <dd className={cn('num font-heading text-[28px] font-extrabold leading-tight sm:text-[34px]')}>{k.value}</dd>
              {k.note && <dd className="text-[13px] opacity-85">{k.note}</dd>}
            </div>
          ))}
        </dl>
      </Container>
    </div>
  );
}
