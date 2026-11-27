"use client"

import * as React from "react"
import Link from "next/link"
import { Activity, ArrowRight, Boxes, Gauge, OctagonX, Server, Timer, TimerOff, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { BarCompare, ChartLegend, LineTrend } from "@/components/charts/charts"
import { FilterBar, useObsFilters } from "@/components/observability/filter-bar"
import { CompactMetric, PERCENTILE_FACTORS, PrimaryMetric, deltaFor, noDeltaReason, percentiles, statusDistribution } from "@/components/observability/metrics"
import { RANGES, dailySeries, filterFacts, groupBy, rangeAgo, totals } from "@/lib/analytics"
import { requestLogs } from "@/lib/gateway-data"
import { modelById, providerById } from "@/lib/mock-data"
import { dateTimeFmt, num, pct } from "@/lib/format"
import { cn } from "@/lib/utils"

const percentileNote = `P50/P95/P99 are estimated from request-weighted averages (×${PERCENTILE_FACTORS.p50} / ×${PERCENTILE_FACTORS.p95} / ×${PERCENTILE_FACTORS.p99}); the demo dataset stores aggregates, not per-request timings.`

export default function LatencyPage() {
  const { filters, set, reset, factFilter } = useObsFilters({ range: "7d" })
  const facts = React.useMemo(() => filterFacts(factFilter), [factFilter.range, factFilter.modelId, factFilter.providerId, factFilter.teamId, factFilter.keyId, factFilter.orgId]) // eslint-disable-line react-hooks/exhaustive-deps
  const t = totals(facts)
  const p = percentiles(t.latency)
  const rangeLabel = RANGES[filters.range].label
  const series = dailySeries(facts, rangeAgo(filters.range)).map((d) => ({ ...d, p95: percentiles(d.latency).p95, errorPct: +d.errorRate.toFixed(3) }))
  const status = statusDistribution(t).filter((s) => s.key !== "success")
  const byModel = groupBy(facts, "model").map((m) => ({ ...m, p95: percentiles(m.latency).p95 }))
  const byProvider = groupBy(facts, "provider")
  const modelSort = useSort(byModel, "latency")
  const provSort = useSort(byProvider, "errorRate")
  const failed = requestLogs
    .filter((l) => l.status !== 200)
    .filter((l) => (!filters.modelId || l.model === filters.modelId) && (!filters.providerId || l.providerId === filters.providerId) && (!filters.teamId || l.teamId === filters.teamId) && (!filters.keyId || l.keyId === filters.keyId))
    .slice(0, 8)
  const noDelta = noDeltaReason(filters.range)

  return (
    <div className="space-y-6">
      <PageHeader title="Latency & Errors" description="Response times, error rates and failure modes across models and providers." />
      <FilterBar filters={filters} set={set} reset={reset} />

      {t.requests === 0 ? (
        <EmptyState icon={Activity} title="No traffic for these filters" description="Try a wider date range or remove a filter." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <PrimaryMetric label="Average latency" value={`${num(t.latency)} ms`} icon={Timer} delta={deltaFor(filters.range, factFilter, (x) => x.latency)} invert note={noDelta} series={series.map((s) => s.latency)} />
            <PrimaryMetric label="Error rate" value={pct(t.errorRate, 2)} icon={TriangleAlert} tone={t.errorRate > 1 ? "danger" : "warning"} delta={deltaFor(filters.range, factFilter, (x) => x.errorRate)} invert note={noDelta} series={series.map((s) => s.errorRate)} sparkColor="var(--danger)" />
            <PrimaryMetric label="Failed requests" value={num(t.errors)} icon={OctagonX} tone="danger" delta={deltaFor(filters.range, factFilter, (x) => x.errors)} invert note={noDelta} series={series.map((s) => s.errors)} sparkColor="var(--danger)" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <CompactMetric label="P50 latency" value={`${num(p.p50)} ms`} icon={Gauge} hint="Estimated" info={percentileNote} />
            <CompactMetric label="P95 latency" value={`${num(p.p95)} ms`} icon={Gauge} tone="warning" hint="Estimated" info={percentileNote} />
            <CompactMetric label="P99 latency" value={`${num(p.p99)} ms`} icon={Gauge} tone="danger" hint="Estimated" info={percentileNote} />
            <CompactMetric label="Timeouts" value={num(t.timeouts)} icon={TimerOff} tone="warning" hint={`${pct(t.errors ? (t.timeouts / t.errors) * 100 : 0)} of failures`} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard icon={Timer} title="Latency over time" description={`${rangeLabel} · average and estimated P95`}>
              <LineTrend data={series} xKey="date" series={[{ key: "latency", label: "Average" }, { key: "p95", label: "P95 (est.)", color: "var(--chart-2)" }]} format={(v) => `${num(v)} ms`} label="Latency over time" />
              <div className="mt-3">
                <ChartLegend series={[{ key: "a", label: "Average" }, { key: "p", label: "P95 (estimated)", color: "var(--chart-2)" }]} />
              </div>
            </SectionCard>
            <SectionCard icon={TriangleAlert} tone="danger" title="Error rate over time" description={`${rangeLabel} · failed requests as % of total`}>
              <LineTrend data={series} xKey="date" series={[{ key: "errorPct", label: "Error rate", color: "var(--danger)" }]} format={(v) => `${v.toFixed(2)}%`} label="Error rate over time" />
              {byProvider.some((x) => x.id === "google") && <p className="mt-3 text-xs text-muted-foreground">Google has been degraded for the last 4 days in the demo scenario, which lifts recent error rates.</p>}
            </SectionCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard icon={OctagonX} tone="danger" title="Status code distribution" description={`${rangeLabel} · failures only · estimated split`}>
              {status.every((s) => s.value === 0) ? (
                <EmptyState icon={TriangleAlert} tone="success" title="No failed requests" />
              ) : (
                <BarCompare data={status.map((s) => ({ name: s.label, count: s.value }))} xKey="name" horizontal series={[{ key: "count", label: "Requests", color: "var(--danger)" }]} format={(v) => num(v)} height={220} label="Status code distribution" />
              )}
            </SectionCard>

            <SectionCard
              className="xl:col-span-2"
              icon={TriangleAlert}
              title="Recent failed requests"
              description="From the recent request sample · last 24h"
              action={
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/logs">
                    All logs <ArrowRight />
                  </Link>
                </Button>
              }
            >
              {failed.length === 0 ? (
                <EmptyState icon={TriangleAlert} tone="success" title="No failures in the recent sample" description="Nothing matched the current model, provider, team or key filters." />
              ) : (
                <ul className="divide-y">
                  {failed.map((l) => (
                    <li key={l.id}>
                      <Link href={`/logs?request=${l.id}`} className="flex items-center gap-3 py-2.5 transition-colors hover:bg-surface/60">
                        <ProviderAvatar providerId={l.providerId} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{modelById(l.model)?.name}</p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {l.id} · {l.keyName} · {dateTimeFmt(l.time)}
                          </p>
                        </div>
                        <span className="hidden text-xs text-muted-foreground tabular sm:inline">{num(l.latency)} ms</span>
                        <StatusBadge status={String(l.status)}>{l.status}</StatusBadge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <SectionCard icon={Boxes} tone="gold" title="Latency by model" description={`${rangeLabel} · sortable`}>
            <DataTable minWidth={720}>
              <thead>
                <tr>
                  <Th>
                    <SortHeader label="Model" {...modelSort.headerProps("name")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Requests" align="right" {...modelSort.headerProps("requests")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Avg latency" align="right" {...modelSort.headerProps("latency")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="P95 (est.)" align="right" {...modelSort.headerProps("p95")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="TTFT" align="right" {...modelSort.headerProps("ttft")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Error rate" align="right" {...modelSort.headerProps("errorRate")} />
                  </Th>
                </tr>
              </thead>
              <tbody>
                {modelSort.sorted.map((m) => (
                  <Tr key={m.id}>
                    <Td className="font-medium">
                      <span className="flex items-center gap-2">
                        <ProviderAvatar providerId={modelById(m.id)!.providerId} size="sm" />
                        {m.name}
                      </span>
                    </Td>
                    <Td align="right">{num(m.requests)}</Td>
                    <Td align="right" className={cn(m.latency > 1000 && "text-warning")}>{num(m.latency)} ms</Td>
                    <Td align="right">{num(m.p95)} ms</Td>
                    <Td align="right">{num(m.ttft)} ms</Td>
                    <Td align="right" className={cn(m.errorRate > 1 && "font-medium text-danger")}>{pct(m.errorRate, 2)}</Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </SectionCard>

          <SectionCard icon={Server} title="Errors by provider" description={`${rangeLabel} · health status is simulated`}>
            <DataTable minWidth={760}>
              <thead>
                <tr>
                  <Th>
                    <SortHeader label="Provider" {...provSort.headerProps("name")} />
                  </Th>
                  <Th>Health</Th>
                  <Th align="right">
                    <SortHeader label="Requests" align="right" {...provSort.headerProps("requests")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Errors" align="right" {...provSort.headerProps("errors")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Error rate" align="right" {...provSort.headerProps("errorRate")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Timeouts" align="right" {...provSort.headerProps("timeouts")} />
                  </Th>
                  <Th align="right">
                    <SortHeader label="Fallbacks" align="right" {...provSort.headerProps("fallbacks")} />
                  </Th>
                </tr>
              </thead>
              <tbody>
                {provSort.sorted.map((r) => {
                  const prov = providerById(r.id)
                  return (
                    <Tr key={r.id} className={cn(prov.status !== "operational" && "bg-warning-soft/30")}>
                      <Td className="font-medium">
                        <span className="flex items-center gap-2">
                          <ProviderAvatar providerId={r.id} size="sm" />
                          {r.name}
                        </span>
                      </Td>
                      <Td>
                        <StatusBadge status={prov.status} />
                      </Td>
                      <Td align="right">{num(r.requests)}</Td>
                      <Td align="right">{num(r.errors)}</Td>
                      <Td align="right" className={cn(r.errorRate > 1 && "font-medium text-danger")}>{pct(r.errorRate, 2)}</Td>
                      <Td align="right">{num(r.timeouts)}</Td>
                      <Td align="right">{num(r.fallbacks)}</Td>
                    </Tr>
                  )
                })}
              </tbody>
            </DataTable>
          </SectionCard>
        </>
      )}
    </div>
  )
}
