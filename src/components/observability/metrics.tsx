"use client"

import Link from "next/link"
import { ArrowDownRight, ArrowUpRight, Info, type LucideIcon } from "lucide-react"
import { IconTile, type IconTone } from "@/components/shared/icon-tile"
import { Sparkline } from "@/components/charts/charts"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { filterFacts, previousRangeAgo, totals, type FactFilter, type RangeKey, type Totals } from "@/lib/analytics"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Derived estimates (documented so every page uses the same assumptions)
// ---------------------------------------------------------------------------

/** Share of non-timeout errors per class. The demo dataset stores error counts, not codes. */
export const ERROR_SPLIT = { rateLimited: 0.35, server: 0.4, client: 0.25 } as const

export function statusDistribution(t: Totals) {
  const nonTimeout = Math.max(0, t.errors - t.timeouts)
  const rateLimited = Math.round(nonTimeout * ERROR_SPLIT.rateLimited)
  const server = Math.round(nonTimeout * ERROR_SPLIT.server)
  const client = nonTimeout - rateLimited - server
  return [
    { key: "success", label: "2xx Success", value: t.successes, tone: "var(--success)" },
    { key: "client", label: "4xx Client error", value: client, tone: "var(--info)" },
    { key: "rate", label: "429 Rate limited", value: rateLimited, tone: "var(--warning)" },
    { key: "server", label: "5xx Server error", value: server, tone: "var(--danger)" },
    { key: "timeout", label: "408 Timeout", value: t.timeouts, tone: "var(--chart-4)" },
  ]
}

/** Latency percentiles estimated from the request-weighted average (fixed multipliers). */
export const PERCENTILE_FACTORS = { p50: 0.82, p95: 2.1, p99: 3.4 } as const
export const percentiles = (avg: number) => ({
  p50: Math.round(avg * PERCENTILE_FACTORS.p50),
  p95: Math.round(avg * PERCENTILE_FACTORS.p95),
  p99: Math.round(avg * PERCENTILE_FACTORS.p99),
})

/**
 * % change vs the previous period of the same length. Returns undefined when the
 * 30-day demo dataset can't cover the prior period (30d, MTD) or for "Today",
 * which is a partial day and can't be compared fairly with a full day.
 */
export function deltaFor(range: RangeKey, filter: FactFilter, pick: (t: Totals) => number) {
  if (range === "today") return undefined
  const prev = previousRangeAgo(range)
  if (!prev) return undefined
  const cur = pick(totals(filterFacts({ ...filter, range })))
  const before = pick(totals(filterFacts({ ...filter, range: undefined, window: prev })))
  return before ? ((cur - before) / before) * 100 : undefined
}

export const noDeltaReason = (range: RangeKey) => (range === "today" ? "Partial day — no comparison" : "No prior period in demo data")

// ---------------------------------------------------------------------------
// Tiles
// ---------------------------------------------------------------------------

function Delta({ value, invert, suffix = "vs previous period" }: { value: number; invert?: boolean; suffix?: string }) {
  const good = invert ? value <= 0 : value >= 0
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium tabular", good ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
        {value >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
        {Math.abs(value).toFixed(1)}%
      </span>
      {suffix}
    </span>
  )
}

/** Large, primary metric with an optional trend sparkline. */
export function PrimaryMetric({ label, value, icon, tone = "navy", delta, invert, note, series, sparkColor = "var(--icon-navy)", className }: { label: string; value: string; icon: LucideIcon; tone?: IconTone; delta?: number; invert?: boolean; note: string; series?: number[]; sparkColor?: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 shadow-soft sm:p-6", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
          <IconTile icon={icon} tone={tone} />
          {label}
        </span>
      </div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="truncate text-[32px] leading-none font-semibold tracking-[-0.02em] tabular">{value}</div>
          <div className="mt-2.5">{delta !== undefined ? <Delta value={delta} invert={invert} /> : <span className="text-xs text-muted-foreground">{note}</span>}</div>
        </div>
        {series && series.length > 1 && (
          <div className="hidden shrink-0 sm:block">
            <Sparkline values={series} color={sparkColor} width={110} height={40} />
          </div>
        )}
      </div>
    </div>
  )
}

/** Compact secondary metric. */
export function CompactMetric({ label, value, icon, tone = "navy", hint, info, className, href }: { label: string; value: string; icon: LucideIcon; tone?: IconTone; hint?: React.ReactNode; info?: string; className?: string; href?: string }) {
  const body = (
    <>
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          <span className="truncate">{label}</span>
          {info && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" aria-label={`About ${label}`} className="rounded text-muted-foreground/70 hover:text-foreground">
                  <Info className="size-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-60">{info}</TooltipContent>
            </Tooltip>
          )}
        </div>
        <div className="mt-0.5 truncate text-lg font-semibold tracking-tight tabular">{value}</div>
        {hint && <div className="truncate text-[11px] text-muted-foreground">{hint}</div>}
      </div>
    </>
  )
  const cls = cn("flex min-w-0 items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 shadow-soft", href && "transition-shadow hover:shadow-lift", className)
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/** Horizontal share bar used in breakdown tables. */
export function ShareBar({ value, color = "var(--chart-1)", label }: { value: number; color?: string; label?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface" role="img" aria-label={label ?? `${value.toFixed(1)}%`}>
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
      </div>
      <span className="w-12 text-right text-xs text-muted-foreground tabular">{value.toFixed(1)}%</span>
    </div>
  )
}

/** Stacked distribution bar with legend. */
export function DistributionBar({ items, total, format, fill = false }: { items: { key: string; label: string; value: number; tone: string }[]; total: number; format: (n: number) => string; fill?: boolean }) {
  return (
    <div className={cn("space-y-4", fill && "flex flex-1 flex-col")}>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface" role="img" aria-label={items.map((i) => `${i.label} ${format(i.value)}`).join(", ")}>
        {items.map((i) => (
          <div key={i.key} style={{ width: `${total ? (i.value / total) * 100 : 0}%`, background: i.tone }} className="h-full min-w-0 first:rounded-l-full last:rounded-r-full" />
        ))}
      </div>
      <ul className={fill ? "flex flex-1 flex-col justify-between gap-2" : "grid gap-2 sm:grid-cols-2"}>
        {items.map((i) => (
          <li key={i.key} className="flex items-center justify-between gap-3 rounded-xl bg-surface/60 px-3 py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: i.tone }} />
              <span className="truncate">{i.label}</span>
            </span>
            <span className="shrink-0 font-medium tabular">
              {format(i.value)} <span className="text-xs font-normal text-muted-foreground">({total ? ((i.value / total) * 100).toFixed(i.key === "success" ? 2 : 3) : 0}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
