"use client"

import Link from "next/link"
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarDays, Gift, KeyRound, Plus, Receipt, Server, Sparkles, TriangleAlert, Undo2, Wallet, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { IconTile, ICON_STROKE, type IconTone } from "@/components/shared/icon-tile"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { Sparkline } from "@/components/charts/charts"
import { NOW, modelById } from "@/lib/mock-data"
import type { RequestLog, Transaction } from "@/lib/gateway-data"
import { dateTimeFmt, usd } from "@/lib/format"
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
    <Button variant="ghost" size="sm" asChild>
      <Link href={href}>
        {children} <ArrowRight />
      </Link>
    </Button>
  )
}

/* ---------------- welcome header ---------------- */

const todayLabel = new Date(NOW).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })

export function WelcomeHeader({ firstName, orgName, available, totalProviders }: { firstName: string; orgName: string; available: number; totalProviders: number }) {
  return (
    <section className="flex flex-col gap-5 rounded-3xl border bg-card px-6 py-6 shadow-soft sm:px-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 space-y-2">
        <p className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
          <CalendarDays className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
          {todayLabel}
        </p>
        <h2 className="text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">Good morning, {firstName}.</h2>
        <p className="text-[15px] text-muted-foreground">
          Here’s how <span className="font-medium text-foreground">{orgName}</span> is using AI across every provider.{" "}
          <Link href="/providers" className="inline-flex items-center gap-1 whitespace-nowrap text-foreground underline-offset-4 hover:underline">
            <Server className="size-3.5 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
            {available} of {totalProviders} providers available
          </Link>{" "}
          <span className="text-xs">(simulated)</span>
        </p>
      </div>
      <nav aria-label="Quick actions" className="flex flex-wrap gap-2 lg:shrink-0">
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/marketplace">
            <Sparkles className="text-icon-gold" strokeWidth={ICON_STROKE} /> Explore models
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/api-keys">
            <KeyRound strokeWidth={ICON_STROKE} /> Create API key
          </Link>
        </Button>
        <Button asChild className="rounded-xl">
          <Link href="/wallet">
            <Plus strokeWidth={ICON_STROKE} /> Top up
          </Link>
        </Button>
      </nav>
    </section>
  )
}

/* ---------------- wallet (the one solid emphasis card) ---------------- */

export function WalletFeature({ balance, runwayDays, unsettled, spendSeries, className }: { balance: number; runwayDays: number; unsettled: number; spendSeries: number[]; className?: string }) {
  const negative = balance < 0
  const low = balance < 500
  return (
    <section className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-3xl bg-[#172B4D] p-6 text-white shadow-lift dark:border dark:bg-surface dark:text-foreground", className)}>
      <div className="pointer-events-none absolute -right-20 -bottom-24 size-64 rounded-full bg-[#D6A94D]/15 blur-3xl" aria-hidden />
      <div className="relative flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-sm font-medium text-white/80 dark:text-muted-foreground">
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
          {negative ? "Balance is negative — requests may be paused." : <>≈ <span className="font-medium text-[#D6A94D]">{runwayDays} days</span> of runway at the 7-day average spend</>}
        </p>
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-4">
        <div className="text-[13px]">
          <div className="text-white/60 dark:text-muted-foreground">Today’s usage (settles tonight)</div>
          <div className="font-semibold tabular">−{usd(unsettled)}</div>
        </div>
        <Sparkline values={spendSeries} color="#D6A94D" width={110} height={34} />
      </div>

      {low && (
        <div role="status" className="relative mt-4 flex items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-[13px] text-white dark:bg-warning-soft dark:text-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#D6A94D] dark:text-warning" strokeWidth={ICON_STROKE} aria-hidden />
          Balance is running low. Top up to avoid interrupted requests.
        </div>
      )}

      <div className="relative mt-auto pt-5">
        <Button asChild className="h-10 w-full rounded-xl bg-[#D6A94D] text-[#1D1D1F] hover:bg-[#D6A94D]/90 [&_svg]:!text-[#1D1D1F]">
          <Link href="/wallet">
            <Plus strokeWidth={ICON_STROKE} /> Top up wallet
          </Link>
        </Button>
      </div>
    </section>
  )
}

/* ---------------- headline metric ---------------- */

export function HeadlineMetric({ label, value, icon, tone = "navy", delta, invert, caption, series, href, className }: { label: string; value: string; icon: LucideIcon; tone?: IconTone; delta?: number; invert?: boolean; caption: string; series?: number[]; href?: string; className?: string }) {
  const good = delta !== undefined && (invert ? delta <= 0 : delta >= 0)
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        <IconTile icon={icon} tone={tone} />
      </div>
      <div className="mt-4 text-[32px] leading-none font-semibold tracking-[-0.02em] tabular">{value}</div>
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
        <div className="mt-auto overflow-hidden pt-5">
          <Sparkline values={series} color="var(--icon-navy)" width={240} height={36} />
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

/* ---------------- recent API activity ---------------- */

const statusDot = (s: number) => (s === 200 ? "bg-success" : s === 429 ? "bg-warning" : "bg-danger")

export function RecentActivity({ logs, className }: { logs: RequestLog[]; className?: string }) {
  return (
    <Panel title="Recent API activity" description="Latest requests across all keys" icon={Server} className={className} action={<PanelLink href="/logs">View request logs</PanelLink>}>
      {logs.length === 0 ? (
        <EmptyState icon={Server} title="No requests yet" description="Make your first API call to see activity here." className="py-8" />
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

/* ---------------- recent transactions ---------------- */

const txnMeta: Record<Transaction["type"], { icon: LucideIcon; tone: IconTone; label: string }> = {
  "top-up": { icon: ArrowDownLeft, tone: "success", label: "Top-up" },
  usage: { icon: ArrowUpRight, tone: "navy", label: "Usage" },
  refund: { icon: Undo2, tone: "info", label: "Refund" },
  credit: { icon: Gift, tone: "gold", label: "Credit" },
  adjustment: { icon: Receipt, tone: "neutral", label: "Adjustment" },
}

export function RecentTransactions({ items, className }: { items: Transaction[]; className?: string }) {
  return (
    <Panel title="Recent transactions" description="Wallet ledger" icon={Wallet} className={className} action={<PanelLink href="/wallet">View wallet</PanelLink>}>
      {items.length === 0 ? (
        <EmptyState icon={Wallet} title="No transactions yet" description="Top-ups and usage settlements will appear here." className="py-8" />
      ) : (
        <ul className="-my-1 divide-y">
          {items.slice(0, 5).map((t) => {
            const m = t.status === "failed" ? { ...txnMeta[t.type], tone: "danger" as const } : txnMeta[t.type]
            return (
              <li key={t.id}>
                <Link href="/wallet" className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-surface">
                  <IconTile icon={m.icon} tone={m.tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.description}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {m.label} · {dateTimeFmt(t.date)}
                      {t.method ? ` · ${t.method}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className={cn("text-sm font-semibold tabular", t.status !== "completed" ? "text-muted-foreground" : t.amount >= 0 ? "text-success" : "text-foreground")}>
                      {t.amount >= 0 ? "+" : "−"}
                      {usd(Math.abs(t.amount))}
                    </div>
                    {t.status !== "completed" && <StatusBadge status={t.status} className="mt-0.5" />}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
