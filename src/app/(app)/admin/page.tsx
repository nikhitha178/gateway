"use client"

import Link from "next/link"
import { BadgePercent, CalendarDays, CircleDollarSign, History, Server, ShieldCheck, TrendingUp, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AdminEyebrow } from "@/components/admin/admin-banner"
import { PlatformScope } from "@/components/dashboard/platform-scope"
import { PanelLink } from "@/components/dashboard/widgets"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ICON_STROKE } from "@/components/shared/icon-tile"
import { useAppState } from "@/providers/app-state"
import { currentUser, NOW, refundRequests } from "@/lib/mock-data"
import { filterFacts, totals } from "@/lib/analytics"
import { compact, dateTimeFmt, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const todayLabel = new Date(NOW).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })
const mtd = totals(filterFacts({ range: "mtd" }))
const marginPct = mtd.cost ? (mtd.margin / mtd.cost) * 100 : 0
const pending = refundRequests.filter((r) => r.status === "pending")
const pendingSum = pending.reduce((s, r) => s + r.amount, 0)

/** Administrator dashboard (/admin): platform-wide view, admin pages only. */
export default function AdminOverviewPage() {
  const { providers, orgs, auditLog } = useAppState()
  const items = providers.items
  const healthy = items.filter((p) => p.enabled && p.status === "operational").length

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Admin Overview</h1>

      <section className="flex flex-col gap-5 rounded-lg border bg-card px-6 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <AdminEyebrow />
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <CalendarDays className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
              {todayLabel}
            </span>
          </div>
          <h2 className="text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">Welcome back, {currentUser.name.split(" ")[0]}.</h2>
          <p className="text-[15px] text-muted-foreground">
            Platform-wide view across <span className="font-medium text-foreground">{orgs.length} organizations</span> and {items.length} providers.
          </p>
        </div>
        <nav aria-label="Admin quick actions" className="flex flex-wrap gap-2 lg:shrink-0">
          <Button asChild variant="outline" className="rounded-lg">
            <Link href="/admin/pricing">
              <BadgePercent strokeWidth={ICON_STROKE} /> Pricing & Markup
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-lg">
            <Link href="/admin/audit-logs">
              <History strokeWidth={ICON_STROKE} /> Audit Logs
            </Link>
          </Button>
          <Button asChild className="rounded-lg">
            <Link href="/admin/refunds">
              <Undo2 /> Review refunds
            </Link>
          </Button>
        </nav>
      </section>

      <PlatformScope scope="admin" />

      <section aria-labelledby="admin-summary" className="space-y-4">
        <div>
          <h2 id="admin-summary" className="text-lg font-semibold tracking-tight">
            Summary
          </h2>
          <p className="text-sm text-muted-foreground">Month to date · demo traffic</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Revenue · MTD" value={usd(mtd.cost)} hint={`${compact(mtd.requests)} requests billed`} icon={CircleDollarSign} />
          <StatCard label="Gross margin · MTD" value={usd(mtd.margin)} hint={`${pct(marginPct)} of revenue`} icon={TrendingUp} tone="success" />
          <StatCard label="Pending refunds" value={String(pending.length)} hint={`${usd(pendingSum)} awaiting review`} icon={Undo2} tone="warning" />
          <StatCard label="Healthy providers" value={`${healthy} / ${items.length}`} hint="Enabled and operational" icon={Server} tone="gold" />
        </div>
      </section>

      <section aria-label="Platform status" className="grid gap-4 lg:grid-cols-2">
        <SectionCard fill title="Provider status" icon={Server} description="Health, uptime and error rate (simulated)." action={<PanelLink href="/admin/providers">Providers</PanelLink>}>
          <ul className="flex flex-1 flex-col justify-between divide-y">
            {items.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg text-[10px] font-semibold text-white" style={{ background: p.color }}>
                    {p.short}
                  </span>
                  <span className="truncate text-sm font-medium">{p.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground tabular">
                  <span className="hidden sm:inline">{pct(p.uptime, 2)} uptime</span>
                  <span className="hidden sm:inline">{pct(p.errorRate, 2)} errors</span>
                  <StatusBadge status={p.enabled ? p.status : "disabled"} />
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard fill title="Recent admin activity" icon={ShieldCheck} description="Latest entries from the audit trail." action={<PanelLink href="/admin/audit-logs">Audit Logs</PanelLink>}>
          <ul className="flex flex-1 flex-col justify-between divide-y">
            {auditLog.slice(0, items.length).map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{e.action}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {e.actor} · {e.resource}
                  </span>
                </span>
                <span className={cn("shrink-0 text-xs whitespace-nowrap tabular", e.status === "failed" ? "text-danger" : "text-muted-foreground")}>{dateTimeFmt(e.time)}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </section>
    </div>
  )
}
