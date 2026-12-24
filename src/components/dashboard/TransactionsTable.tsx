import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, XIcon } from 'lucide-react';
import type { Analysis, BaseTx } from '@/core/analytics';
import { FEE_LABELS, TX_LABELS, type FeeKind, type TxType } from '@/core/model';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dateShort, money, num, signed, toneClass } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Segmented } from './Segmented';

const PAGE = 50;
const ALL = 'all';
const TYPES: TxType[] = ['deposit', 'withdrawal', 'buy', 'sell', 'dividend', 'tax', 'fee', 'fx', 'transfer', 'redemption', 'hold', 'other'];
const FEE_KINDS = Object.keys(FEE_LABELS) as FeeKind[];

type Direction = 'all' | 'in' | 'out';
type Sort = 'newest' | 'oldest' | 'largest';

interface Filters {
  query: string;
  /** a TxType, "fee:<kind>", or "all" (everything except blocks) */
  type: string;
  symbol: string;
  currency: string;
  direction: Direction;
  from: string;
  to: string;
}
const EMPTY: Filters = { query: '', type: ALL, symbol: ALL, currency: ALL, direction: 'all', from: '', to: '' };

function matches(t: BaseTx, f: Filters, q: string): boolean {
  if (f.type === ALL) {
    if (t.type === 'hold') return false;
  } else if (f.type.startsWith('fee:')) {
    if (t.type !== 'fee' || t.feeKind !== f.type.slice(4)) return false;
  } else if (t.type !== f.type) return false;
  if (f.symbol !== ALL && t.symbol !== f.symbol) return false;
  if (f.currency !== ALL && t.currency !== f.currency) return false;
  if (f.direction === 'in' && t.amount <= 0) return false;
  if (f.direction === 'out' && t.amount >= 0) return false;
  const d = t.date.slice(0, 10);
  if (f.from && d < f.from) return false;
  if (f.to && d > f.to) return false;
  return !q || `${t.description} ${t.symbol ?? ''} ${t.id}`.toLowerCase().includes(q);
}

