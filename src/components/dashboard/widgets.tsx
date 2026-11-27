"use client"

import Link from "next/link"
import {
  Activity,
  ArrowRight,
  Boxes,
  CalendarDays,
  CircleCheck,
  CircleX,
  FlaskConical,
  KeyRound,
  ListTree,
  Plus,
  ReceiptText,
  Route,
  Shuffle,
  Sparkles,
  TriangleAlert,
  Users,
  Wallet,
  WalletCards,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { IconTile, ICON_STROKE, type IconTone } from "@/components/shared/icon-tile"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { Sparkline } from "@/components/charts/charts"
import { NOW, modelById, type Provider } from "@/lib/mock-data"
import { strategyMeta, type Deployment, type RequestLog, type RoutingConfig } from "@/lib/gateway-data"
import { compact, dateTimeFmt, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

/* ---------------- shared card frame ---------------- */

export function Panel({ title, description, action, children, className, icon, tone = "navy" }: { title: string; description?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; icon?: LucideIcon; tone?: IconTone }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border bg-card shadow-soft", className)}>
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {icon && <IconTile icon={icon} tone={tone} />}
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
            {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className="flex-1 p-5 pt-4 sm:p-6 sm:pt-4">{children}</div>
    </section>
  )
}

export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
      <Link href={href}>
        {children} <ArrowRight />
      </Link>
    </Button>
  )
}

/** Small "Sample" / "Simulated" chip so demo data is never mistaken for live telemetry. */
export function DemoChip({ children = "Simulated" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      <FlaskConical className="size-3" strokeWidth={ICON_STROKE} aria-hidden /> {children}
    </span>
  )
}

/* ---------------- welcome ---------------- */

const todayLabel = new Date(NOW).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })

export function WelcomeHero({ firstName, orgName, plan, requestsToday, healthy, total }: { firstName: string; orgName: string; plan: string; requestsToday: number; healthy: number; total: number }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border bg-card px-6 py-7 shadow-soft sm:px-8 sm:py-8">
      <div className="pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-grid [mask-image:radial-gradient(ellipse_at_top_right,black_10%,transparent_65%)]" aria-hidden />
      <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_22%,transparent),transparent_70%)]" aria-hidden />

      <div className="relative min-w-0 space-y-3">
        <p className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
          <CalendarDays className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
          {todayLabel}
        </p>
        <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[32px]">Good morning, {firstName}.</h2>
        <p className="max-w-2xl text-[15px] text-muted-foreground">
          Your gateway for <span className="font-medium text-foreground">{orgName}</span> has served{" "}
          <span className="font-medium text-foreground tabular">{compact(requestsToday)}</span> requests today so far, with{" "}
          <span className="font-medium text-foreground">
            {healthy} of {total}
          </span>{" "}
          providers operational.
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-icon-gold-bg px-2.5 py-0.5 text-xs font-medium text-icon-gold ring-1 ring-gold/25">
          <Sparkles className="size-3.5" strokeWidth={ICON_STROKE} aria-hidden /> {plan} plan
        </span>
      </div>
    </section>
  )
}

/* ---------------- quick actions ---------------- */

const quickActions: { label: string; hint: string; href: string; icon: LucideIcon; tone: IconTone }[] = [
  { label: "Create API key", hint: "Virtual key with budget", href: "/api-keys", icon: KeyRound, tone: "navy" },
  { label: "Explore models", hint: "Browse the marketplace", href: "/marketplace", icon: Sparkles, tone: "gold" },
  { label: "Configure routing", hint: "Fallbacks & strategies", href: "/routing", icon: Route, tone: "gold" },
  { label: "Create a team", hint: "Group keys & members", href: "/teams", icon: Users, tone: "navy" },
  { label: "Set a budget", hint: "Spend limits & alerts", href: "/budgets", icon: WalletCards, tone: "navy" },
  { label: "View request logs", hint: "Inspect recent traffic", href: "/logs", icon: ListTree, tone: "navy" },
]

