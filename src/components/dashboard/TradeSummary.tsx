import type { Analysis } from '@/core/analytics';
import { dateShort, money, num, signed } from '@/lib/format';
import { StatGrid, type Stat } from './StatGrid';

const tone = (v: number | null) => (v == null ? undefined : v > 0.004 ? 'gain' : v < -0.004 ? 'loss' : undefined);

export function TradeSummary({ analysis: a }: { analysis: Analysis }) {
  const s = a.tradeStats;
  const B = a.base;
  if (!a.trades.length) return <p className="text-muted-foreground">No sales in this period.</p>;

  const stats: Stat[] = [
    {
      label: 'Average profit or loss per trade',
      value: s.average == null ? '–' : signed(s.average, B),
      note: `over ${num(s.count)} sales`,
      tone: tone(s.average),
    },
    {
      label: 'Winning trades',
      value: s.winRate == null ? '–' : `${Math.round(s.winRate * 100)}%`,
      note: `${num(s.wins)} won, ${num(s.losses)} lost`,
    },
    { label: 'Average win', value: s.averageWin == null ? '–' : signed(s.averageWin, B), tone: tone(s.averageWin) },
    { label: 'Average loss', value: s.averageLoss == null ? '–' : signed(s.averageLoss, B), tone: tone(s.averageLoss) },
    { label: 'Realised profit or loss', value: signed(s.total, B), note: 'sum of all sales', tone: tone(s.total) },
    {
      label: 'Best trade',
      value: s.best ? signed(s.best.pnl, B) : '–',
      note: s.best ? `${s.best.symbol}, ${dateShort(s.best.date)}` : undefined,
      tone: tone(s.best?.pnl ?? null),
    },
    {
      label: 'Worst trade',
      value: s.worst ? signed(s.worst.pnl, B) : '–',
      note: s.worst ? `${s.worst.symbol}, ${dateShort(s.worst.date)}` : undefined,
      tone: tone(s.worst?.pnl ?? null),
    },
    {
      label: 'Average trading commission',
      value: a.flows.trades ? money((a.flows.fees.trading ?? 0) / a.flows.trades, B) : '–',
      note: 'per buy or sell, already included above',
    },
  ];

  return (
    <>
      <StatGrid stats={stats} />
      {s.unknownCost > 0 && (
        <p className="mt-3 text-[13px] text-muted-foreground">
          {num(s.unknownCost)} {s.unknownCost === 1 ? 'sale is' : 'sales are'} left out because the purchase isn't in your files, so the cost is
          unknown.
        </p>
      )}
      <p className="mt-3 text-[13px] text-muted-foreground">
        Shares still held count only when you sell them; their unrealised result is in Result per security below.
      </p>
    </>
  );
}
