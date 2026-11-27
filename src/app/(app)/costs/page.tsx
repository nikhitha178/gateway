"use client"

import * as React from "react"
import { ArrowDownToLine, ArrowUpFromLine, Boxes, Building2, CircleDollarSign, Coins, Crown, Download, GitCompareArrows, KeyRound, Receipt, Server, Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { EmptyState } from "@/components/shared/empty-state"
import { IconTile, type IconTone } from "@/components/shared/icon-tile"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { AreaTrend, ChartLegend, Donut } from "@/components/charts/charts"
import { FilterBar, describeFilters, filtersSlug, useObsFilters } from "@/components/observability/filter-bar"
import { PrimaryMetric, deltaFor, noDeltaReason } from "@/components/observability/metrics"
import { BreakdownTable, breakdownCsv, type BreakdownColumn } from "@/components/observability/breakdown-table"
import { RANGES, dailySeries, downloadCsv, filterFacts, groupBy, previousRangeAgo, rangeAgo, totals, type Dimension, type GroupRow } from "@/lib/analytics"
import { modelById } from "@/lib/mock-data"
import { compact, num, pct, usd } from "@/lib/format"
import { type LucideIcon } from "lucide-react"

const breakdownColumns: BreakdownColumn[] = ["requests", "inputCost", "outputCost", "cost", "share", "costPerRequest"]

function TopSpender({ label, row, icon, tone = "gold" }: { label: string; row?: GroupRow; icon: LucideIcon; tone?: IconTone }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft ring-1 ring-gold/10">
      <IconTile icon={icon} tone={tone} size="md" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-icon-gold uppercase">
          <Crown className="size-3" strokeWidth={1.75} aria-hidden /> Most expensive {label}
        </p>
        <p className="truncate font-semibold">{row?.name ?? "—"}</p>
        <p className="text-xs text-muted-foreground tabular">{row ? `${usd(row.cost)} · ${pct(row.share)} of spend` : "No spend"}</p>
      </div>
    </div>
  )
}

