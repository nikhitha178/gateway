"use client"

import * as React from "react"
import { Activity, Boxes, CircleCheck, Coins, Download, PieChart, Server, Timer, TriangleAlert, Users, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { EmptyState } from "@/components/shared/empty-state"
import { AreaTrend, BarCompare, ChartLegend, Donut } from "@/components/charts/charts"
import { FilterBar, describeFilters, filtersSlug, useObsFilters } from "@/components/observability/filter-bar"
import { CompactMetric, DistributionBar, PrimaryMetric, deltaFor, noDeltaReason, statusDistribution } from "@/components/observability/metrics"
import { BreakdownTable, breakdownCsv, type BreakdownColumn } from "@/components/observability/breakdown-table"
import { RANGES, dailySeries, downloadCsv, filterFacts, groupBy, rangeAgo, totals, type Dimension } from "@/lib/analytics"
import { compact, num, pct, usd } from "@/lib/format"

type Metric = "requests" | "cost" | "tokens"
const metricMeta: Record<Metric, { label: string; format: (v: number) => string }> = {
  requests: { label: "Requests", format: (v) => compact(v) },
  cost: { label: "Spend", format: (v) => usd(v, v < 100 ? 2 : 0) },
  tokens: { label: "Tokens", format: (v) => compact(v) },
}

const tableColumns: BreakdownColumn[] = ["requests", "tokens", "cost", "share", "latency", "errorRate"]

export default function UsagePage() {
  const { filters, set, reset, factFilter } = useObsFilters()
  const [metric, setMetric] = React.useState<Metric>("requests")
  const [dim, setDim] = React.useState<Dimension>("model")

  const facts = React.useMemo(() => filterFacts(factFilter), [factFilter.range, factFilter.modelId, factFilter.providerId, factFilter.teamId, factFilter.keyId, factFilter.orgId]) // eslint-disable-line react-hooks/exhaustive-deps
  const t = totals(facts)
  const series = dailySeries(facts, rangeAgo(filters.range))
  const byModel = groupBy(facts, "model")
  const byProvider = groupBy(facts, "provider")
  const byTeam = groupBy(facts, "team")
  const tableRows = groupBy(facts, dim)
  const status = statusDistribution(t)
  const rangeLabel = RANGES[filters.range].label
  const singleDay = series.length === 1
  const d = (pick: Parameters<typeof deltaFor>[2]) => deltaFor(filters.range, factFilter, pick)
  const noDelta = noDeltaReason(filters.range)
  const metricTotal = metric === "cost" ? usd(t.cost) : compact(metric === "requests" ? t.requests : t.tokens)

  const exportCsv = () => {
    const rows = breakdownCsv(tableRows, dim, tableColumns, describeFilters(filters))
    if (!rows.length) return toast.error("Nothing to export for these filters")
    downloadCsv(`peafox-usage-by-${dim}-${filtersSlug(filters)}.csv`, rows)
    toast.success("CSV exported", { description: `${rows.length} rows · ${describeFilters(filters)}` })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Usage Analytics" description="Requests, tokens, spend and reliability across every model, provider, team and key." />
      <FilterBar filters={filters} set={set} reset={reset} />

      {t.requests === 0 ? (
        <EmptyState icon={Activity} title="No traffic for these filters" description="This combination has no requests in the demo dataset. Try a wider date range or remove a filter." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
      ) : (
        <>
          {/* Hierarchy: three primary metrics, four compact */}
          <div className="grid gap-4 lg:grid-cols-3">
            <PrimaryMetric label="Requests" value={num(t.requests)} icon={Activity} delta={d((x) => x.requests)} note={noDelta} series={series.map((p) => p.requests)} />
            <PrimaryMetric label="Tokens" value={compact(t.tokens)} icon={Zap} tone="gold" delta={d((x) => x.tokens)} note={noDelta} series={series.map((p) => p.tokens)} sparkColor="var(--icon-gold)" />
            <PrimaryMetric label="Spend" value={usd(t.cost)} icon={Coins} delta={d((x) => x.cost)} invert note={noDelta} series={series.map((p) => p.cost)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CompactMetric label="Success rate" value={pct(t.successRate, 2)} icon={CircleCheck} tone="success" hint={`${num(t.successes)} succeeded`} />
            <CompactMetric label="Error rate" value={pct(t.errorRate, 2)} icon={TriangleAlert} tone={t.errorRate > 1 ? "danger" : "warning"} hint={`${num(t.errors)} failed · view details`} href="/latency" />
            <CompactMetric label="Avg latency" value={`${num(t.latency)} ms`} icon={Timer} hint="Request-weighted · view details" href="/latency" />
            <CompactMetric label="Time to first token" value={`${num(t.ttft)} ms`} icon={Timer} tone="gold" hint="Average across streamed responses" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard
              className="xl:col-span-2"
              icon={Activity}
              title={`${metricMeta[metric].label} over time`}
              description={`${rangeLabel} · ${metricTotal} total`}
              action={
                <Tabs value={metric} onValueChange={(v) => setMetric(v as Metric)}>
                  <TabsList aria-label="Chart metric">
                    <TabsTrigger value="requests">Requests</TabsTrigger>
                    <TabsTrigger value="cost">Spend</TabsTrigger>
                    <TabsTrigger value="tokens">Tokens</TabsTrigger>
                  </TabsList>
                </Tabs>
              }
            >
              {singleDay && <p className="mb-3 text-xs text-muted-foreground">Today is a partial day (to 10:00 UTC) — choose a longer range to see a trend.</p>}
              {metric === "tokens" ? (
                <>
                  <AreaTrend data={series} xKey="date" stacked series={[{ key: "tokensIn", label: "Input tokens" }, { key: "tokensOut", label: "Output tokens", color: "var(--chart-2)" }]} format={compact} label="Tokens over time" />
                  <div className="mt-3">
                    <ChartLegend series={[{ key: "in", label: `Input ${compact(t.tokensIn)}` }, { key: "out", label: `Output ${compact(t.tokensOut)}`, color: "var(--chart-2)" }]} />
                  </div>
                </>
              ) : (
                <AreaTrend data={series} xKey="date" series={[{ key: metric, label: metricMeta[metric].label, color: metric === "cost" ? "var(--chart-2)" : undefined }]} format={metricMeta[metric].format} label={`${metricMeta[metric].label} over time`} />
              )}
            </SectionCard>

            <SectionCard icon={PieChart} title="Spend by provider" description={rangeLabel}>
              <Donut data={byProvider.map((p) => ({ name: p.name, value: p.cost }))} format={(v) => usd(v)} centerValue={usd(t.cost, 0)} centerLabel="Total spend" label="Spend by provider" />
              <ul className="mt-4 space-y-2 text-sm">
                {byProvider.map((p, i) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <ChartLegend series={[{ key: p.id, label: p.name, color: `var(--chart-${(i % 5) + 1})` }]} />
                    <span className="text-muted-foreground tabular">
                      {usd(p.cost, 0)} · {pct(p.share)}
                    </span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard icon={Boxes} tone="gold" title="Spend by model" description={`${rangeLabel} · top ${Math.min(8, byModel.length)}`}>
              <BarCompare data={byModel.slice(0, 8).map((m) => ({ name: m.name, cost: m.cost }))} xKey="name" horizontal series={[{ key: "cost", label: "Spend", color: "var(--chart-2)" }]} format={(v) => usd(v, 0)} height={Math.max(180, Math.min(8, byModel.length) * 38)} label="Spend by model" />
            </SectionCard>
            <div className="grid gap-6">
              <SectionCard icon={Users} title="Spend by team" description={rangeLabel}>
                <BarCompare data={byTeam.map((m) => ({ name: m.name, cost: m.cost }))} xKey="name" horizontal series={[{ key: "cost", label: "Spend" }]} format={(v) => usd(v, 0)} height={Math.max(120, byTeam.length * 40)} label="Spend by team" />
              </SectionCard>
              <SectionCard icon={Server} title="Request status distribution" description={`${rangeLabel} · error codes are an estimated split`}>
                <DistributionBar items={status} total={t.requests} format={num} />
              </SectionCard>
            </div>
          </div>

          <SectionCard
            icon={Coins}
            title="Usage breakdown"
            description={`${rangeLabel} · sortable · totals match Cost Analytics for the same filters`}
            action={
              <Button variant="outline" size="sm" onClick={exportCsv}>
                <Download /> Export CSV
              </Button>
            }
          >
            <Tabs value={dim} onValueChange={(v) => setDim(v as Dimension)}>
              <div className="relative max-w-full overflow-x-auto">
                <TabsList aria-label="Group usage by">
                  <TabsTrigger value="model">By model</TabsTrigger>
                  <TabsTrigger value="provider">By provider</TabsTrigger>
                  <TabsTrigger value="team">By team</TabsTrigger>
                  <TabsTrigger value="key">By API key</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value={dim} className="mt-4">
                <BreakdownTable key={`${dim}-${filtersSlug(filters)}`} rows={tableRows} dim={dim} columns={tableColumns} />
              </TabsContent>
            </Tabs>
          </SectionCard>
        </>
      )}
    </div>
  )
}
