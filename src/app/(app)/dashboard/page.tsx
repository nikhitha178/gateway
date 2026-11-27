"use client"

import * as React from "react"
import Link from "next/link"
import { Activity, BarChart3, CircleCheck, Coins, KeyRound, PieChart, Sparkles, Timer, TriangleAlert, Users, Zap } from "lucide-react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { AreaTrend, BarCompare, Donut } from "@/components/charts/charts"
import {
  BudgetBar,
  CompactStat,
  FallbackActivity,
  HeadlineMetric,
  ModelAvailability,
  Panel,
  PanelLink,
  ProviderHealth,
  QuickActions,
  RecentActivity,
  RecentFailures,
  RoutingActivity,
  ShareBars,
  WalletFeature,
  WelcomeHero,
} from "@/components/dashboard/widgets"
import { useAppState } from "@/providers/app-state"
import { currentUser, providers } from "@/lib/mock-data"
import { requestLogs, unsettledToday } from "@/lib/gateway-data"
import { RANGES, RANGE_OPTIONS, dailySeries, filterFacts, groupBy, periodDelta, rangeAgo, rangeCaption, totals, type RangeKey } from "@/lib/analytics"
import { compact, num, pct, usd } from "@/lib/format"

type Metric = "cost" | "requests" | "tokens"
const metricMeta: Record<Metric, { label: string; format: (v: number) => string; total: (v: number) => string }> = {
  cost: { label: "Spend", format: (v) => usd(v, 0), total: (v) => usd(v) },
  requests: { label: "Requests", format: (v) => compact(v), total: (v) => num(v) },
  tokens: { label: "Tokens", format: (v) => compact(v), total: (v) => compact(v) },
}

const healthyProviders = providers.filter((p) => p.status === "operational").length

