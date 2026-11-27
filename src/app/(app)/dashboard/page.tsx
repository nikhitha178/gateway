"use client"

import * as React from "react"
import { Activity, Coins, PieChart, Sparkles, Timer, TrendingUp } from "lucide-react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ModelCard } from "@/components/shared/model-card"
import { AreaTrend, Donut } from "@/components/charts/charts"
import { ActiveKeys, MetricTile, Panel, PanelLink, PopularModels, ProviderHealth, RecentActivity, RecentTransactions, WalletFeature, WelcomeHero } from "@/components/dashboard/widgets"
import { useAppState } from "@/providers/app-state"
import { currentUser, models, providers, requestLogs, usageByProvider, usageDaily } from "@/lib/mock-data"
import { compact, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type Metric = "cost" | "requests" | "tokens"
const metricMeta: Record<Metric, { label: string; format: (v: number) => string; total: (v: number) => string }> = {
  cost: { label: "Spend", format: (v) => usd(v, 0), total: (v) => usd(v) },
  requests: { label: "Requests", format: (v) => compact(v), total: (v) => compact(v) },
  tokens: { label: "Tokens", format: (v) => compact(v), total: (v) => compact(v) },
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const delta = (a: number, b: number) => (b ? ((a - b) / b) * 100 : undefined)

const featured = models.filter((m) => m.featured)
const popular = [...models].sort((a, b) => b.popularity - a.popularity).slice(0, 5)
const providerTotal = sum(usageByProvider.map((p) => p.value))
const healthy = providers.filter((p) => p.status === "operational").length

export default function DashboardPage() {
  const { org, balance, keys, transactions } = useAppState()
  const [metric, setMetric] = React.useState<Metric>("cost")
  const [range, setRange] = React.useState("30")

  const days = Number(range)
  const withTokens = usageDaily.map((d) => ({ ...d, tokens: d.tokensIn + d.tokensOut }))
  const cur = withTokens.slice(-days)
  const prev = withTokens.slice(-days * 2, -days)
  const hasPrev = prev.length === cur.length

  // 30-day figures for the fixed tiles
  const month = withTokens
  const monthSpend = sum(month.map((d) => d.cost))
  const monthReq = sum(month.map((d) => d.requests))
  const errors = sum(month.map((d) => d.errors))
  const avgLatency = Math.round(sum(month.map((d) => d.latency)) / month.length)
  const firstHalf = month.slice(0, 15)
  const secondHalf = month.slice(15)
  const reqTrend = delta(sum(secondHalf.map((d) => d.requests)), sum(firstHalf.map((d) => d.requests)))
  const spendTrend = delta(sum(secondHalf.map((d) => d.cost)), sum(firstHalf.map((d) => d.cost)))
  const latTrend = delta(sum(secondHalf.map((d) => d.latency)) / secondHalf.length, sum(firstHalf.map((d) => d.latency)) / firstHalf.length)

  // chart card header: selected metric over the selected period
  const periodTotal = sum(cur.map((d) => d[metric]))
  const periodDelta = hasPrev ? delta(periodTotal, sum(prev.map((d) => d[metric]))) : undefined

  const dailyBurn = monthSpend / month.length
  const runway = Math.max(0, Math.floor(balance / (dailyBurn || 1)))
  const today = month[month.length - 1]

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Overview</h1>
      <WelcomeHero firstName={currentUser.name.split(" ")[0]} orgName={org.name} plan={org.plan} requestsToday={today.requests} healthy={healthy} total={providers.length} />

      {/* Bento: wallet feature + metric tiles + keys */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
        <WalletFeature
          className="md:row-span-2 xl:col-span-4"
          balance={balance}
          runwayDays={runway}
          spendSeries={month.map((d) => d.cost)}
          monthSpend={monthSpend}
          breakdown={[
            { label: "Top-ups (completed)", value: usd(sum(transactions.filter((t) => t.type === "top-up" && t.status === "completed").map((t) => t.amount))), positive: true },
            { label: "Credits & refunds", value: usd(sum(transactions.filter((t) => (t.type === "credit" || t.type === "refund") && t.status === "completed").map((t) => t.amount))), positive: true },
            { label: "Avg. daily burn", value: usd(dailyBurn) },
          ]}
        />
        <MetricTile className="xl:col-span-4" label="Spend this month" value={usd(monthSpend)} icon={Coins} delta={spendTrend} invert foot="vs first half of month" href="/usage" />
        <MetricTile className="xl:col-span-4" label="Total API requests" value={compact(monthReq)} icon={Activity} delta={reqTrend} foot="last 30 days" series={month.map((d) => d.requests)} href="/logs" />
        <MetricTile
          className="xl:col-span-4"
          label="Avg latency"
          value={`${avgLatency} ms`}
          icon={Timer}
          tone={avgLatency > 600 ? "warning" : "navy"}
          delta={latTrend}
          invert
          foot={`${pct((errors / monthReq) * 100, 2)} error rate`}
          series={month.map((d) => d.latency)}
          href="/usage"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Request success rate</span>
              <span className="font-semibold text-success tabular">{pct(100 - (errors / monthReq) * 100, 2)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-danger-soft" role="img" aria-label={`${pct(100 - (errors / monthReq) * 100, 2)} of requests succeeded`}>
              <div className="h-full rounded-full bg-success" style={{ width: `${100 - (errors / monthReq) * 100}%` }} />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="tabular">{compact(monthReq - errors)} succeeded</span>
              <span className="tabular">{compact(errors)} failed</span>
            </div>
          </div>
        </MetricTile>
        <ActiveKeys className="md:col-span-2 xl:col-span-4" keys={keys} />
      </div>

      {/* Usage analytics + donut */}
      <div className="grid gap-4 xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Usage analytics"
          icon={TrendingUp}
          description={
            <span className="inline-flex flex-wrap items-center gap-x-2">
              <span>
                {metricMeta[metric].label} · last {days} days:
              </span>
              <span className="font-semibold text-foreground tabular">{metricMeta[metric].total(periodTotal)}</span>
              {periodDelta !== undefined && (
                <span className={cn("rounded-md px-1.5 text-xs font-medium tabular", (metric === "cost" ? periodDelta <= 0 : periodDelta >= 0) ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                  {periodDelta >= 0 ? "+" : "−"}
                  {Math.abs(periodDelta).toFixed(1)}% vs prior {days}d
                </span>
              )}
            </span>
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Tabs value={metric} onValueChange={(v) => setMetric(v as Metric)}>
                <TabsList aria-label="Chart metric">
                  <TabsTrigger value="cost">Cost</TabsTrigger>
                  <TabsTrigger value="requests">Requests</TabsTrigger>
                  <TabsTrigger value="tokens">Tokens</TabsTrigger>
                </TabsList>
              </Tabs>
              <Select value={range} onValueChange={setRange}>
                <SelectTrigger size="sm" className="w-28" aria-label="Date range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="14">14 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        >
          <AreaTrend data={cur} xKey="date" series={[{ key: metric, label: metricMeta[metric].label }]} format={metricMeta[metric].format} label={`${metricMeta[metric].label} trend, last ${days} days`} height={290} />
        </Panel>

        <Panel className="xl:col-span-4" title="Spend by provider" description="Month to date" icon={PieChart} action={<PanelLink href="/usage">Details</PanelLink>}>
          <Donut data={usageByProvider} format={(v) => usd(v)} centerValue={usd(providerTotal, 0)} centerLabel="Total spend" label="Spend by provider" height={200} />
          <ul className="mt-5 space-y-2.5 text-sm">
            {usageByProvider.map((p, i) => {
              const share = (p.value / providerTotal) * 100
              return (
                <li key={p.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular">
                      {usd(p.value, 0)} · {pct(share)}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      {/* Activity row */}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <RecentActivity className="xl:col-span-5" logs={requestLogs} />
        <RecentTransactions className="xl:col-span-4" items={transactions} />
        <ProviderHealth className="lg:col-span-2 xl:col-span-3" providers={providers} />
      </div>

      <PopularModels items={popular} />

      <section className="space-y-4" aria-labelledby="featured-heading">
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-icon-gold" strokeWidth={1.75} aria-hidden />
            <h2 id="featured-heading" className="text-[15px] font-semibold tracking-tight">
              Featured models
            </h2>
            <span className="hidden text-sm text-muted-foreground sm:inline">· Hand-picked for quality, speed and value</span>
          </div>
          <PanelLink href="/marketplace">Browse all</PanelLink>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {featured.map((m) => (
            <ModelCard key={m.id} model={m} />
          ))}
        </div>
      </section>
    </div>
  )
}