export function TransactionsTable({ analysis: a }: { analysis: Analysis }) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<Sort>('newest');
  const [page, setPage] = useState(0);
  const set = (patch: Partial<Filters>) => {
    setF((x) => ({ ...x, ...patch }));
    setPage(0);
  };

  const symbols = useMemo(() => [...new Set(a.transactions.flatMap((t) => (t.symbol ? [t.symbol] : [])))].sort(), [a.transactions]);
  const currencies = useMemo(() => [...new Set(a.transactions.map((t) => t.currency))].sort(), [a.transactions]);
  const feeKinds = useMemo(() => FEE_KINDS.filter((k) => a.transactions.some((t) => t.feeKind === k)), [a.transactions]);

  const list = useMemo(() => {
    const q = f.query.trim().toLowerCase();
    const out = a.transactions.filter((t) => matches(t, f, q));
    if (sort === 'newest') out.reverse();
    if (sort === 'largest') out.sort((x, y) => Math.abs(y.base) - Math.abs(x.base));
    return out;
  }, [a.transactions, f, sort]);

  const totals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    for (const t of list) {
      if (t.base > 0) inflow += t.base;
      else outflow -= t.base;
    }
    return { inflow, outflow };
  }, [list]);

  const active = (Object.keys(EMPTY) as (keyof Filters)[]).filter((k) => f[k] !== EMPTY[k]).length;
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const current = Math.min(page, pages - 1);
  const rows = list.slice(current * PAGE, current * PAGE + PAGE);
  const firstDay = a.transactions[0]?.date.slice(0, 10);
  const lastDay = a.transactions[a.transactions.length - 1]?.date.slice(0, 10);

  return (
    <>
      <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Search" htmlFor="tx-search" className="sm:col-span-2">
          <div className="relative">
            <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="tx-search"
              value={f.query}
              onChange={(e) => set({ query: e.target.value })}
              placeholder="Security, description or number"
              className="h-11 pl-9 text-base"
            />
          </div>
        </Field>

        <Field label="Type">
          <Select value={f.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger aria-label="Type" className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All types</SelectItem>
              <SelectSeparator />
              {TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t === 'fee' ? 'All fees' : TX_LABELS[t]}
                </SelectItem>
              ))}
              {feeKinds.length > 0 && (
                <>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Fees by kind</SelectLabel>
                    {feeKinds.map((k) => (
                      <SelectItem key={k} value={`fee:${k}`}>
                        {FEE_LABELS[k]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </>
              )}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Security">
          <Select value={f.symbol} onValueChange={(v) => set({ symbol: v })}>
            <SelectTrigger aria-label="Security" className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All securities</SelectItem>
              {symbols.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="From" htmlFor="tx-from">
          <Input id="tx-from" type="date" className="h-11 text-base" min={firstDay} max={f.to || lastDay} value={f.from} onChange={(e) => set({ from: e.target.value })} />
        </Field>
        <Field label="To" htmlFor="tx-to">
          <Input id="tx-to" type="date" className="h-11 text-base" min={f.from || firstDay} max={lastDay} value={f.to} onChange={(e) => set({ to: e.target.value })} />
        </Field>

        <Field label="Currency">
          <Select value={f.currency} onValueChange={(v) => set({ currency: v })}>
            <SelectTrigger aria-label="Currency" className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All currencies</SelectItem>
              {currencies.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Money">
          <Segmented
            label="Money in or out"
            value={f.direction}
            onChange={(v) => set({ direction: v })}
            options={[
              { value: 'all', label: 'All' },
              { value: 'in', label: 'In' },
              { value: 'out', label: 'Out' },
            ]}
          />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px]" role="status">
          <span className="font-semibold">{num(list.length)} transactions</span>
          {list.length > 0 && (
            <span className="num text-muted-foreground">
              {' '}
              · in {money(totals.inflow, a.base)} · out {money(totals.outflow, a.base)} · net{' '}
              <span className={toneClass(totals.inflow - totals.outflow)}>{signed(totals.inflow - totals.outflow, a.base)}</span>
            </span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {active > 0 && (
            <Button variant="ghost" className="h-11" onClick={() => set(EMPTY)}>
              <XIcon /> Clear {active === 1 ? 'filter' : `${active} filters`}
            </Button>
          )}
          <Segmented
            label="Sort transactions"
            value={sort}
            onChange={(v) => {
              setSort(v);
              setPage(0);
            }}
            options={[
              { value: 'newest', label: 'Newest' },
              { value: 'oldest', label: 'Oldest' },
              { value: 'largest', label: 'Largest' },
            ]}
          />
        </div>
      </div>

      <Table className="num mt-4 text-[14px]">
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Details</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-right">In {a.base}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((t) => (
            <TableRow key={`${t.platform}:${t.id}`}>
              <TableCell className="whitespace-nowrap">{dateShort(t.date)}</TableCell>
              <TableCell className="whitespace-nowrap">{t.type === 'fee' && t.feeKind ? FEE_LABELS[t.feeKind] : TX_LABELS[t.type]}</TableCell>
              <TableCell className="max-w-[46ch] min-w-64 whitespace-normal text-muted-foreground">
                {t.symbol && (
                  <button
                    type="button"
                    className="mr-1.5 font-semibold text-foreground underline-offset-2 hover:underline"
                    title={`Show only ${t.symbol}`}
                    onClick={() => set({ symbol: t.symbol! })}
                  >
                    {t.symbol}
                  </button>
                )}
                {t.description}
              </TableCell>
              <TableCell className={cn('text-right whitespace-nowrap', toneClass(t.amount))}>{signed(t.amount, t.currency)}</TableCell>
              <TableCell className="text-right whitespace-nowrap">{signed(t.base, a.base)}</TableCell>
            </TableRow>
          ))}
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                No transactions match these filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="mt-4 flex items-center justify-end gap-3">
        <Button variant="outline" className="h-11" disabled={current <= 0} onClick={() => setPage(current - 1)}>
          <ChevronLeftIcon /> Previous
        </Button>
        <span className="text-[15px] text-muted-foreground">
          Page {current + 1} of {pages}
        </span>
        <Button variant="outline" className="h-11" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
          Next <ChevronRightIcon />
        </Button>
      </div>
    </>
  );
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label htmlFor={htmlFor} className="text-[13px] text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}