export default function DashboardPage() {
  const { org, balance, keys, teams, routes, deployments } = useAppState()
  const [range, setRange] = React.useState<RangeKey>("mtd")
  const [metric, setMetric] = React.useState<Metric>("cost")

  const r = RANGES[range]
  const facts = React.useMemo(() => filterFacts({ range }), [range])
  const t = React.useMemo(() => totals(facts), [facts])
  // A single-day range has no trend to draw, so the chart shows the last 7 days for context.
  const series = React.useMemo(() => {
    const w = range === "today" ? rangeAgo("7d") : rangeAgo(range)
    return dailySeries(filterFacts({ window: w }), w)
  }, [range])
  const walletSeries = React.useMemo(() => dailySeries(filterFacts({ range: "30d" }), rangeAgo("30d")).map((d) => d.cost), [])
  const today = React.useMemo(() => totals(filterFacts({ range: "today" })), [])
  const last7 = React.useMemo(() => totals(filterFacts({ range: "7d" })), [])
  const mtdFacts = React.useMemo(() => filterFacts({ range: "mtd" }), [])

  const spendDelta = periodDelta(range, (x) => x.cost)
  const reqDelta = periodDelta(range, (x) => x.requests)
  const deltaCaption = spendDelta !== undefined ? `vs previous ${r.days} days` : r.label

  const byProvider = groupBy(facts, "provider")
  const donutData = byProvider.length > 5 ? [...byProvider.slice(0, 4).map((p) => ({ name: p.name, value: p.cost })), { name: "Other", value: byProvider.slice(4).reduce((s, p) => s + p.cost, 0) }] : byProvider.map((p) => ({ name: p.name, value: p.cost }))
  const byModel = groupBy(facts, "model").slice(0, 6)
  const byTeam = groupBy(facts, "team")
  const byTeamMtd = new Map(groupBy(mtdFacts, "team").map((g) => [g.id, g.cost]))
  const byKey = groupBy(facts, "key").slice(0, 6)
  const byKeyMtd = new Map(groupBy(mtdFacts, "key").map((g) => [g.id, g.cost]))

  const activeKeys = keys.filter((k) => k.status === "active")
  const runway = Math.max(0, Math.floor(balance / ((last7.cost / 7) || 1)))
  const rangeLabel = `${r.label} · ${rangeCaption(range)}`

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Overview</h1>

      <div className="space-y-4">
        <WelcomeHero firstName={currentUser.name.split(" ")[0]} orgName={org.name} plan={org.plan} requestsToday={today.requests} healthy={healthyProviders} total={providers.length} />
        <QuickActions />
      </div>

      {/* ---------------- summary ---------------- */}
      <section aria-labelledby="summary-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="summary-heading" className="text-lg font-semibold tracking-tight">
              Gateway summary
            </h2>
            <p className="text-sm text-muted-foreground">{rangeLabel} · all keys and teams</p>
          </div>
          <Select value={range} onValueChange={(v) => setRange(v as RangeKey)}>
            <SelectTrigger className="w-44 bg-card" aria-label="Date range for summary and analytics">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* primary row */}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <HeadlineMetric label={`Total spend · ${r.short}`} value={usd(t.cost)} icon={Coins} delta={spendDelta} invert caption={deltaCaption} series={series.map((d) => d.cost)} href="/costs" />
          <HeadlineMetric label={`Total requests · ${r.short}`} value={compact(t.requests)} icon={Activity} delta={reqDelta} caption={deltaCaption} series={series.map((d) => d.requests)} href="/usage" />
          <WalletFeature className="md:col-span-2 xl:col-span-1" balance={balance} runwayDays={runway} unsettled={unsettledToday} spendSeries={walletSeries} />
        </div>

        {/* secondary row */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <CompactStat label={`Total tokens · ${r.short}`} value={compact(t.tokens)} icon={Zap} foot={`${compact(t.tokensIn)} in · ${compact(t.tokensOut)} out`} href="/usage" />
          <CompactStat label="Successful requests" value={compact(t.successes)} icon={CircleCheck} tone="success" foot={`${pct(t.successRate, 2)} success rate`} href="/logs" />
          <CompactStat label="Error rate" value={pct(t.errorRate, 2)} icon={TriangleAlert} tone={t.errorRate > 1 ? "danger" : t.errorRate > 0.5 ? "warning" : "success"} foot={`${compact(t.errors)} failed`} href="/latency" />
          <CompactStat label="Avg latency" value={`${t.latency} ms`} icon={Timer} foot={`TTFT ${t.ttft} ms`} href="/latency" />
          <CompactStat label="Active API keys" value={String(activeKeys.length)} icon={KeyRound} foot={`${keys.length - activeKeys.length} revoked or expired`} href="/api-keys" />
        </div>
      </section>

      {/* ---------------- analytics ---------------- */}
      <section aria-label="Analytics" className="grid gap-4 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Traffic & spend"
          icon={BarChart3}
          description={
            <>
              {metricMeta[metric].label} · {r.label}: <span className="font-semibold text-foreground tabular">{metricMeta[metric].total(t[metric])}</span>
              {range === "today" && <span> · chart shows the last 7 days for context</span>}
            </>
          }
          action={
            <Tabs value={metric} onValueChange={(v) => setMetric(v as Metric)}>
              <TabsList aria-label="Chart metric">
                <TabsTrigger value="cost">Spend</TabsTrigger>
                <TabsTrigger value="requests">Requests</TabsTrigger>
                <TabsTrigger value="tokens">Tokens</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        >
          <AreaTrend data={series} xKey="date" series={[{ key: metric, label: metricMeta[metric].label }]} format={metricMeta[metric].format} label={`${metricMeta[metric].label} per day`} height={280} />
        </Panel>

        <Panel className="xl:col-span-4" title="Spend by provider" description={r.label} icon={PieChart} action={<PanelLink href="/costs">Costs</PanelLink>}>
          <Donut data={donutData} format={(v) => usd(v)} centerValue={usd(t.cost, 0)} centerLabel="Total spend" label="Spend by provider" height={190} />
          <ul className="mt-5 space-y-2 text-sm">
            {donutData.map((p, i) => (
              <li key={p.name} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} />
                  <span className="truncate">{p.name}</span>
                </span>
                <span className="shrink-0 text-muted-foreground tabular">
                  {usd(p.value, 0)} · {pct(t.cost ? (p.value / t.cost) * 100 : 0)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="xl:col-span-5" title="Spend by model" description={`Top 6 · ${r.label}`} icon={Sparkles} tone="gold" action={<PanelLink href="/costs">Details</PanelLink>}>
          <BarCompare data={byModel.map((m) => ({ name: m.name, cost: m.cost }))} xKey="name" series={[{ key: "cost", label: "Spend", color: "var(--chart-2)" }]} horizontal format={(v) => usd(v, 0)} height={260} label="Spend by model" />
        </Panel>

        <Panel className="xl:col-span-3" title="Spend by team" description={r.label} icon={Users} action={<PanelLink href="/teams">Teams</PanelLink>}>
          <ShareBars
            rows={byTeam.map((g) => {
              const team = teams.items.find((x) => x.id === g.id)
              return {
                id: g.id,
                label: g.name,
                value: g.cost,
                href: "/teams",
                sub: team ? <BudgetBar spend={byTeamMtd.get(g.id) ?? 0} budget={team.monthlyBudget} label={`${g.name} monthly budget used`} /> : undefined,
              }
            })}
          />
          <p className="mt-3 text-[11px] text-muted-foreground">Bars: budget used month to date.</p>
        </Panel>

        <Panel className="xl:col-span-4" title="Top API keys" description={r.label} icon={KeyRound} action={<PanelLink href="/api-keys">Keys</PanelLink>}>
          <DataTable minWidth={360}>
            <thead>
              <tr>
                <Th>Key</Th>
                <Th align="right">Spend</Th>
                <Th className="w-28">Budget · MTD</Th>
              </tr>
            </thead>
            <tbody>
              {byKey.map((g) => {
                const key = keys.find((k) => k.id === g.id)
                const team = teams.items.find((x) => x.id === key?.teamId)
                return (
                  <Tr key={g.id}>
                    <Td>
                      <div className="font-mono text-xs font-medium">{g.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {team?.name ?? "—"} · {compact(g.requests)} req
                      </div>
                    </Td>
                    <Td align="right" className="font-medium">
                      {usd(g.cost, 0)}
                    </Td>
                    <Td>
                      <BudgetBar spend={byKeyMtd.get(g.id) ?? 0} budget={key?.budget ?? null} label={`${g.name} budget used`} />
                    </Td>
                  </Tr>
                )
              })}
            </tbody>
          </DataTable>
        </Panel>
      </section>

      {/* ---------------- gateway monitoring ---------------- */}
      <section aria-labelledby="monitoring-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="monitoring-heading" className="text-lg font-semibold tracking-tight">
              Gateway monitoring
            </h2>
            <p className="text-sm text-muted-foreground">Simulated provider status, deployments, routing and recent traffic.</p>
          </div>
          <Link href="/latency" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            Latency &amp; errors →
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          <ProviderHealth providers={providers} />
          <ModelAvailability deployments={deployments.items} />
          <RoutingActivity routes={routes.items} logs={requestLogs} />
          <FallbackActivity fallbacks={t.fallbacks} requests={t.requests} rangeLabel={r.label} logs={requestLogs} />
          <RecentFailures logs={requestLogs} />
          <RecentActivity logs={requestLogs} />
        </div>
      </section>
    </div>
  )
}
