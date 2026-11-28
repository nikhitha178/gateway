"use client"

import * as React from "react"
import { Activity, BarChart3, CircleCheck, Coins, KeyRound, PieChart, Timer } from "lucide-react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AreaTrend, Donut } from "@/components/charts/charts"
import { CompactStat, HeadlineMetric, Panel, PanelLink, RecentActivity, RecentTransactions, WalletFeature, WelcomeHeader } from "@/components/dashboard/widgets"
import { PlatformScope } from "@/components/dashboard/platform-scope"
import { useAppState } from "@/providers/app-state"
import { currentUser } from "@/lib/mock-data"
import { requestLogs, unsettledToday } from "@/lib/gateway-data"
import { RANGES, RANGE_OPTIONS, dailySeries, filterFacts, groupBy, periodDelta, rangeAgo, rangeCaption, totals, type RangeKey } from "@/lib/analytics"
import { compact, num, pct, usd } from "@/lib/format"

type Metric = "cost" | "requests" | "tokens"
const metricMeta: Record<Metric, { label: string; format: (v: number) => string; total: (v: number) => string }> = {
  cost: { label: "Spend", format: (v) => usd(v, 0), total: (v) => usd(v) },
  requests: { label: "Requests", format: (v) => compact(v), total: (v) => num(v) },
  tokens: { label: "Tokens", format: (v) => compact(v), total: (v) => compact(v) },
}

export default function DashboardPage() {
  const { org, balance, keys, transactions, providers, isAdmin } = useAppState()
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
  const last7 = React.useMemo(() => totals(filterFacts({ range: "7d" })), [])

  const spendDelta = periodDelta(range, (x) => x.cost)
  const reqDelta = periodDelta(range, (x) => x.requests)
  const deltaCaption = spendDelta !== undefined ? `vs previous ${r.days} days` : rangeCaption(range)

  // Provider breakdown uses the SAME facts as the spend tile, so the slices sum to the total.
  const byProvider = groupBy(facts, "provider")
  const donutData = byProvider.length > 5 ? [...byProvider.slice(0, 4).map((p) => ({ name: p.name, value: p.cost })), { name: "Other", value: byProvider.slice(4).reduce((s, p) => s + p.cost, 0) }] : byProvider.map((p) => ({ name: p.name, value: p.cost }))

  const activeKeys = keys.filter((k) => k.status === "active")
  const available = providers.items.filter((p) => p.enabled && p.status !== "outage").length
  const runway = Math.max(0, Math.floor(balance / (last7.cost / 7 || 1)))

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Overview</h1>

      <WelcomeHeader firstName={currentUser.name.split(" ")[0]} orgName={org.name} available={available} totalProviders={providers.items.length} />

      {/* ---------------- platform scope ---------------- */}
      <PlatformScope showAdmin={isAdmin} />

      {/* ---------------- summary ---------------- */}
      <section aria-labelledby="summary-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="summary-heading" className="text-lg font-semibold tracking-tight">
              Summary
            </h2>
            <p className="text-sm text-muted-foreground">
              {r.label} · {rangeCaption(range)}
            </p>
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

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <HeadlineMetric label={`Total spend · ${r.short}`} value={usd(t.cost)} icon={Coins} delta={spendDelta} invert caption={deltaCaption} series={series.map((d) => d.cost)} href="/usage" />
          <HeadlineMetric label={`Total API requests · ${r.short}`} value={compact(t.requests)} icon={Activity} delta={reqDelta} caption={deltaCaption} series={series.map((d) => d.requests)} href="/usage" />
          <WalletFeature className="md:col-span-2 xl:col-span-1 xl:row-span-2" balance={balance} runwayDays={runway} unsettled={unsettledToday} spendSeries={walletSeries} />
          <div className="grid gap-3 sm:grid-cols-3 md:col-span-2">
            <CompactStat label={`Success rate · ${r.short}`} value={pct(t.successRate, 2)} icon={CircleCheck} tone="success" foot={`${compact(t.errors)} failed of ${compact(t.requests)}`} href="/logs" />
            <CompactStat label={`Avg latency · ${r.short}`} value={`${t.latency} ms`} icon={Timer} foot={`Time to first token ${t.ttft} ms`} href="/logs" />
            <CompactStat label="Active API keys" value={String(activeKeys.length)} icon={KeyRound} foot={`${keys.length - activeKeys.length} revoked or expired`} href="/api-keys" />
          </div>
        </div>
      </section>

      {/* ---------------- usage analytics ---------------- */}
      <section aria-label="Usage analytics" className="grid gap-4 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Usage analytics"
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
          <AreaTrend data={series} xKey="date" series={[{ key: metric, label: metricMeta[metric].label }]} format={metricMeta[metric].format} label={`${metricMeta[metric].label} per day`} height={370} />
        </Panel>

        <Panel className="xl:col-span-4" title="Spend by provider" description={`${r.label} · same period as total spend`} icon={PieChart} action={<PanelLink href="/usage">Usage</PanelLink>}>
          <Donut data={donutData} format={(v) => usd(v)} centerValue={usd(t.cost, 0)} centerLabel="Total spend" label="Spend by provider" height={190} />
          <ul className="mt-5 space-y-2 text-sm">
            {donutData.map((p, i) => (
              <li key={p.name} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} />
                  <span className="truncate">{p.name}</span>
                </span>
                <span className="shrink-0 text-muted-foreground tabular">
                  {usd(p.value)} · {pct(t.cost ? (p.value / t.cost) * 100 : 0)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      {/* ---------------- recent activity ---------------- */}
      <section aria-label="Recent activity" className="grid gap-4 lg:grid-cols-2">
        <RecentActivity logs={requestLogs} />
        <RecentTransactions items={transactions} />
      </section>
    </div>
  )
}
