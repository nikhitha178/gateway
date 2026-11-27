"use client"

import Link from "next/link"
import { Activity, ArrowDownLeft, ArrowRight, CalendarDays, CircleX, Gift, KeyRound, Plus, ReceiptText, Sparkles, TriangleAlert, Undo2, Wallet, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { IconTile, ICON_STROKE, type IconTone } from "@/components/shared/icon-tile"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { Sparkline } from "@/components/charts/charts"
import { NOW, modelById, providerById, type ApiKey, type Model, type Provider, type RequestLog, type Transaction } from "@/lib/mock-data"
import { compact, dateTimeFmt, tokens, usd } from "@/lib/format"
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

/* ---------------- welcome ---------------- */

const todayLabel = new Date(NOW).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })

export function WelcomeHero({ firstName, orgName, plan, requestsToday, healthy, total }: { firstName: string; orgName: string; plan: string; requestsToday: number; healthy: number; total: number }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border bg-card px-6 py-7 shadow-soft sm:px-8 sm:py-8">
      {/* restrained layered surface: masked grid + one soft gold glow in the corner */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-2/3 bg-grid [mask-image:radial-gradient(ellipse_at_top_right,black_10%,transparent_65%)]" aria-hidden />
      <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_22%,transparent),transparent_70%)]" aria-hidden />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-3">
          <p className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
            <CalendarDays className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
            {todayLabel}
          </p>
          <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[32px]">
            Good morning, {firstName}.
          </h2>
          <p className="max-w-xl text-[15px] text-muted-foreground">
            <span className="font-medium text-foreground">{orgName}</span> has served{" "}
            <span className="font-medium text-foreground tabular">{compact(requestsToday)}</span> requests today, with{" "}
            <span className="font-medium text-foreground">
              {healthy} of {total}
            </span>{" "}
            providers fully operational.
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-icon-gold-bg px-2.5 py-0.5 text-xs font-medium text-icon-gold ring-1 ring-gold/25">
            <Sparkles className="size-3.5" strokeWidth={ICON_STROKE} aria-hidden /> {plan} plan
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild className="h-10 rounded-xl bg-background">
            <Link href="/marketplace">
              <Sparkles className="text-icon-gold" strokeWidth={ICON_STROKE} /> Explore models
            </Link>
          </Button>
          <Button variant="outline" asChild className="h-10 rounded-xl bg-background">
            <Link href="/api-keys">
              <KeyRound className="text-icon-navy" strokeWidth={ICON_STROKE} /> Create API key
            </Link>
          </Button>
          <Button asChild className="h-10 rounded-xl">
            <Link href="/wallet">
              <Plus strokeWidth={ICON_STROKE} /> Top up
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

/* ---------------- wallet (the one solid emphasis card) ---------------- */

