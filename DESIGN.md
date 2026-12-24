# Design

Portfolio analytics shows a private investor the honest result of their investing
across every broker they use: what they put in, what it's worth, what they gained,
and what it cost them. This document is the source of truth for how it looks and
behaves. Code follows it; when they disagree, fix one of them.

## Project goals

1. **Answer three questions in the first screen.** How much money went in and out?
   What is it worth now and did I gain? What did the platform charge me?
2. **Make costs impossible to miss.** Fees, interest and taxes are the numbers brokers
   bury. Here they get the brand colour and their own section.
3. **One picture across platforms.** Freedom24 today, Wealthyhood and others later.
   Every view works the same whatever the source; a platform filter appears once
   there are two.
4. **Private by default.** Files are parsed in the browser and kept on the device.
   No server, no accounts, no analytics, and fonts are self-hosted. The one
   outside request is today's exchange rate (Frankfurter, ECB data): it sends only
   currency codes, never files or amounts, and the app still works without it.
5. **Every number explains itself.** Each figure says what it includes, which period
   and which exchange rate. Caveats (missing history, unknown cost basis) are shown
   next to the number they affect, not hidden in a footnote.

## Principles

- **Finding first.** The page title is the result ("You're up €4,609 overall"), not
  a label ("Dashboard"). Sections are titled with what they show.
- **Annual-report clarity.** Big condensed numerals, flat colour fields, thin rules.
  No gradients, glassmorphism, drop shadows or decorative icons.
- **Signed and coloured consistently.** Money in is positive, money out negative,
  everywhere. Gains are green, losses and costs are vermilion, neutral flows are ink.
- **Tables are for checking, charts for seeing.** Every chart has a table or list
  nearby that holds the exact values.
- **Calm by default, loud for problems.** Warnings (negative cash, missing rates,
  1,000-row exports) use the alert component with the accent border.

## Colour

Tokens live in `src/index.css` as shadcn CSS variables. Use the Tailwind classes
(`bg-primary`, `text-gain`, …), never raw hex values in components.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | white `#ffffff` | warm black `#120d0b` | page |
| `foreground` | ink `#0d0d0d` | `#f4eeea` | text, neutral data |
| `primary` | vermilion `#ff4a1c` | `#ff5a2e` | brand, hero band, primary actions, costs |
| `muted-foreground` | `#6b6560` | `#a49a94` | secondary text, axis labels |
| `border` | `#e7e2de` | `#2e2521` | rules, table lines |
| `card` | white | `#1a1310` | surfaces |
| `gain` | `#13824a` | `#3ccf83` | positive results |
| `loss` | `#e03a12` | `#ff6a42` | negative results, fees, negative cash |
| `chart-1…5` | vermilion, ink, warm grey, light vermilion, deep brown | night versions | chart series in that order |

Rules:
- One accent. Vermilion is the only saturated colour besides gain green.
- The hero is a full-bleed `primary` band with white text in both themes.
- Never put vermilion text on the vermilion band; use white.
- Contrast: body text ≥ 4.5:1, large numerals ≥ 3:1, in both themes.

## Typography

| Role | Font | Size / weight |
| --- | --- | --- |
| Display (hero finding) | Sofia Sans Condensed | 44–88px, 800, line-height 1.0 |
| Section titles | Sofia Sans Condensed | 28–34px, 800 |
| KPI numbers | Sofia Sans Condensed | 28–36px, 800, tabular |
| Body and UI | Instrument Sans | 15–16px, 400/500/600 |
| Labels, notes | Instrument Sans | 13–14px, muted |

- All money uses `tabular-nums` and the `en-IE` locale (`€1,234.56`), with a true
  minus sign (−).
- Sentence case everywhere. No all-caps labels, no letter-spaced eyebrows.
- Nothing smaller than 13px.

## Layout

- Max content width 1240px, gutters 16–32px.
- Sticky top bar (ink background): app name, period filter, platform filter,
  Add files, theme toggle.
- The hero band (finding, one-sentence summary, six KPIs) always sits on top, so the
  three key answers never hide behind a tab.
