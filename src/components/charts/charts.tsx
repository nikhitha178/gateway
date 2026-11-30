"use client"

import * as React from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts"
import { useMounted } from "@/components/shared/theme-toggle"
import { ChartSkeleton } from "@/components/shared/skeletons"
import { cn } from "@/lib/utils"

export const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

export interface Series {
  key: string
  label: string
  color?: string
}

type Fmt = (v: number) => string
const identity: Fmt = (v) => String(v)

const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
} as const

function ChartTooltip({ active, payload, label, format = identity }: TooltipProps<number, string> & { format?: Fmt }) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-lift">
      {label !== undefined && <div className="mb-1.5 font-medium text-foreground">{label}</div>}
      <div className="space-y-1">
        {payload.map((p) => (
          <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: (p.color ?? p.payload?.fill) as string }} />
              {p.name}
            </span>
            <span className="font-medium text-foreground tabular">{format(Number(p.value))}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChartLegend({ series }: { series: Series[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      {series.map((s, i) => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: s.color ?? CHART_COLORS[i] }} />
          {s.label}
        </span>
      ))}
    </div>
  )
}

/** Recharts measures the DOM; render a skeleton on the server to avoid layout jumps. */
function ChartFrame({ height, children, label, fill = false }: { height: number; children: React.ReactElement; label: string; fill?: boolean }) {
  const mounted = useMounted()
  if (!mounted) return <ChartSkeleton height={height} />
  return (
    // fill: grow to the available height (min = height) inside a flex column, e.g. <SectionCard fill>
    <div role="img" aria-label={label} style={fill ? { minHeight: height } : { height }} className={cn("w-full", fill && "flex-1")}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  )
}

export function AreaTrend<T extends object>({ data, xKey, series, height = 280, format = identity, yFormat, label = "Trend chart", stacked, fill }: { data: T[]; xKey: keyof T & string; series: Series[]; height?: number; format?: Fmt; yFormat?: Fmt; label?: string; stacked?: boolean; fill?: boolean }) {
  const id = React.useId().replace(/:/g, "")
  return (
    <ChartFrame height={height} label={label} fill={fill}>
      <AreaChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={s.key} id={`${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color ?? CHART_COLORS[i]} stopOpacity={0.22} />
              <stop offset="100%" stopColor={s.color ?? CHART_COLORS[i]} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey={xKey} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} tickFormatter={yFormat ?? format} width={56} />
        <Tooltip content={<ChartTooltip format={format} />} cursor={{ stroke: "var(--separator)" }} />
        {series.map((s, i) => (
          <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stackId={stacked ? "a" : undefined} stroke={s.color ?? CHART_COLORS[i]} strokeWidth={2} fill={`url(#${id}-${s.key})`} activeDot={{ r: 4, strokeWidth: 0 }} />
        ))}
      </AreaChart>
    </ChartFrame>
  )
}

export function LineTrend<T extends object>({ data, xKey, series, height = 260, format = identity, label = "Line chart" }: { data: T[]; xKey: keyof T & string; series: Series[]; height?: number; format?: Fmt; label?: string }) {
  return (
    <ChartFrame height={height} label={label}>
      <LineChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey={xKey} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} tickFormatter={format} width={56} />
        <Tooltip content={<ChartTooltip format={format} />} cursor={{ stroke: "var(--separator)" }} />
        {series.map((s, i) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? CHART_COLORS[i]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
        ))}
      </LineChart>
    </ChartFrame>
  )
}

export function BarCompare<T extends object>({ data, xKey, series, height = 280, format = identity, label = "Bar chart", horizontal, stacked }: { data: T[]; xKey: keyof T & string; series: Series[]; height?: number; format?: Fmt; label?: string; horizontal?: boolean; stacked?: boolean }) {
  return (
    <ChartFrame height={height} label={label}>
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, left: horizontal ? 8 : -8, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={!!horizontal} horizontal={!horizontal} stroke="var(--border)" />
        {/* Recharts 2 only reads axes that are direct children — no Fragments here. */}
        {horizontal ? <XAxis type="number" {...axisProps} tickFormatter={format} /> : <XAxis dataKey={xKey} {...axisProps} minTickGap={8} />}
        {horizontal ? <YAxis type="category" dataKey={xKey} {...axisProps} width={120} /> : <YAxis {...axisProps} tickFormatter={format} width={56} />}
        <Tooltip content={<ChartTooltip format={format} />} cursor={{ fill: "var(--surface)" }} />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} stackId={stacked ? "a" : undefined} fill={s.color ?? CHART_COLORS[i]} radius={stacked ? 0 : horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={32} />
        ))}
      </BarChart>
    </ChartFrame>
  )
}

export function Donut({ data, height = 220, format = identity, label = "Donut chart", centerLabel, centerValue }: { data: { name: string; value: number }[]; height?: number; format?: Fmt; label?: string; centerLabel?: string; centerValue?: string }) {
  return (
    <div className="relative">
      <ChartFrame height={height} label={label}>
        <PieChart>
          <Tooltip content={<ChartTooltip format={format} />} />
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="96%" paddingAngle={2} stroke="none">
            {data.map((d, i) => (
              <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
        </PieChart>
      </ChartFrame>
      {centerValue && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-xl font-semibold tracking-tight tabular">{centerValue}</div>
            {centerLabel && <div className="text-xs text-muted-foreground">{centerLabel}</div>}
          </div>
        </div>
      )}
    </div>
  )
}

/** Tiny inline trend line for stat cards and tables. */
export function Sparkline({ values, color = "var(--chart-1)", height = 32, width = 96 }: { values: number[]; color?: string; height?: number; width?: number }) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${height - ((v - min) / range) * (height - 4) - 2}`).join(" ")
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
