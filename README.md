# Portfolio analytics

See how much you've put into your broker accounts, what it's worth now, your real gain or loss in euros and what you've paid in fees. Upload the exports from each platform and everything is worked out in the browser.

Files never leave your device: they're read in the browser and kept in its local storage until you remove them. Its fonts are bundled. The only request to another site fetches today's exchange rates from [Frankfurter](https://frankfurter.dev) (free, no key, European Central Bank data); it sends just currency codes such as `USD`, never your files or amounts.

Built with Vite, React 19, TypeScript, Tailwind CSS v4, shadcn/ui and Recharts. The design rules are in [DESIGN.md](DESIGN.md).

## Run it

On Windows, double-click **start.bat**. The first time, it installs the dependencies; then it starts the app and opens it in your browser. Close its window to stop it.

Or from a terminal:

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (synthetic data only)
npm run build      # type-check and build to dist/
```

## Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel, or run `npx vercel` here.
2. Vercel detects Vite. The settings are:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`

The app is fully static, so you don't need any environment variables, server or `vercel.json`.

## Which files to upload

| Platform | Export | Where |
| --- | --- | --- |
| Freedom24 | Cash flow | Profile → Cash flow → turn on **Show cash movements from trades** → Export as XLS. An export holds at most 1,000 rows, so export older date ranges as extra files. Overlapping rows are de-duplicated. |
| Freedom24 | Open positions | Profile → Portfolio → Open positions → Export as XLS. Upload a fresh one whenever you want today's value. |
| Wealthyhood | Coming soon | |

## How the numbers are worked out

- **Currency.** Every amount is converted to euros at the rate on its own date. The rates come from your own data: currency conversions and the rates in commission notes. Today's holdings and cash use today's rate: one you set under *Files and settings*, otherwise the live ECB rate (cached for 6 hours), otherwise the latest rate in your files if you're offline.
- **Total gain or loss** = value today (holdings + cash) + withdrawals − deposits.
- **Per security** = sold + value now − bought + dividends − tax − fees.
- **Profit per sale** = what the sale brought in minus the average cost of the shares sold. Both sides include their commissions, linked to the trade by its number. Sales whose purchase isn't in your files have no known cost and are left out of the averages.
- **Profit before and after fees** (Overview) = sales and what you still hold, before commissions, plus dividends after tax, then minus every fee (trading, deposit, withdrawal, negative balance interest and other). What's left over is currency moves on cash and sales with an unknown cost, so the last line equals the total gain or loss.
- **Where the result came from** splits the total into price changes, dividends after tax and fees. What's left over is labelled *Currency moves on cash, and other*.
- The period filter changes the money-flow figures. The overall result is always all-time.

## Project structure

```
src/
  core/                 platform-agnostic logic, no React
    model.ts            shared types: Transaction, Holding, FxRate, ParseResult
    util.ts             number/date parsing, header detection
    fx.ts               exchange-rate book (history from files + today's rate)
    fileReader.ts       xlsx/csv → rows (SheetJS, loaded on demand)
    store.ts            save raw rows locally, re-parse, merge and de-duplicate
    analytics.ts        everything the dashboard shows
  parsers/
    index.ts            parser registry
    platforms.ts        platform names and status
    types.ts            Parser interface
    _template.ts        starting point for a new platform
    freedom24/          cashFlow.ts, positions.ts (+ tests)
  hooks/                usePortfolio (app state), useLiveRates, useTheme
  components/
    layout/             header, theme toggle, page sections
    upload/             first-run upload screen
    dashboard/          hero, charts and tables
    settings/           imported files and exchange rates
    ui/                 shadcn/ui components
  lib/                  formatting, live exchange rates (liveRates.ts), helpers
```

## Adding a platform (for example Wealthyhood)

1. Copy `src/parsers/_template.ts` to `src/parsers/wealthyhood/transactions.ts`.
2. Set the header aliases in `COLUMNS` and map each row type in `classify()`. Amounts are signed from your side: money in is positive, money out negative.
3. If the export lists holdings, add a second parser with `kind: 'holdings'` (see `freedom24/positions.ts`).
4. Register the parsers in `src/parsers/index.ts` and set `ready: true` in `src/parsers/platforms.ts`.
5. Add a test with a few **synthetic** rows next to the parser.

Merging, currency conversion, the platform filter and every chart then work without further changes.

## Privacy

`.gitignore` excludes `*.xlsx`, `*.xls` and `*.csv` so real exports are never committed. Tests use made-up data only.