- Below it, a sticky tab bar under the top bar: a tinted (`muted`) band of rounded
  buttons with an icon and label, 44px tall. The active tab is filled vermilion with
  white text, so where you are is obvious at a glance in both themes. The active tab is kept
  in the URL hash (`#fees`) so refresh and links keep it. Tabs and their sections,
  divided by full-width rules:
  1. **Overview**: portfolio balance (range + series filters, default all time) ·
     profit before and after fees · where the result came from | money in and out
  2. **Fees**: fees by kind | average fees (per transaction and per kind) · fees per month
  3. **Trades**: profit and loss per trade (KPIs) · sales table · result per security
  4. **Holdings**: what you hold now | dividends per year
  5. **Transactions**: filters (search, type incl. fee kind, security, dates,
     currency, money in/out), totals of the filtered set, sort, paging
  6. **Files & settings**: imported files, exchange rates
- The header period filter changes every tab's flows; the balance chart has its own
  range buttons because it shows a trend, not totals.
- Mobile first: one column under 768px, KPIs in 2 columns, tables scroll
  horizontally with the first column pinned, no horizontal page scroll at 360px.

## Components

Built from shadcn/ui (`src/components/ui`, Nova preset, Radix) and themed by the tokens
above. Custom composites live in `src/components/<area>/`.

- **Card**: flat, 1px border, radius `lg` (8px), no shadow.
- **KPI tile**: label (14px), value (condensed numerals), note (13px). Tiles sit in a
  grid with 1px gaps that read as rules.
- **Bar list**: label and value on one line, a 10px track below, optional note.
  Used for result breakdown and fees, where exact values matter more than shape.
- **Badge**: `held`, `cost unknown`, `coming soon`. Secondary variant, small.
- **Disclosure**: a breakdown that is hidden until asked for (e.g. Other fees). A
  button with a chevron that turns when open, `aria-expanded`, ≥ 44px target; the
  detail sits right under it, indented, on a `muted` tint.
- **Segmented control**: mutually exclusive options (chart range, sort, money in/out).
- **Toggle chips**: independent on/off choices, e.g. which chart lines show, each
  with its series colour as the dot.
- **Alert**: problems only. Accent left border.
- **Buttons**: primary (vermilion) for Add files; outline for secondary actions;
  destructive actions need a second click to confirm.
- **Toasts** (sonner): import results, one per batch.
- Interactive targets ≥ 44px, visible focus ring, keyboard reachable.
- **One control height: 44px (`h-11`)** for inputs, dropdowns, buttons, segmented
  controls and chips, so controls in the same row always line up. It lives in the
  components (`ui/input`, `ui/select`, `ui/button`, `Segmented`), not on each screen.

## Charts

shadcn `ChartContainer` over Recharts.

- Series colours come from `chart-1…5` in order; gain/loss bars use `gain` / `loss`.
- No 3D, no pies, no gradients. Bars have a 2px radius.
- Gridlines: horizontal only, `border` colour. Axis text 12px muted.
- Money axes are rounded to whole euros; tooltips show cents.
- Monthly charts label every few months so labels never overlap.
- Horizontal bar charts for rankings (result per security), sorted best to worst.
- Balance over time uses stepped lines (the value only changes when money moves),
  a lightly tinted area for the total and a dashed line for money put in. Today's
  market value is a separate labelled dot, because past values are at cost.

## Data and copy rules

- Base currency is EUR. Flows convert at the rate of their own date; holdings and
  cash at today's rate: the user's own rate, else the live ECB rate, else the
  latest rate in their files. Always say which one is in use and its date.
- Show the period and source of every figure (`All platforms · all time · 6 Feb 2023
  to 24 Dec 2026`).
- Copy is plain and second person: "You put in €5,000 and took out €1,200."
- When data is incomplete, say what's missing and how to fix it ("Export the
  earlier dates as another file").

## Motion

Only short fades and chart entry animations (≤300ms). Everything is off under
`prefers-reduced-motion`.

## Adding a platform

A new platform needs no design work: it appears in the upload guide, the platform
filter and every chart automatically. Give it a name in `src/parsers/platforms.ts`.
