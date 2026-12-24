import { cn } from '@/lib/utils';
import { ArrowLeftRightIcon, BriefcaseIcon, LayoutDashboardIcon, ListIcon, ReceiptIcon, Settings2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Analysis } from '@/core/analytics';
import { Container, Section } from '@/components/layout/Container';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { money } from '@/lib/format';
import { HeroSummary } from './HeroSummary';
import { BalanceChart } from './BalanceChart';
import { ProfitAfterFees } from './ProfitAfterFees';
import { MoneyFlowChart } from './MoneyFlowChart';
import { ResultBreakdown } from './ResultBreakdown';
import { FeeBreakdown } from './FeeBreakdown';
import { FeeAverages } from './FeeAverages';
import { FeesOverTimeChart } from './FeesOverTimeChart';
import { TradeSummary } from './TradeSummary';
import { ClosedTradesTable } from './ClosedTradesTable';
import { SecurityResults } from './SecurityResults';
import { HoldingsTable } from './HoldingsTable';
import { DividendsChart } from './DividendsChart';
import { TransactionsTable } from './TransactionsTable';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboardIcon },
  { id: 'fees', label: 'Fees', icon: ReceiptIcon },
  { id: 'trades', label: 'Trades', icon: ArrowLeftRightIcon },
  { id: 'holdings', label: 'Holdings', icon: BriefcaseIcon },
  { id: 'transactions', label: 'Transactions', icon: ListIcon },
  { id: 'files', label: 'Files & settings', icon: Settings2Icon },
] as const;
type TabId = (typeof TABS)[number]['id'];

const fromHash = (): TabId => {
  const h = window.location.hash.slice(1);
  return (TABS.find((t) => t.id === h)?.id ?? 'overview') as TabId;
};

/** The active tab lives in the URL (#fees), so refresh and back/forward keep it. */
function useTabFromHash() {
  const [tab, setTab] = useState<TabId>(fromHash);
  useEffect(() => {
    const on = () => setTab(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const select = (id: string) => {
    setTab(id as TabId);
    history.replaceState(null, '', id === 'overview' ? window.location.pathname : `#${id}`);
  };
  return [tab, select] as const;
}

/** Layout follows DESIGN.md → Layout. */
export function Dashboard({ analysis: a, settings }: { analysis: Analysis; settings: React.ReactNode }) {
  const [tab, setTab] = useTabFromHash();
  // On a phone the bar scrolls sideways: keep the selected tab in view.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>('[role=tablist] [data-state=active]');
    const bar = el?.closest<HTMLElement>('.overflow-x-auto');
    if (!el || !bar) return;
    const margin = 24;
    const left = el.offsetLeft - bar.offsetLeft;
    if (left - margin < bar.scrollLeft) bar.scrollTo({ left: left - margin, behavior: 'smooth' });
    else if (left + el.offsetWidth + margin > bar.scrollLeft + bar.clientWidth)
      bar.scrollTo({ left: left + el.offsetWidth + margin - bar.clientWidth, behavior: 'smooth' });
  }, [tab]);
  const inYear = a.filter.year ? ` in ${a.filter.year}` : '';

  return (
    <>
      <HeroSummary analysis={a} />

      <Tabs value={tab} onValueChange={setTab} className="gap-0">
        <div className="sticky top-(--header-h,4rem) z-30 border-b border-border bg-muted shadow-[0_6px_16px_-12px_rgb(0_0_0/0.5)]">
          <Container className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <TabsList className="h-auto gap-2 rounded-none bg-transparent p-0 py-3 group-data-horizontal/tabs:h-auto" aria-label="Dashboard sections">
              {TABS.map((t) => (
                <TabsTrigger
                  key={t.id}
                  value={t.id}
                  className={cn(
                    'h-11 flex-none gap-2 rounded-full border border-border bg-background px-4 text-[15px] font-semibold text-foreground shadow-none',
                    'hover:border-foreground/40 hover:bg-background dark:text-foreground',
                    'data-active:border-primary data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm',
                    'dark:data-active:border-primary dark:data-active:bg-primary dark:data-active:text-primary-foreground',
                    'focus-visible:ring-offset-2 focus-visible:ring-offset-muted',
                  )}
                >
                  <t.icon aria-hidden="true" />
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Container>
        </div>

        <TabsContent value="overview">
          <Section
            title="Portfolio balance"
            description="Cash plus your investments at what you paid for them, at the end of each day. Your exports have no past share prices, so today's market value is marked separately."
            className="border-t-0"
          >
            <BalanceChart analysis={a} />
          </Section>
          <Section
            title="Profit before and after fees"
            description="What your investments made before any fee, everything you paid in fees, and what's left for you."
          >
            <ProfitAfterFees analysis={a} />
          </Section>
          <Section>
            <div className="grid gap-12 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl sm:text-[34px]">Where your result came from</h2>
                <p className="mt-2 text-[15px] text-muted-foreground">All time, in euros. Price changes include the dollar moving against the euro.</p>
                <ResultBreakdown analysis={a} />
              </div>
              <div>
                <h2 className="text-3xl sm:text-[34px]">Money in and out</h2>
                <p className="mt-2 text-[15px] text-muted-foreground">Each month's deposits and withdrawals, with the running total you've put in.</p>
                <div className="mt-6">
                  <MoneyFlowChart analysis={a} />
                </div>
              </div>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="fees">
          <Section className="border-t-0">
            <div className="grid gap-12 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl sm:text-[34px]">
                  Fees{inYear}: <span className="text-loss">{money(a.flows.feeTotal, a.base)}</span>
                </h2>
                <p className="mt-2 text-[15px] text-muted-foreground">Everything the platform charged you, by kind.</p>
                <FeeBreakdown analysis={a} />
              </div>
              <div>
                <h2 className="text-3xl sm:text-[34px]">Average fees</h2>
                <p className="mt-2 text-[15px] text-muted-foreground">What each kind of fee costs you on average, and as a share of the money it was charged on.</p>
                <FeeAverages analysis={a} />
              </div>
            </div>
          </Section>
          <Section title="Fees per month">
            <FeesOverTimeChart analysis={a} />
          </Section>
        </TabsContent>

        <TabsContent value="trades">
          <Section
            title={`Profit and loss per trade${inYear}`}
            description="For every sale: what it brought in minus what the shares cost you. Commissions are already taken off: the sale's own and the share of the purchase commission. Other fees are in Profit before and after fees on the Overview tab."
            className="border-t-0"
          >
            <TradeSummary analysis={a} />
          </Section>
          <Section title="Sales">
            <ClosedTradesTable analysis={a} />
          </Section>
          <Section
            title="Result per security"
            description="All time. Total result = sold + value now − bought + dividends after tax − fees, each converted to euros at the rate of its date."
          >
            <SecurityResults analysis={a} />
          </Section>
        </TabsContent>

        <TabsContent value="holdings">
          <Section className="border-t-0">
            <div className="grid gap-12 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl sm:text-[34px]">What you hold now</h2>
                <HoldingsTable analysis={a} />
              </div>
              <div>
                <h2 className="text-3xl sm:text-[34px]">Dividends per year</h2>
                <p className="mt-2 text-[15px] text-muted-foreground">Tax withheld at source is stacked on top.</p>
                <DividendsChart analysis={a} />
              </div>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="transactions">
          <Section title="Transactions" className="border-t-0">
            <TransactionsTable analysis={a} />
          </Section>
        </TabsContent>

        <TabsContent value="files">{settings}</TabsContent>
      </Tabs>
    </>
  );
}