export default function CostsPage() {
  const { filters, set, reset, factFilter } = useObsFilters({ range: "7d" })
  const [compare, setCompare] = React.useState(true)
  const [dim, setDim] = React.useState<Dimension>("model")

  const facts = React.useMemo(() => filterFacts(factFilter), [factFilter.range, factFilter.modelId, factFilter.providerId, factFilter.teamId, factFilter.keyId, factFilter.orgId]) // eslint-disable-line react-hooks/exhaustive-deps
  const t = totals(facts)
  const rangeLabel = RANGES[filters.range].label
  const noDelta = noDeltaReason(filters.range)
  const prevWindow = filters.range === "today" ? null : previousRangeAgo(filters.range)
  const canCompare = !!prevWindow

  const series = dailySeries(facts, rangeAgo(filters.range))
  const prevSeries = prevWindow ? dailySeries(filterFacts({ ...factFilter, range: undefined, window: prevWindow }), prevWindow) : []
  const chartData = series.map((d, i) => ({ date: d.date, cost: d.cost, previous: prevSeries[i]?.cost ?? 0 }))
  const prevTotal = prevSeries.reduce((s, d) => s + d.cost, 0)

  const byProvider = groupBy(facts, "provider")
  const byModel = groupBy(facts, "model")
  const byTeam = groupBy(facts, "team")
  const byKey = groupBy(facts, "key")
  const byOrg = groupBy(facts, "org")
  const table = { model: byModel, provider: byProvider, team: byTeam, key: byKey, org: byOrg }[dim]
  const units = useSort(byModel, "cost")
  const inputShare = t.cost ? (t.inputCost / t.cost) * 100 : 0

  const exportCsv = () => {
    const rows = breakdownCsv(table, dim, breakdownColumns, describeFilters(filters))
    if (!rows.length) return toast.error("Nothing to export for these filters")
    downloadCsv(`peafox-costs-by-${dim}-${filtersSlug(filters)}.csv`, rows)
    toast.success("CSV exported", { description: `${rows.length} rows · ${describeFilters(filters)}` })
  }
  const exportUnits = () => {
    downloadCsv(
      `peafox-unit-economics-${filtersSlug(filters)}.csv`,
      byModel.map((m) => ({ Model: m.name, Requests: m.requests, "Input tokens": m.tokensIn, "Output tokens": m.tokensOut, "Input cost (USD)": m.inputCost, "Output cost (USD)": m.outputCost, "Total (USD)": m.cost, "Cost per request (USD)": +m.costPerRequest.toFixed(6), "Cost per 1K tokens (USD)": m.tokens ? +((m.cost / m.tokens) * 1000).toFixed(6) : 0, Filters: describeFilters(filters) })),
    )
    toast.success("CSV exported", { description: `${byModel.length} models` })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Cost Analytics" description="Where spend goes — by provider, model, team, key and organization — and what each request costs." />
      <FilterBar filters={filters} set={set} reset={reset} />

      {t.requests === 0 ? (
        <EmptyState icon={CircleDollarSign} title="No spend for these filters" description="Try a wider date range or remove a filter." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <PrimaryMetric label="Total spend" value={usd(t.cost)} icon={CircleDollarSign} tone="solid" delta={deltaFor(filters.range, factFilter, (x) => x.cost)} invert note={noDelta} series={series.map((d) => d.cost)} sparkColor="var(--icon-gold)" />
            <PrimaryMetric label="Cost per request" value={usd(t.costPerRequest, 5)} icon={Receipt} delta={deltaFor(filters.range, factFilter, (x) => x.costPerRequest)} invert note={noDelta} series={series.map((d) => d.costPerRequest)} />
            <div className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
              <span className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
                <IconTile icon={Coins} tone="gold" /> Input vs output cost
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ArrowDownToLine className="size-3 text-icon-navy" aria-hidden /> Input tokens
                  </p>
                  <p className="text-xl font-semibold tracking-tight tabular">{usd(t.inputCost)}</p>
                  <p className="text-[11px] text-muted-foreground">{compact(t.tokensIn)} tokens</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <ArrowUpFromLine className="size-3 text-icon-gold" aria-hidden /> Output tokens
                  </p>
                  <p className="text-xl font-semibold tracking-tight tabular">{usd(t.outputCost)}</p>
                  <p className="text-[11px] text-muted-foreground">{compact(t.tokensOut)} tokens</p>
                </div>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-surface" role="img" aria-label={`Input ${inputShare.toFixed(1)}%, output ${(100 - inputShare).toFixed(1)}% of spend`}>
                <div className="h-full bg-[var(--chart-1)]" style={{ width: `${inputShare}%` }} />
                <div className="h-full bg-[var(--chart-2)]" style={{ width: `${100 - inputShare}%` }} />
              </div>
            </div>
          </div>

          <SectionCard
            icon={GitCompareArrows}
            title="Spend over time"
            description={compare && canCompare ? `${rangeLabel}: ${usd(t.cost)} · previous ${RANGES[filters.range].days} days: ${usd(prevTotal)}` : `${rangeLabel}: ${usd(t.cost)}`}
            action={
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex items-center gap-2" tabIndex={canCompare ? -1 : 0}>
                    <Switch id="compare" checked={compare && canCompare} onCheckedChange={setCompare} disabled={!canCompare} />
                    <Label htmlFor="compare" className="text-sm">Compare to previous period</Label>
                  </span>
                </TooltipTrigger>
                {!canCompare && <TooltipContent>{filters.range === "today" ? "Today is a partial day" : "The 30-day demo dataset has no prior period for this range"}</TooltipContent>}
              </Tooltip>
            }
          >
            <AreaTrend
              data={chartData}
              xKey="date"
              series={compare && canCompare ? [{ key: "cost", label: "This period", color: "var(--chart-2)" }, { key: "previous", label: "Previous period", color: "var(--chart-4)" }] : [{ key: "cost", label: "Spend", color: "var(--chart-2)" }]}
              format={(v) => usd(v, v < 100 ? 2 : 0)}
              label="Spend over time"
            />
            {compare && canCompare && (
              <div className="mt-3">
                <ChartLegend series={[{ key: "c", label: "This period", color: "var(--chart-2)" }, { key: "p", label: "Previous period (aligned by day)", color: "var(--chart-4)" }]} />
              </div>
            )}
          </SectionCard>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <TopSpender label="model" row={byModel[0]} icon={Boxes} />
            <TopSpender label="provider" row={byProvider[0]} icon={Server} tone="navy" />
            <TopSpender label="team" row={byTeam[0]} icon={Users} tone="navy" />
            <TopSpender label="API key" row={byKey[0]} icon={KeyRound} tone="navy" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard icon={Server} title="Spend by provider" description={rangeLabel}>
              <Donut data={byProvider.map((p) => ({ name: p.name, value: p.cost }))} format={(v) => usd(v)} centerValue={usd(t.cost, 0)} centerLabel="Total" label="Spend by provider" />
              <ul className="mt-4 space-y-2 text-sm">
                {byProvider.map((p, i) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <ChartLegend series={[{ key: p.id, label: p.name, color: `var(--chart-${(i % 5) + 1})` }]} />
                    <span className="text-muted-foreground tabular">{usd(p.cost, 0)}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>

            <SectionCard
              className="xl:col-span-2"
              icon={Coins}
              title="Spend breakdown"
              description={`${rangeLabel} · the top spender is highlighted · totals match Usage Analytics`}
              action={
                <Button variant="outline" size="sm" onClick={exportCsv}>
                  <Download /> Export CSV
                </Button>
              }
            >
              <Tabs value={dim} onValueChange={(v) => setDim(v as Dimension)}>
                <div className="relative max-w-full overflow-x-auto">
                  <TabsList aria-label="Group spend by">
                    <TabsTrigger value="model">Model</TabsTrigger>
                    <TabsTrigger value="provider">Provider</TabsTrigger>
                    <TabsTrigger value="team">Team</TabsTrigger>
                    <TabsTrigger value="key">API key</TabsTrigger>
                    <TabsTrigger value="org">
                      <Building2 className="size-3.5" /> Organization
                    </TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value={dim} className="mt-4">
                  <BreakdownTable key={`${dim}-${filtersSlug(filters)}`} rows={table} dim={dim} columns={breakdownColumns} />
                  {dim === "org" && <p className="mt-3 text-xs text-muted-foreground">Only Northwind Labs has gateway traffic in this demo dataset; other organizations appear in the admin reports.</p>}
                </TabsContent>
              </Tabs>
            </SectionCard>
          </div>

          <SectionCard
            icon={Boxes}
            tone="gold"
            title="Unit economics by model"
            description={`${rangeLabel} · what each request and each 1K tokens costs`}
            action={
              <Button variant="outline" size="sm" onClick={exportUnits}>
                <Download /> Export CSV
              </Button>
            }
          >
            <DataTable minWidth={980}>
              <thead>
                <tr>
                  <Th>
                    <SortHeader label="Model" {...units.headerProps("name")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Requests" align="right" {...units.headerProps("requests")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Input tokens" align="right" {...units.headerProps("tokensIn")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Output tokens" align="right" {...units.headerProps("tokensOut")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Input cost" align="right" {...units.headerProps("inputCost")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Output cost" align="right" {...units.headerProps("outputCost")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Total" align="right" {...units.headerProps("cost")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Cost / request" align="right" {...units.headerProps("costPerRequest")} />
                  </Th>
                  <Th align="right">Cost / 1K tokens</Th>
                </tr>
              </thead>
              <tbody>
                {units.sorted.map((m) => (
                  <Tr key={m.id} className={m.id === byModel[0]?.id ? "bg-icon-gold-bg/40" : undefined}>
                    <Td className="font-medium">
                      <span className="flex items-center gap-2">
                        <ProviderAvatar providerId={modelById(m.id)!.providerId} size="sm" />
                        {m.name}
                      </span>
                    </Td>
                    <Td align="right">{num(m.requests)}</Td>
                    <Td align="right">{compact(m.tokensIn)}</Td>
                    <Td align="right">{compact(m.tokensOut)}</Td>
                    <Td align="right">{usd(m.inputCost)}</Td>
                    <Td align="right">{usd(m.outputCost)}</Td>
                    <Td align="right" className="font-semibold">{usd(m.cost)}</Td>
                    <Td align="right">{usd(m.costPerRequest, 5)}</Td>
                    <Td align="right">{usd(m.tokens ? (m.cost / m.tokens) * 1000 : 0, 5)}</Td>
                  </Tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <Td>Total</Td>
                  <Td align="right">{num(t.requests)}</Td>
                  <Td align="right">{compact(t.tokensIn)}</Td>
                  <Td align="right">{compact(t.tokensOut)}</Td>
                  <Td align="right">{usd(t.inputCost)}</Td>
                  <Td align="right">{usd(t.outputCost)}</Td>
                  <Td align="right">{usd(t.cost)}</Td>
                  <Td align="right">{usd(t.costPerRequest, 5)}</Td>
                  <Td align="right">{usd(t.tokens ? (t.cost / t.tokens) * 1000 : 0, 5)}</Td>
                </tr>
              </tfoot>
            </DataTable>
            <p className="mt-3 text-xs text-muted-foreground">Input and output costs are rounded per day and model; totals may differ from their sum by a few cents.</p>
          </SectionCard>
        </>
      )}
    </div>
  )
}
