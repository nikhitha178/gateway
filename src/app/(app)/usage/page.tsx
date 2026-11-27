"use client"

import * as React from "react"
import { Activity, AlertTriangle, Coins, Download, Timer, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { useSort, SortHeader } from "@/components/shared/sortable"
import { AreaTrend, BarCompare, ChartLegend, LineTrend } from "@/components/charts/charts"
import { usageByModel, usageDaily } from "@/lib/mock-data"
import { compact, num, pct, usd } from "@/lib/format"

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const totalReq = sum(usageByModel.map((m) => m.requests))

export default function UsagePage() {
  const [range, setRange] = React.useState("30")
  const [model, setModel] = React.useState("all")

  const share = model === "all" ? 1 : (usageByModel.find((m) => m.model === model)?.requests ?? 0) / totalReq
  const days = Number(range)

  const daily = React.useMemo(
    () =>
      usageDaily.slice(-days).map((d) => ({
        date: d.date,
        requests: Math.round(d.requests * share),
        tokensIn: Math.round(d.tokensIn * share),
        tokensOut: Math.round(d.tokensOut * share),
        cost: +(d.cost * share).toFixed(2),
        errors: Math.round(d.errors * share),
        errorRate: +((d.errors / d.requests) * 100).toFixed(2),
        latency: d.latency,
      })),
    [days, share],
  )

  const byModel = usageByModel
    .filter((m) => model === "all" || m.model === model)
    .map((m) => ({ ...m, requests: Math.round((m.requests * days) / 30), tokens: Math.round((m.tokens * days) / 30), cost: +((m.cost * days) / 30).toFixed(2) }))
  const costTotal = sum(byModel.map((m) => m.cost)) || 1
  const { sorted, headerProps } = useSort(byModel, "cost")

  const requests = sum(daily.map((d) => d.requests))
  const cost = sum(daily.map((d) => d.cost))
  const errors = sum(daily.map((d) => d.errors))
  const latency = Math.round(sum(daily.map((d) => d.latency)) / daily.length)

  const exportCsv = () => {
    const header = ["date", "requests", "tokens_in", "tokens_out", "cost_usd", "errors", "avg_latency_ms"]
    const rows = daily.map((d) => [d.date, d.requests, d.tokensIn, d.tokensOut, d.cost, d.errors, d.latency].join(","))
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `peafox-usage-${model === "all" ? "all-models" : model.toLowerCase().replace(/\s+/g, "-")}-${days}d.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Usage exported", { description: `${daily.length} rows downloaded as CSV.` })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Usage"
        description="Track requests, tokens, spend and reliability across every model."
        actions={
          <>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="w-48" aria-label="Filter by model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All models</SelectItem>
                {usageByModel.map((m) => (
                  <SelectItem key={m.model} value={m.model}>{m.model}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger className="w-36" aria-label="Date range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="14">Last 14 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={exportCsv}><Download /> Export CSV</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Requests" value={compact(requests)} icon={Activity} hint={`${num(Math.round(requests / days))} / day avg`} />
        <StatCard label="Spend" value={usd(cost)} icon={Coins} hint={`${usd(cost / days)} / day avg`} />
        <StatCard label="Error rate" value={pct((errors / Math.max(1, requests)) * 100, 2)} icon={AlertTriangle} tone="danger" hint={`${num(errors)} failed requests`} />
        <StatCard label="Avg latency" value={`${latency} ms`} icon={Timer} hint="Time to first token" />
      </div>

      <SectionCard
        title="Token volume"
        description="Input and output tokens per day"
        action={<ChartLegend series={[{ key: "tokensIn", label: "Input" }, { key: "tokensOut", label: "Output" }]} />}
      >
        <AreaTrend data={daily} xKey="date" stacked series={[{ key: "tokensIn", label: "Input tokens" }, { key: "tokensOut", label: "Output tokens" }]} format={compact} label="Token volume per day" height={300} />
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Requests by model" icon={Sparkles} tone="gold">
          <BarCompare data={byModel} xKey="model" horizontal series={[{ key: "requests", label: "Requests" }]} format={compact} label="Requests by model" height={Math.max(160, byModel.length * 44)} />
        </SectionCard>
        <SectionCard title="Error rate" icon={AlertTriangle} tone="danger" description="Share of failed requests per day">
          <LineTrend data={daily} xKey="date" series={[{ key: "errorRate", label: "Error rate %", color: "var(--danger)" }]} format={(v) => `${v}%`} label="Error rate per day" height={Math.max(160, byModel.length * 44)} />
        </SectionCard>
      </div>

      <SectionCard title="Cost by model" icon={Coins} tone="navy" description={`Last ${days} days`}>
        <DataTable minWidth={640}>
          <thead>
            <tr>
              <Th><SortHeader label="Model" {...headerProps("model")} /></Th>
              <Th align="right"><SortHeader label="Requests" align="right" {...headerProps("requests")} /></Th>
              <Th align="right"><SortHeader label="Tokens" align="right" {...headerProps("tokens")} /></Th>
              <Th align="right"><SortHeader label="Cost" align="right" {...headerProps("cost")} /></Th>
              <Th className="w-48">Share of spend</Th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((m) => {
              const s = (m.cost / costTotal) * 100
              return (
                <Tr key={m.model}>
                  <Td className="font-medium">{m.model}</Td>
                  <Td align="right">{num(m.requests)}</Td>
                  <Td align="right">{compact(m.tokens)}</Td>
                  <Td align="right" className="font-medium">{usd(m.cost)}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={Math.round(s)} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.model} share`}>
                        <div className="h-full rounded-full bg-navy" style={{ width: `${s}%` }} />
                      </div>
                      <span className="w-12 text-right text-xs text-muted-foreground tabular">{pct(s)}</span>
                    </div>
                  </Td>
                </Tr>
              )
            })}
          </tbody>
        </DataTable>
      </SectionCard>
    </div>
  )
}
