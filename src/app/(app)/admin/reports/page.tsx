"use client"

import * as React from "react"
import { CircleDollarSign, Coins, Download, Percent, TrendingUp, BarChart3, Sparkles, Server, Building2 } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { LiveMargins } from "@/components/admin/live-margins"
import { downloadCsv, FilterSelect, marginTone, ShareBar } from "@/components/admin/admin-utils"
import { BarCompare, ChartLegend, LineTrend } from "@/components/charts/charts"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { marginByCustomer, marginByModel, marginByProvider, revenueMonthly } from "@/lib/mock-data"
import { compact, num, pct, usd } from "@/lib/format"

const periods = [
  { value: "3", label: "Last 3 months" },
  { value: "6", label: "Last 6 months" },
  { value: "1", label: "This month" },
]

export default function ReportsPage() {
  const [period, setPeriod] = React.useState("6")
  const [tab, setTab] = React.useState("model")
  const n = Number(period)
  const data = revenueMonthly.slice(-n)
  const prev = revenueMonthly.slice(-2 * n, -n)
  const sum = (arr: typeof data, k: "revenue" | "cost" | "profit") => arr.reduce((s, r) => s + r[k], 0)
  const revenue = sum(data, "revenue")
  const cost = sum(data, "cost")
  const profit = revenue - cost
  const margin = (profit / revenue) * 100
  const delta = (cur: number, p: number) => (p ? ((cur - p) / p) * 100 : undefined)
  const prevRev = sum(prev, "revenue")
  const prevCost = sum(prev, "cost")
  const prevMargin = prevRev ? ((prevRev - prevCost) / prevRev) * 100 : undefined

  const exportCsv = () => {
    const rows =
      tab === "model"
        ? marginByModel.map((r) => ({ model: r.model, provider: r.provider, requests: r.requests, revenue: r.revenue, cost: r.cost, profit: r.profit, margin_pct: r.margin }))
        : tab === "provider"
          ? marginByProvider.map((r) => ({ provider: r.provider, revenue: r.revenue, cost: r.cost, profit: r.profit, margin_pct: r.margin }))
          : marginByCustomer.map((r) => ({ customer: r.customer, plan: r.plan, revenue: r.revenue, cost: r.cost, profit: r.profit, margin_pct: r.margin }))
    downloadCsv(`peafox-margins-by-${tab}.csv`, rows)
    toast.success("Report exported", { description: `peafox-margins-by-${tab}.csv` })
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Margins & Reports"
        description="Revenue, provider costs and gross margin across models, providers and organizations — live month-to-date first, then historical monthly reports."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}><Download /> Export historical CSV</Button>
          </>
        }
      />

      <LiveMargins />

      <div className="flex flex-col gap-3 border-t pt-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight">Historical · monthly (all organizations)</h2>
          <p className="text-sm text-muted-foreground">Closed monthly statements across every customer organization.</p>
        </div>
        <FilterSelect value={period} onChange={setPeriod} label="Reporting period" options={periods} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={usd(revenue, 0)} delta={delta(revenue, prevRev)} icon={CircleDollarSign} deltaLabel={prev.length ? "vs previous period" : undefined} hint="No prior period" />
        <StatCard label="Provider cost" value={usd(cost, 0)} delta={delta(cost, prevCost)} invertDelta icon={Coins} deltaLabel="vs previous period" hint="No prior period" />
        <StatCard label="Gross profit" value={usd(profit, 0)} delta={delta(profit, prevRev - prevCost)} icon={TrendingUp} deltaLabel="vs previous period" hint="No prior period" />
        <StatCard label="Gross margin" value={pct(margin)} delta={prevMargin !== undefined ? margin - prevMargin : undefined} icon={Percent} tone="gold" deltaLabel="pts vs previous" hint="No prior period" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <SectionCard className="lg:col-span-3" title="Revenue vs provider cost" icon={BarChart3} tone="navy" description="Monthly totals in USD" action={<ChartLegend series={[{ key: "revenue", label: "Revenue" }, { key: "cost", label: "Provider cost" }]} />}>
          <BarCompare data={data} xKey="month" series={[{ key: "revenue", label: "Revenue" }, { key: "cost", label: "Provider cost" }]} format={(v) => `$${compact(v)}`} label="Revenue versus provider cost by month" />
        </SectionCard>
        <SectionCard className="lg:col-span-2" title="Gross margin" icon={Percent} tone="gold" description="Percentage of revenue retained">
          <LineTrend data={data} xKey="month" series={[{ key: "margin", label: "Margin", color: "var(--chart-2)" }]} format={(v) => `${v}%`} label="Gross margin by month" height={280} />
        </SectionCard>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList>
          <TabsTrigger value="model">By model</TabsTrigger>
          <TabsTrigger value="provider">By provider</TabsTrigger>
          <TabsTrigger value="customer">By customer</TabsTrigger>
        </TabsList>
        <TabsContent value="model"><ModelTable /></TabsContent>
        <TabsContent value="provider"><ProviderTable /></TabsContent>
        <TabsContent value="customer"><CustomerTable /></TabsContent>
      </Tabs>
    </div>
  )
}