export function WalletFeature({
  balance,
  runwayDays,
  spendSeries,
  monthSpend,
  breakdown = [],
  className,
}: {
  balance: number
  runwayDays: number
  spendSeries: number[]
  monthSpend: number
  /** Recent balance movements, e.g. top-ups and credits. */
  breakdown?: { label: string; value: string; positive?: boolean }[]
  className?: string
}) {
  const negative = balance < 0
  const low = balance < 500
  return (
    <section
      className={cn(
        "relative flex min-w-0 flex-col overflow-hidden rounded-3xl bg-[#172B4D] p-6 text-white shadow-lift dark:border dark:bg-surface dark:text-foreground",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-20 -bottom-24 size-64 rounded-full bg-[#D6A94D]/20 blur-3xl" aria-hidden />
      <div className="relative flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-sm font-medium text-white/75 dark:text-muted-foreground">
          <span className="grid size-8 place-items-center rounded-lg bg-white/10 ring-1 ring-[#D6A94D]/30 dark:bg-icon-gold-bg">
            <Wallet className="size-4 text-[#D6A94D]" strokeWidth={ICON_STROKE} aria-hidden />
          </span>
          Wallet balance
        </span>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80 dark:bg-elevated dark:text-muted-foreground">Prepaid · USD</span>
      </div>

      <div className="relative mt-6">
        <div className={cn("text-[40px] leading-none font-semibold tracking-[-0.03em] tabular sm:text-[44px]", negative && "text-[#ff8a8e] dark:text-danger")}>{usd(balance)}</div>
        <p className="mt-2 text-sm text-white/70 dark:text-muted-foreground">
          {negative ? "Balance is negative — requests may be paused." : <>≈ <span className="font-medium text-[#D6A94D]">{runwayDays} days</span> of runway at current usage</>}
        </p>
      </div>

      <div className="relative mt-6 flex items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-medium tracking-wide text-white/60 uppercase dark:text-muted-foreground">Spent · 30 days</div>
          <div className="mt-0.5 text-lg font-semibold tabular">{usd(monthSpend, 0)}</div>
        </div>
        <Sparkline values={spendSeries} color="#D6A94D" width={132} height={40} />
      </div>

      {breakdown.length > 0 && (
        <dl className="relative mt-5 divide-y divide-white/10 rounded-2xl bg-white/[0.06] px-4 py-1 ring-1 ring-white/10 dark:divide-border dark:bg-elevated/60 dark:ring-border">
          {breakdown.map((b) => (
            <div key={b.label} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
              <dt className="text-white/70 dark:text-muted-foreground">{b.label}</dt>
              <dd className={cn("font-semibold tabular", b.positive && "text-[#9be2b4] dark:text-success")}>{b.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {low && (
        <div role="status" className="relative mt-5 flex items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-[13px] text-white dark:bg-warning-soft dark:text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#D6A94D] dark:text-warning" strokeWidth={ICON_STROKE} aria-hidden />
          Balance is running low. Top up to avoid interrupted requests.
        </div>
      )}

      <div className="relative mt-auto flex gap-2 pt-6">
        <Button asChild className="h-10 flex-1 rounded-xl bg-[#D6A94D] text-[#1D1D1F] hover:bg-[#D6A94D]/90">
          <Link href="/wallet">
            <Plus strokeWidth={ICON_STROKE} /> Top up
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-10 rounded-xl text-white hover:bg-white/10 hover:text-white dark:text-foreground dark:hover:bg-elevated">
          <Link href="/invoices">
            <ReceiptText strokeWidth={ICON_STROKE} /> Invoices
          </Link>
        </Button>
      </div>
    </section>
  )
}

/* ---------------- compact metric tile ---------------- */

export function MetricTile({ label, value, icon, tone = "navy", delta, invert, foot, series, href, className, children }: { label: string; value: string; icon: LucideIcon; tone?: IconTone; delta?: number; invert?: boolean; foot?: React.ReactNode; series?: number[]; href?: string; className?: string; children?: React.ReactNode }) {
  const good = delta !== undefined && (invert ? delta <= 0 : delta >= 0)
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        <IconTile icon={icon} tone={tone} />
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[26px] leading-none font-semibold tracking-tight tabular">{value}</div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            {delta !== undefined && (
              <span className={cn("rounded-md px-1.5 py-0.5 font-medium tabular", good ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                {delta >= 0 ? "+" : "−"}
                {Math.abs(delta).toFixed(1)}%
              </span>
            )}
            <span className="truncate">{foot}</span>
          </div>
        </div>
        {series && (
          <div className="shrink-0 opacity-90">
            <Sparkline values={series} color="var(--icon-navy)" width={84} height={32} />
          </div>
        )}
      </div>
      {children && <div className="mt-auto pt-5">{children}</div>}
    </>
  )
  const cls = cn("group relative flex min-w-0 flex-col rounded-2xl border bg-card p-5 shadow-soft", href && "transition-all hover:-translate-y-0.5 hover:shadow-lift", className)
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/* ---------------- active API keys ---------------- */

export function ActiveKeys({ keys, className }: { keys: ApiKey[]; className?: string }) {
  const active = keys.filter((k) => k.status === "active")
  return (
    <Panel title="Active API keys" description={`${active.length} key${active.length === 1 ? "" : "s"} in use`} icon={KeyRound} className={className} action={<PanelLink href="/api-keys">Manage</PanelLink>}>
      {active.length === 0 ? (
        <EmptyState icon={KeyRound} title="No active keys" description="Create a key to start calling models through Peafox." action={<Button asChild size="sm"><Link href="/api-keys">Create API key</Link></Button>} className="py-8" />
      ) : (
        <ul className="space-y-3.5">
          {active.slice(0, 4).map((k) => {
            const ratio = k.monthlyLimit ? Math.min(1, k.spend / k.monthlyLimit) : 0
            return (
              <li key={k.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{k.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular">
                    {usd(k.spend, 0)}
                    {k.monthlyLimit ? ` / ${usd(k.monthlyLimit, 0)}` : " · no limit"}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label={`${k.name} spend vs limit`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}>
                  <div className={cn("h-full rounded-full", ratio > 0.9 ? "bg-danger" : ratio > 0.7 ? "bg-warning" : "bg-icon-navy")} style={{ width: `${k.monthlyLimit ? Math.max(4, ratio * 100) : 0}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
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
      action={<span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success"><span className="size-1.5 animate-pulse rounded-full bg-current" /> Live</span>}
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
              {/* 24 segment uptime strip: last segments reflect the current status */}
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
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-[11px] text-muted-foreground">
        {(["operational", "degraded", "maintenance", "outage"] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5 capitalize">
            <span className={cn("size-2 rounded-[2px]", statusBar[s])} /> {s}
          </span>
        ))}
      </div>
    </Panel>
  )
}

/* ---------------- recent transactions ---------------- */

const txnIcon: Record<Transaction["type"], { icon: LucideIcon; tone: IconTone }> = {
  "top-up": { icon: ArrowDownLeft, tone: "success" },
  usage: { icon: Activity, tone: "navy" },
  refund: { icon: Undo2, tone: "info" },
  credit: { icon: Gift, tone: "info" },
  adjustment: { icon: ReceiptText, tone: "neutral" },
}

export function RecentTransactions({ items, className }: { items: Transaction[]; className?: string }) {
  return (
    <Panel title="Recent transactions" description="Wallet activity" icon={Wallet} className={className} action={<PanelLink href="/wallet">Wallet</PanelLink>}>
      {items.length === 0 ? (
        <EmptyState icon={Wallet} title="No transactions yet" description="Top-ups, usage settlements and credits will appear here." className="py-8" />
      ) : (
        <ul className="-my-1 divide-y">
          {items.slice(0, 5).map((t) => {
            const meta = t.status === "failed" ? { icon: CircleX, tone: "danger" as IconTone } : txnIcon[t.type]
            return (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <IconTile icon={meta.icon} tone={meta.tone} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.description}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {dateTimeFmt(t.date)}
                    {t.method ? ` · ${t.method}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <div className={cn("text-sm font-medium tabular", t.status === "failed" ? "text-muted-foreground line-through" : t.amount > 0 ? "text-success" : "text-foreground")}>
                    {t.amount > 0 ? "+" : "−"}
                    {usd(Math.abs(t.amount))}
                  </div>
                  {t.status !== "completed" && <StatusBadge status={t.status} className="mt-0.5" />}
                </div>
              </li>
            )
          })}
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
        <EmptyState icon={Activity} title="No requests yet" description="Make your first API call to see live activity." className="py-8" />
      ) : (
        <ul className="-my-1 divide-y">
          {logs.slice(0, 6).map((r) => (
            <li key={r.id}>
              <Link href="/logs" className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface">
                <span className={cn("size-2 shrink-0 rounded-full", statusDot(r.status))} aria-hidden />
                <ProviderAvatar providerId={r.providerId} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{modelById(r.model)?.name}</p>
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

/* ---------------- popular models ---------------- */

export function PopularModels({ items, className }: { items: Model[]; className?: string }) {
  return (
    <Panel title="Popular models" description="Most used across Peafox this week" icon={Sparkles} tone="gold" className={className} action={<PanelLink href="/marketplace">Marketplace</PanelLink>}>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {items.map((m, i) => (
          <li key={m.id} className="min-w-0">
            <Link href={`/marketplace/${m.id}`} className="group flex h-full flex-col gap-3 rounded-2xl border bg-background p-4 transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift">
              <div className="flex items-center justify-between">
                <ProviderAvatar providerId={m.providerId} />
                <span className={cn("rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold", i === 0 ? "bg-icon-gold-bg text-icon-gold ring-1 ring-gold/30" : "bg-surface text-muted-foreground")}>#{i + 1}</span>
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold tracking-tight">{m.name}</p>
                <p className="truncate text-xs text-muted-foreground">{providerById(m.providerId).name}</p>
              </div>
              <div className="mt-auto space-y-1.5">
                <div className="h-1 overflow-hidden rounded-full bg-surface">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${m.popularity}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-muted-foreground tabular">
                  <span>{tokens(m.contextWindow)} ctx</span>
                  <span>{usd(m.inputPrice)}/1M in</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
