"use client"

import * as React from "react"
import { Building2, CircleDollarSign, Coins, Percent, Server, Sparkles, TrendingUp } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { marginTone, ShareBar } from "@/components/admin/admin-utils"
import { filterFacts, groupBy, RANGES, rangeCaption, totals, type Dimension, type GroupRow } from "@/lib/analytics"
import { compact, num, pct, usd } from "@/lib/format"

const facts = filterFacts({ range: "mtd" })
const t = totals(facts)
const marginPct = t.cost ? (t.margin / t.cost) * 100 : 0

type Row = GroupRow & { marginPct: number }
const rowsFor = (dim: Dimension): Row[] => groupBy(facts, dim).map((g) => ({ ...g, marginPct: g.cost ? (g.margin / g.cost) * 100 : 0 }))

/**
 * Month-to-date margins computed from the same usage facts as Usage & Cost Analytics:
 * revenue = customer cost, provider cost = upstream base price, margin = the difference.
 */
export function LiveMargins() {
  const [tab, setTab] = React.useState<Dimension>("model")
  return (
    <section aria-labelledby="live-margins" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="live-margins" className="text-[15px] font-semibold tracking-tight">
            This month · live demo usage
          </h2>
          <p className="text-sm text-muted-foreground">
            {RANGES.mtd.label} ({rangeCaption("mtd")}), computed from metered requests — reconciles with Usage and Cost Analytics.
          </p>
        </div>
        <StatusBadge tone="gold" dot={false}>Demo traffic · Northwind Labs</StatusBadge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (MTD)" value={usd(t.cost)} hint={`${compact(t.requests)} requests`} icon={CircleDollarSign} />
        <StatCard label="Provider cost (MTD)" value={usd(t.providerCost)} hint="Upstream base token prices" icon={Coins} />
        <StatCard label="Gross margin (MTD)" value={usd(t.margin)} hint="Revenue − provider cost" icon={TrendingUp} tone="success" />
        <StatCard label="Margin % (MTD)" value={pct(marginPct)} hint="Of revenue" icon={Percent} tone="gold" />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Dimension)} className="gap-4">
        <TabsList>
          <TabsTrigger value="model">By model</TabsTrigger>
          <TabsTrigger value="provider">By provider</TabsTrigger>
          <TabsTrigger value="org">By organization</TabsTrigger>
        </TabsList>
        <TabsContent value="model">
          <LiveTable dim="model" title="Margin by model" icon={Sparkles} tone="gold" />
        </TabsContent>
        <TabsContent value="provider">
          <LiveTable dim="provider" title="Margin by provider" icon={Server} tone="navy" />
        </TabsContent>
        <TabsContent value="org">
          <LiveTable dim="org" title="Margin by organization" icon={Building2} tone="navy" note="Demo traffic is modelled for Northwind Labs only; other organizations appear in the historical reports below." />
        </TabsContent>
      </Tabs>
    </section>
  )
}

function LiveTable({ dim, title, icon, tone, note }: { dim: Dimension; title: string; icon: typeof Sparkles; tone: "gold" | "navy"; note?: string }) {
  const rows = React.useMemo(() => rowsFor(dim), [dim])
  const { sorted, headerProps } = useSort(rows, "cost")
  const max = Math.max(...rows.map((r) => r.cost), 1)
  return (
    <SectionCard title={title} icon={icon} tone={tone} description={note ?? "Month to date · sorted by revenue"}>
      <DataTable minWidth={760}>
        <thead>
          <tr>
            <Th><SortHeader label="Name" {...headerProps("name")} /></Th>
            <Th align="right"><SortHeader label="Requests" align="right" {...headerProps("requests")} /></Th>
            <Th align="right"><SortHeader label="Revenue" align="right" {...headerProps("cost")} /></Th>
            <Th>Share</Th>
            <Th align="right"><SortHeader label="Provider cost" align="right" {...headerProps("providerCost")} /></Th>
            <Th align="right"><SortHeader label="Gross margin" align="right" {...headerProps("margin")} /></Th>
            <Th align="right"><SortHeader label="Margin %" align="right" {...headerProps("marginPct")} /></Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <Tr key={r.id}>
              <Td className="font-medium">{r.name}</Td>
              <Td align="right">{num(r.requests)}</Td>
              <Td align="right" className="font-medium">{usd(r.cost)}</Td>
              <Td className="min-w-32"><ShareBar value={r.cost} max={max} /></Td>
              <Td align="right" className="text-muted-foreground">{usd(r.providerCost)}</Td>
              <Td align="right">{usd(r.margin)}</Td>
              <Td align="right"><StatusBadge tone={marginTone(r.marginPct)} dot={false}>{pct(r.marginPct)}</StatusBadge></Td>
            </Tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <Td>Total</Td>
            <Td align="right">{num(t.requests)}</Td>
            <Td align="right">{usd(t.cost)}</Td>
            <Td />
            <Td align="right">{usd(t.providerCost)}</Td>
            <Td align="right">{usd(t.margin)}</Td>
            <Td align="right">{pct(marginPct)}</Td>
          </tr>
        </tfoot>
      </DataTable>
    </SectionCard>
  )
}