function MarginCell({ m }: { m: number }) {
  return <StatusBadge tone={marginTone(m)} dot={false}>{pct(m)}</StatusBadge>
}

function ModelTable() {
  const { sorted, headerProps } = useSort(marginByModel, "revenue")
  const max = Math.max(...marginByModel.map((r) => r.revenue))
  return (
    <SectionCard title="Model-wise report" icon={Sparkles} tone="gold" description="Top models by revenue in the selected period">
      <DataTable minWidth={820}>
        <thead>
          <tr>
            <Th><SortHeader label="Model" {...headerProps("model")} /></Th>
            <Th align="right"><SortHeader label="Requests" align="right" {...headerProps("requests")} /></Th>
            <Th align="right"><SortHeader label="Revenue" align="right" {...headerProps("revenue")} /></Th>
            <Th>Share</Th>
            <Th align="right"><SortHeader label="Cost" align="right" {...headerProps("cost")} /></Th>
            <Th align="right"><SortHeader label="Profit" align="right" {...headerProps("profit")} /></Th>
            <Th align="right"><SortHeader label="Margin" align="right" {...headerProps("margin")} /></Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <Tr key={r.model}>
              <Td><div className="font-medium">{r.model}</div><div className="text-xs text-muted-foreground">{r.provider}</div></Td>
              <Td align="right">{num(r.requests)}</Td>
              <Td align="right" className="font-medium">{usd(r.revenue, 0)}</Td>
              <Td><ShareBar value={r.revenue} max={max} /></Td>
              <Td align="right" className="text-muted-foreground">{usd(r.cost, 0)}</Td>
              <Td align="right">{usd(r.profit, 0)}</Td>
              <Td align="right"><MarginCell m={r.margin} /></Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>
    </SectionCard>
  )
}

function ProviderTable() {
  const { sorted, headerProps } = useSort(marginByProvider, "revenue")
  const max = Math.max(...marginByProvider.map((r) => r.revenue))
  return (
    <SectionCard title="Provider-wise report" icon={Server} tone="navy" description="Revenue attributed to each upstream provider">
      <DataTable minWidth={720}>
        <thead>
          <tr>
            <Th><SortHeader label="Provider" {...headerProps("provider")} /></Th>
            <Th align="right"><SortHeader label="Revenue" align="right" {...headerProps("revenue")} /></Th>
            <Th>Share</Th>
            <Th align="right"><SortHeader label="Cost" align="right" {...headerProps("cost")} /></Th>
            <Th align="right"><SortHeader label="Profit" align="right" {...headerProps("profit")} /></Th>
            <Th align="right"><SortHeader label="Margin" align="right" {...headerProps("margin")} /></Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <Tr key={r.provider}>
              <Td className="font-medium">{r.provider}</Td>
              <Td align="right" className="font-medium">{usd(r.revenue, 0)}</Td>
              <Td><ShareBar value={r.revenue} max={max} /></Td>
              <Td align="right" className="text-muted-foreground">{usd(r.cost, 0)}</Td>
              <Td align="right">{usd(r.profit, 0)}</Td>
              <Td align="right"><MarginCell m={r.margin} /></Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>
    </SectionCard>
  )
}

function CustomerTable() {
  const { sorted, headerProps } = useSort(marginByCustomer, "revenue")
  const max = Math.max(...marginByCustomer.map((r) => r.revenue))
  return (
    <SectionCard title="Customer-wise report" icon={Building2} tone="navy" description="Monthly revenue and margin per organization">
      <DataTable minWidth={760}>
        <thead>
          <tr>
            <Th><SortHeader label="Customer" {...headerProps("customer")} /></Th>
            <Th>Plan</Th>
            <Th align="right"><SortHeader label="Revenue" align="right" {...headerProps("revenue")} /></Th>
            <Th>Share</Th>
            <Th align="right"><SortHeader label="Cost" align="right" {...headerProps("cost")} /></Th>
            <Th align="right"><SortHeader label="Profit" align="right" {...headerProps("profit")} /></Th>
            <Th align="right"><SortHeader label="Margin" align="right" {...headerProps("margin")} /></Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <Tr key={r.customer}>
              <Td className="font-medium">{r.customer}</Td>
              <Td><StatusBadge tone={r.plan === "Enterprise" ? "navy" : r.plan === "Growth" ? "gold" : "neutral"} dot={false}>{r.plan}</StatusBadge></Td>
              <Td align="right" className="font-medium">{usd(r.revenue, 0)}</Td>
              <Td><ShareBar value={r.revenue} max={max} /></Td>
              <Td align="right" className="text-muted-foreground">{usd(r.cost, 0)}</Td>
              <Td align="right">{usd(r.profit, 0)}</Td>
              <Td align="right"><MarginCell m={r.margin} /></Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>
    </SectionCard>
  )
}