export function QuickActions() {
  return (
    <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
      {quickActions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className="group flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3.5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <IconTile icon={a.icon} tone={a.tone} size="md" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{a.label}</span>
            <span className="block truncate text-xs text-muted-foreground">{a.hint}</span>
          </span>
        </Link>
      ))}
    </nav>
  )
}

/* ---------------- wallet (the one solid emphasis card) ---------------- */

export function WalletFeature({
  balance,
  runwayDays,
  unsettled,
  spendSeries,
  className,
}: {
  balance: number
  runwayDays: number
  /** today's usage not yet settled into the ledger */
  unsettled: number
  spendSeries: number[]
  className?: string
}) {
  const negative = balance < 0
  const low = balance < 500
  return (
    <section className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-3xl bg-[#172B4D] p-6 text-white shadow-lift dark:border dark:bg-surface dark:text-foreground", className)}>
      <div className="pointer-events-none absolute -right-20 -bottom-24 size-64 rounded-full bg-[#D6A94D]/20 blur-3xl" aria-hidden />
      <div className="relative flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-sm font-medium text-white/75 dark:text-muted-foreground">
          <span className="grid size-8 place-items-center rounded-lg bg-white/10 ring-1 ring-[#D6A94D]/30 dark:bg-icon-gold-bg">
            <Wallet className="size-4 text-[#D6A94D]" strokeWidth={ICON_STROKE} aria-hidden />
          </span>
          Wallet balance
        </span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80 dark:bg-elevated dark:text-muted-foreground">Current · USD</span>
      </div>

      <div className="relative mt-5">
        <div className={cn("text-[38px] leading-none font-semibold tracking-[-0.03em] tabular", negative && "text-[#ff8a8e] dark:text-danger")}>{usd(balance)}</div>
        <p className="mt-2 text-sm text-white/70 dark:text-muted-foreground">
          {negative ? "Balance is negative — requests may be paused." : <>≈ <span className="font-medium text-[#D6A94D]">{runwayDays} days</span> of runway at the 7-day burn rate</>}
        </p>
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-4">
        <div className="text-[13px]">
          <div className="text-white/60 dark:text-muted-foreground">Unsettled today</div>
          <div className="font-semibold tabular">−{usd(unsettled)}</div>
        </div>
        <Sparkline values={spendSeries} color="#D6A94D" width={120} height={36} />
      </div>

      {low && (
        <div role="status" className="relative mt-4 flex items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-[13px] text-white dark:bg-warning-soft dark:text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#D6A94D] dark:text-warning" strokeWidth={ICON_STROKE} aria-hidden />
          Balance is running low. Top up to avoid interrupted requests.
        </div>
      )}

      <div className="relative mt-auto flex gap-2 pt-5">
        <Button asChild className="h-10 flex-1 rounded-xl bg-[#D6A94D] text-[#1D1D1F] hover:bg-[#D6A94D]/90">
          <Link href="/wallet">
            <Plus strokeWidth={ICON_STROKE} /> Top up
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-10 rounded-xl text-white hover:bg-white/10 hover:text-white dark:text-foreground dark:hover:bg-elevated">
          <Link href="/transactions">
            <ReceiptText strokeWidth={ICON_STROKE} /> Ledger
          </Link>
        </Button>
      </div>
    </section>
  )
}

/* ---------------- headline metric (primary row) ---------------- */

export function HeadlineMetric({ label, value, icon, tone = "navy", delta, invert, caption, series, href, className }: { label: string; value: string; icon: LucideIcon; tone?: IconTone; delta?: number; invert?: boolean; caption: string; series?: number[]; href?: string; className?: string }) {
  const good = delta !== undefined && (invert ? delta <= 0 : delta >= 0)
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        <IconTile icon={icon} tone={tone} />
      </div>
      <div className="mt-4 text-[34px] leading-none font-semibold tracking-[-0.02em] tabular">{value}</div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        {delta !== undefined && (
          <span className={cn("rounded-md px-1.5 py-0.5 font-medium tabular", good ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {delta >= 0 ? "+" : "−"}
            {Math.abs(delta).toFixed(1)}%
          </span>
        )}
        <span>{caption}</span>
      </div>
      {series && series.length > 1 && (
        <div className="mt-auto pt-5">
          <Sparkline values={series} color="var(--icon-navy)" width={240} height={40} />
        </div>
      )}
    </>
  )
  const cls = cn("group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card p-5 shadow-soft sm:p-6", href && "transition-all hover:-translate-y-0.5 hover:shadow-lift", className)
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/* ---------------- compact secondary stat ---------------- */

export function CompactStat({ label, value, icon, tone = "navy", foot, href }: { label: string; value: string; icon: LucideIcon; tone?: IconTone; foot?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <IconTile icon={icon} tone={tone} size="sm" />
      <div className="min-w-0">
        <div className="truncate text-xs text-muted-foreground">{label}</div>
        <div className="text-lg leading-tight font-semibold tracking-tight tabular">{value}</div>
        {foot && <div className="truncate text-[11px] text-muted-foreground">{foot}</div>}
      </div>
    </>
  )
  const cls = "flex min-w-0 items-center gap-3 rounded-2xl border bg-card px-4 py-3.5"
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:bg-surface/60")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/* ---------------- horizontal share bars ---------------- */

export function ShareBars({ rows, format = (v) => usd(v), color = "bg-icon-navy", emptyLabel = "No data in this range" }: { rows: { id: string; label: React.ReactNode; value: number; sub?: React.ReactNode; href?: string }[]; format?: (v: number) => string; color?: string; emptyLabel?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  if (!rows.length || max === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const inner = (
          <>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{r.label}</span>
              <span className="shrink-0 tabular">{format(r.value)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
              <div className={cn("h-full rounded-full", color)} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
            </div>
            {r.sub && <div className="mt-1 text-[11px] text-muted-foreground">{r.sub}</div>}
          </>
        )
        return (
          <li key={r.id}>
            {r.href ? (
              <Link href={r.href} className="-mx-2 block rounded-lg px-2 py-1 transition-colors hover:bg-surface/70">
                {inner}
              </Link>
            ) : (
              inner
            )}
          </li>
        )
      })}
    </ul>
  )
}

/* ---------------- budget progress ---------------- */

export function BudgetBar({ spend, budget, label }: { spend: number; budget: number | null; label: string }) {
  if (!budget) return <span className="text-[11px] text-muted-foreground">No budget set</span>
  const ratio = spend / budget
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}>
        <div className={cn("h-full rounded-full", ratio >= 1 ? "bg-danger" : ratio >= 0.8 ? "bg-warning" : "bg-success")} style={{ width: `${Math.min(100, Math.max(2, ratio * 100))}%` }} />
      </div>
      <span className={cn("shrink-0 text-[11px] font-medium tabular", ratio >= 1 ? "text-danger" : ratio >= 0.8 ? "text-warning" : "text-muted-foreground")}>{pct(ratio * 100, 0)}</span>
    </div>
  )
}

/* ---------------- provider health ---------------- */

const statusBar: Record<Provider["status"], string> = { operational: "bg-success", degraded: "bg-warning", outage: "bg-danger", maintenance: "bg-info" }

export function ProviderHealth({ providers, className }: { providers: Provider[]; className?: string }) {
  const ok = providers.filter((p) => p.status === "operational").length
  return (
    <Panel
      title="Provider health"
      description={
        <>
          <span className="font-medium text-success">{ok}</span> of {providers.length} operational
        </>
      }
      icon={Activity}
      tone="success"
      className={className}
      action={<PanelLink href="/providers">Providers</PanelLink>}
    >
      <ul className="space-y-3">
        {providers.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <ProviderAvatar providerId={p.id} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{p.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular">{p.uptime}%</span>
              </div>
              <div className="mt-1.5 flex gap-[3px]" aria-label={`${p.name}: ${p.status}`} role="img">
                {Array.from({ length: 24 }, (_, i) => {
                  const recent = i >= 24 - (p.status === "operational" ? 0 : p.status === "outage" ? 5 : 3)
                  return <span key={i} className={cn("h-2 flex-1 rounded-[2px]", recent ? statusBar[p.status] : "bg-success/70")} />
                })}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-[11px] text-muted-foreground">
        {(["operational", "degraded", "maintenance", "outage"] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5 capitalize">
            <span className={cn("size-2 rounded-[2px]", statusBar[s])} /> {s}
          </span>
        ))}
        <span className="ml-auto">Simulated status</span>
      </div>
    </Panel>
  )
}

/* ---------------- model availability (deployments) ---------------- */

export function ModelAvailability({ deployments, className }: { deployments: Deployment[]; className?: string }) {
  const enabled = deployments.filter((d) => d.status === "enabled")
  const counts = {
    healthy: enabled.filter((d) => d.health === "healthy").length,
    degraded: enabled.filter((d) => d.health === "degraded").length,
    down: enabled.filter((d) => d.health === "down").length,
  }
  const issues = deployments.filter((d) => d.health !== "healthy" || d.status === "disabled")
  return (
    <Panel title="Model availability" description={`${enabled.length} of ${deployments.length} deployments enabled`} icon={Boxes} tone="gold" className={className} action={<PanelLink href="/models">Deployments</PanelLink>}>
      <div className="grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["Healthy", counts.healthy, "text-success", "bg-success-soft"],
            ["Degraded", counts.degraded, "text-warning", "bg-warning-soft"],
            ["Down", counts.down, "text-danger", "bg-danger-soft"],
          ] as const
        ).map(([label, n, text, bg]) => (
          <div key={label} className={cn("rounded-xl px-2 py-2.5", bg)}>
            <div className={cn("text-xl font-semibold tabular", text)}>{n}</div>
            <div className="text-[11px] text-muted-foreground">{label}</div>
          </div>
        ))}
      </div>
      {issues.length > 0 && (
        <ul className="mt-4 divide-y text-sm">
          {issues.slice(0, 4).map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 truncate font-mono text-xs">{d.name}</span>
              {d.status === "disabled" ? <StatusBadge tone="neutral">Disabled</StatusBadge> : <StatusBadge tone={d.health === "down" ? "danger" : "warning"}>{d.health === "down" ? "Down" : "Degraded"}</StatusBadge>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/* ---------------- routing activity ---------------- */

export function RoutingActivity({ routes, logs, className }: { routes: RoutingConfig[]; logs: RequestLog[]; className?: string }) {
  const counts = routes
    .map((r) => ({ route: r, n: logs.filter((l) => l.routeId === r.id).length }))
    .filter((x) => x.route.enabled)
    .sort((a, b) => b.n - a.n)
  const total = logs.length || 1
  return (
    <Panel title="Routing activity" description={`Share of the ${logs.length} most recent requests`} icon={Route} tone="gold" className={className} action={<PanelLink href="/routing">Routing</PanelLink>}>
      <ul className="space-y-3">
        {counts.map(({ route, n }) => (
          <li key={route.id}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="font-mono text-xs font-medium">{route.alias}</span>
                <span className="ml-2 text-xs text-muted-foreground">{strategyMeta[route.strategy].label}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular">{pct((n / total) * 100, 0)}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(2, (n / total) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 border-t pt-3">
        <DemoChip>Sample of recent requests</DemoChip>
      </div>
    </Panel>
  )
}

/* ---------------- fallback activity ---------------- */

export function FallbackActivity({ fallbacks, requests, rangeLabel, logs, className }: { fallbacks: number; requests: number; rangeLabel: string; logs: RequestLog[]; className?: string }) {
  const events = logs.filter((l) => l.fallbackFrom).slice(0, 4)
  return (
    <Panel title="Fallback activity" description={rangeLabel} icon={Shuffle} tone="warning" className={className} action={<PanelLink href="/routing">Strategies</PanelLink>}>
      <div className="flex items-end gap-6">
        <div>
          <div className="text-[28px] leading-none font-semibold tracking-tight tabular">{compact(fallbacks)}</div>
          <div className="mt-1 text-xs text-muted-foreground">requests served by a fallback</div>
        </div>
        <div>
          <div className="text-lg leading-none font-semibold tabular">{pct(requests ? (fallbacks / requests) * 100 : 0, 2)}</div>
          <div className="mt-1 text-xs text-muted-foreground">fallback rate</div>
        </div>
      </div>
      <p className="mt-5 mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Recent fallback events</p>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">No fallbacks in the recent sample.</p>
      ) : (
        <ul className="divide-y">
          {events.map((l) => (
            <li key={l.id} className="flex items-center gap-2 py-2 text-xs">
              <span className="min-w-0 truncate">
                <span className="text-muted-foreground line-through">{modelById(l.fallbackFrom!)?.name}</span>
                <ArrowRight className="mx-1 inline size-3 text-icon-gold" aria-hidden />
                <span className="font-medium">{modelById(l.model)?.name}</span>
              </span>
              <span className="ml-auto shrink-0 text-muted-foreground tabular">{dateTimeFmt(l.time)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/* ---------------- recent failed requests ---------------- */

export function RecentFailures({ logs, className }: { logs: RequestLog[]; className?: string }) {
  const failed = logs.filter((l) => l.status !== 200).slice(0, 5)
  return (
    <Panel title="Recent failed requests" description="From the recent request sample" icon={CircleX} tone="danger" className={className} action={<PanelLink href="/logs">Logs</PanelLink>}>
      {failed.length === 0 ? (
        <EmptyState icon={CircleCheck} tone="success" title="No failures" description="Every request in the recent sample succeeded." className="py-8" />
      ) : (
        <ul className="-my-1 divide-y">
          {failed.map((r) => (
            <li key={r.id}>
              <Link href="/logs" className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface">
                <StatusBadge status={String(r.status)} dot={false} className="font-mono">
                  {r.status}
                </StatusBadge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{modelById(r.model)?.name}</p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {r.keyName} · {dateTimeFmt(r.time)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/* ---------------- recent API activity ---------------- */

const statusDot = (s: number) => (s === 200 ? "bg-success" : s === 429 ? "bg-warning" : "bg-danger")

export function RecentActivity({ logs, className }: { logs: RequestLog[]; className?: string }) {
  return (
    <Panel title="Recent API activity" description="Latest requests across all keys" icon={Activity} className={className} action={<PanelLink href="/logs">All logs</PanelLink>}>
      {logs.length === 0 ? (
        <EmptyState icon={Activity} title="No requests yet" description="Make your first API call to see activity here." className="py-8" />
      ) : (
        <ul className="-my-1 divide-y">
          {logs.slice(0, 6).map((r) => (
            <li key={r.id}>
              <Link href="/logs" className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface">
                <span className={cn("size-2 shrink-0 rounded-full", statusDot(r.status))} aria-hidden />
                <ProviderAvatar providerId={r.providerId} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {modelById(r.model)?.name}
                    {r.fallbackFrom && <span className="ml-1.5 text-[11px] font-normal text-warning">via fallback</span>}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {r.keyName} · {dateTimeFmt(r.time)}
                  </p>
                </div>
                <span className="hidden text-xs text-muted-foreground tabular sm:inline">{r.latency} ms</span>
                <StatusBadge status={String(r.status)} dot={false} className="font-mono">
                  {r.status}
                </StatusBadge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

