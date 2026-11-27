# Peafox — AI Gateway (frontend demo)

Peafox is a frontend-only demo of an AI gateway management platform: model marketplace and deployments, provider health, routing and fallbacks, virtual API keys, teams and permissions, budgets, rate limits, guardrails, observability, billing and admin operations.

> **Frontend only, demo data only.** There is no backend, database, real authentication, payment processing, provider connection or AI model call. Every number is simulated, and changes live in React state that resets when you reload the page. Demo API keys and BYOK credentials can't authenticate anything.

## Run locally

```bash
npm install
npm run dev                  # http://localhost:3000
npm run build && npm start   # production build
npm run lint
npx tsc --noEmit             # type-check
```

Requires Node 18.18+ (tested on Node 22). To build or test while a `next dev` server is running, give the second process its own output folder, e.g. `NEXT_DIST_DIR=.next-test npm run build`. Otherwise the two processes overwrite each other's `.next` cache.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide React · Recharts · next-themes · sonner

## Routes

| Area | Routes |
| --- | --- |
| Public & entry | `/` (homepage), `/sign-in`, `/sign-up`, `/setup-organization`, `/onboarding` |
| Overview | `/dashboard` |
| AI Gateway | `/marketplace`, `/marketplace/[id]`, `/models`, `/providers`, `/routing` |
| Access management | `/api-keys`, `/teams`, `/organizations`, `/organizations/[id]`, `/members` |
| Budgets & controls | `/budgets`, `/rate-limits`, `/guardrails` |
| Observability | `/usage`, `/logs`, `/latency`, `/costs` |
| Billing | `/wallet`, `/transactions`, `/invoices` |
| Administration | `/admin/pricing`, `/admin/reports`, `/admin/refunds`, `/admin/reconciliation`, `/admin/audit-logs` |
| Settings | `/settings`, `/settings/byok` |

`/admin/providers` and `/admin/organizations` redirect to `/providers` and `/organizations`.

## Demo data model

All usage metrics are derived from one dataset, so pages agree with each other:

- `src/lib/gateway-data.ts` holds `usageFacts`: one deterministic row per day × API key × model for the last 30 days. It also holds teams, members, roles, virtual keys, deployments, routing configs, budgets, rate limits, guardrails, BYOK credentials, the request-log sample and the wallet ledger. Daily usage settlements in the ledger equal each day's derived cost, so the wallet balance reconciles.
- `src/lib/analytics.ts` holds the date ranges (Today so far, Last 7 days, Last 30 days, Month to date) and the aggregation helpers (`filterFacts`, `totals`, `groupBy`, `dailySeries`, `periodSpend`, `currentLoad`, `downloadCsv`). Pages compute their numbers with these helpers instead of hard-coding totals.
- `src/lib/mock-data.ts` holds the catalogue: models, providers, organizations, invoices and admin history.
- `src/providers/app-state.tsx` holds the editable demo state shared across pages. It also includes an `audit()` helper, so actions anywhere appear in Audit Logs.

## Design system

- **Tokens:** colours are CSS variables in `src/app/globals.css` for light and dark mode. Tailwind exposes them as utilities such as `bg-navy`, `text-gold`, `bg-surface`, `text-icon-navy` and `bg-icon-gold-bg`.
- **Brand:** working palette of Navy `#172B4D` (primary) and Gold `#D6A94D` (AI and premium accents). In dark mode, navy is lifted to a lighter blue so it stays readable.
- **Icons:** `IconTile` and `ToneIcon` in `components/shared/icon-tile.tsx` apply the icon colour system: navy for navigation and controls, gold for AI features, green/blue/orange/red for status, and grey when inactive.
- **Themes:** Light, Dark and System, using `next-themes`. The choice is saved, and there's no flash on load.
- **Sidebar:** collapsible, with the setting saved in the browser and applied before first paint. Ctrl+B toggles it. Mobile uses a drawer.

## Structure

```
src/
  app/            routes (App Router); (auth) and (app) route groups
  components/
    ui/           shadcn/ui primitives
    shared/       reusable building blocks (cards, tables, badges, icon tiles, pagination…)
    charts/       Recharts wrappers themed via CSS variables
    shell/        sidebar, header, breadcrumbs, org switcher, user menu, nav config
    marketing/    homepage sections
    gateway/ access/ controls/ observability/ billing/ admin/ settings/ …  feature components
  lib/            gateway-data (derived demo data), analytics helpers, catalogue mock data, formatters
  providers/      theme + demo app state
```
