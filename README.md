# Peafox — AI Marketplace (frontend)

Peafox is a frontend-only demo of an AI marketplace dashboard and admin console. It covers model discovery, providers, API keys, usage, the wallet and admin operations.

> **Frontend only.** There is no backend, database, real authentication, payment processing or AI provider calls. All data comes from `src/lib/mock-data.ts` and local React state, and it resets when you reload the page.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production build
npm run lint
npx tsc --noEmit   # type-check
```

Requires Node 18.18+ (tested on Node 22).

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide React · Recharts · next-themes · sonner

## Routes

| Area | Routes |
| --- | --- |
| Entry | `/` (hero), `/sign-in`, `/sign-up`, `/setup-organization`, `/onboarding` |
| Workspace | `/dashboard`, `/marketplace`, `/marketplace/[id]`, `/usage`, `/logs`, `/api-keys` |
| Billing | `/wallet`, `/invoices`, `/settings` |
| Admin | `/admin/pricing`, `/admin/reports`, `/admin/refunds`, `/admin/reconciliation`, `/admin/providers`, `/admin/organizations` |

## Design system

- **Tokens:** all colours are defined in `src/app/globals.css` as CSS variables for light and dark mode. Tailwind exposes them as utilities such as `bg-navy`, `text-gold`, `bg-surface`, `bg-elevated`, `text-muted-foreground`, `bg-success-soft`.
- **Brand:** Navy `#172B4D` is the primary colour and Gold `#D6A94D` is the secondary accent. In dark mode, navy is lifted to a lighter blue so that it stays readable on black.
- **Themes:** Light, Dark and System, using `next-themes`. You can switch the theme from the header, the user menu, Settings → Preferences and onboarding.
- **Motion:** motion is kept subtle. All animation is disabled under `prefers-reduced-motion`.

## Structure

```
src/
  app/            routes (App Router); (auth) and (app) route groups
  components/
    ui/           shadcn/ui primitives
    shared/       reusable building blocks (cards, tables, badges, pagination…)
    charts/       Recharts wrappers themed via CSS variables
    shell/        sidebar, header, breadcrumbs, org switcher, user menu
    marketing/    landing page sections
    onboarding/ marketplace/ billing/ keys/ settings/ admin/  feature components
  lib/            mock data, formatters, utils
  providers/      theme + demo app state (wallet, API keys, organizations)
```
