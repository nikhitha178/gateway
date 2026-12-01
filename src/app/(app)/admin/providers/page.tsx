"use client"

import * as React from "react"
import { Activity, BarChart3, CircleDollarSign, Power, Server, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { ChartLegend, LineTrend } from "@/components/charts/charts"
import { CircuitIndicator, HealthBars, healthHistory } from "@/components/gateway/provider-health"
import { ProviderSheet, type ProviderState } from "@/components/gateway/provider-sheet"
import { FilterSelect, MiniStat, SimulatedNote } from "@/components/gateway/shared"
import { useAppState } from "@/providers/app-state"
import { dailySeries, filterFacts, groupBy, rangeAgo, totals } from "@/lib/analytics"
import { models, providers as seed, type CircuitState } from "@/lib/mock-data"
import { compact, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

// 30-day usage per provider, computed once from the shared usage dataset
const facts30 = filterFacts({ range: "30d" })
const byProvider = new Map(groupBy(facts30, "provider").map((g) => [g.id, g]))
const total30 = totals(facts30)
const trafficProviders = seed.filter((p) => byProvider.has(p.id))
const chartRows = (() => {
  const per = trafficProviders.map((p) => ({ id: p.id, series: dailySeries(filterFacts({ range: "30d", providerId: p.id }), rangeAgo("30d")) }))
  return per[0].series.map((d, i) => {
    const row: Record<string, string | number> = { date: d.date }
    per.forEach((p) => {
      row[`${p.id}_lat`] = p.series[i].latency
      row[`${p.id}_err`] = +p.series[i].errorRate.toFixed(2)
    })
    return row
  })
})()

export default function ProvidersPage() {
  // Provider config lives in shared app state so toggles persist across pages.
  const { audit, providers: providerStore } = useAppState()
  const list = providerStore.items
  const [confirmOff, setConfirmOff] = React.useState<ProviderState | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [tab, setTab] = React.useState("overview")
  const [metric, setMetric] = React.useState("lat")

  const update = (id: string, patch: Partial<ProviderState>) => providerStore.update(id, patch)
  const setEnabled = (p: ProviderState, enabled: boolean) => {
    update(p.id, enabled ? { enabled, status: p.circuit === "open" ? "degraded" : "operational", circuit: p.circuit === "open" ? "half-open" : p.circuit } : { enabled, circuit: "open" })
    audit({ action: enabled ? "Provider enabled" : "Provider disabled", resource: p.name, description: enabled ? "Provider re-enabled (simulated)." : "Kill switch engaged (simulated).", category: "provider" })
    if (enabled) toast.success(`${p.name} enabled`, { description: "Simulated — requests may route to this provider again." })
    else toast.warning(`${p.name} disabled`, { description: "Simulated kill switch — its models show as unavailable." })
  }
  const open = (id: string, t = "overview") => {
    setTab(t)
    setOpenId(id)
  }
  const selected = list.find((p) => p.id === openId) ?? null

  const enabledCount = list.filter((p) => p.enabled).length
  const operational = list.filter((p) => p.enabled && p.status === "operational").length
  const openCircuits = list.filter((p) => p.circuit !== "closed").length

  return (
    <div className="space-y-8">
      <PageHeader
        title="Providers"
        description="AI providers behind the Peafox marketplace — model availability, usage and provider controls."
        actions={<SimulatedNote>Simulated health · no live provider connections</SimulatedNote>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Operational" value={`${operational} / ${list.length}`} icon={Server} hint={`${enabledCount} enabled · simulated status`} />
        <StatCard label="Requests · 30d" value={compact(total30.requests)} icon={BarChart3} hint={`${trafficProviders.length} providers served traffic`} />
        <StatCard label="Provider spend · 30d" value={usd(total30.cost, 0)} icon={CircleDollarSign} hint="Customer-facing cost" />
        <StatCard label="Circuits not closed" value={openCircuits} icon={Zap} hint="Half-open or open" />
      </div>

      <SectionCard
        title={metric === "lat" ? "Average latency per day" : "Error rate per day"}
        description="Last 30 days · providers with traffic"
        icon={Activity}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <ChartLegend series={trafficProviders.map((p, i) => ({ key: p.id, label: p.name, color: `var(--chart-${(i % 5) + 1})` }))} />
            <FilterSelect value={metric} onChange={setMetric} label="Metric" options={[{ value: "lat", label: "Avg latency" }, { value: "err", label: "Error rate" }]} />
          </div>
        }
      >
        <LineTrend
          data={chartRows}
          xKey="date"
          series={trafficProviders.map((p, i) => ({ key: `${p.id}_${metric}`, label: p.name, color: `var(--chart-${(i % 5) + 1})` }))}
          format={metric === "lat" ? (v) => `${v} ms` : (v) => `${v}%`}
          label={metric === "lat" ? "Average latency per provider, last 30 days" : "Error rate per provider, last 30 days"}
          height={280}
        />
      </SectionCard>

      <section aria-label="Providers" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => {
          const u = byProvider.get(p.id)
          const modelCount = models.filter((m) => m.providerId === p.id).length
          return (
            <article key={p.id} className={cn("relative flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift", !p.enabled && "border-danger/40")}>
              <div className="flex items-start gap-3">
                <ProviderAvatar providerId={p.id} muted />
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold tracking-tight">
                    <button type="button" onClick={() => open(p.id)} className="text-left after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none">
                      {p.name}
                    </button>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {p.region} · {modelCount} {modelCount === 1 ? "model" : "models"} in marketplace
                  </p>
                </div>
                {/* healthy = neutral badge; only problems are coloured */}
                <StatusBadge status={p.enabled ? p.status : "outage"} tone={p.enabled && p.status === "operational" ? "neutral" : undefined}>
                  {p.enabled ? undefined : "Disabled"}
                </StatusBadge>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <MiniStat label="Requests" value={u ? compact(u.requests) : "—"} />
                <MiniStat label="Spend" value={u ? usd(u.cost, 0) : "—"} />
                <MiniStat label="Avg latency" value={u ? `${u.latency} ms` : "—"} />
                <MiniStat label="Errors" value={u ? pct(u.errorRate, 2) : "—"} tone={u && u.errorRate > p.thresholdError ? "danger" : u && u.errorRate > 1 ? "warning" : undefined} />
              </dl>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>14-day health · simulated</span>
                  <span className="tabular">{pct(p.uptime, 2)} uptime</span>
                </div>
                <HealthBars history={healthHistory(p)} compact />
              </div>
              <p className="-mt-1 text-[11px] text-muted-foreground">Usage figures: last 30 days</p>
              <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <CircuitIndicator state={p.circuit} />
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => open(p.id, "models")}>Models</Button>
                  <Button variant="ghost" size="sm" onClick={() => open(p.id, "usage")}>Usage</Button>
                  <label className="ml-1 flex items-center gap-2 text-xs font-medium">
                    <span className={cn("sr-only sm:not-sr-only", !p.enabled && "text-danger")}>{p.enabled ? "Enabled" : "Disabled"}</span>
                    <Switch checked={p.enabled} aria-label={`${p.enabled ? "Disable" : "Enable"} ${p.name}`} onCheckedChange={(v) => (v ? setEnabled(p, true) : setConfirmOff(p))} />
                  </label>
                </div>
              </div>
            </article>
          )
        })}
      </section>

      <AlertDialog open={!!confirmOff} onOpenChange={(o) => !o && setConfirmOff(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable {confirmOff?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              In this demo, disabling a provider simulates a kill switch: its models are shown as unavailable and new requests to them would be rejected until you re-enable it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (confirmOff) setEnabled(confirmOff, false)
                setConfirmOff(null)
              }}
            >
              <Power /> Disable provider
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProviderSheet
        provider={selected}
        tab={tab}
        onTab={setTab}
        onClose={() => setOpenId(null)}
        onCircuit={(state: CircuitState) => {
          if (!selected) return
          update(selected.id, { circuit: state })
          audit({ action: state === "open" ? "Circuit breaker forced open" : "Circuit breaker reset", resource: selected.name, description: "Manual override (simulated).", category: "provider" })
          toast(state === "open" ? `Circuit forced open for ${selected.name}` : `Circuit reset to closed for ${selected.name}`)
        }}
        onSaveSettings={(patch) => {
          if (!selected) return
          update(selected.id, patch)
          audit({ action: "Provider settings updated", resource: selected.name, description: `Timeout ${patch.timeoutMs} ms · ${patch.maxRetries} retries · trip at ${patch.thresholdError}% / ${patch.thresholdLatency} ms.`, category: "provider" })
          toast.success("Provider settings saved", { description: "Saved locally for this demo." })
        }}
        onKill={() => selected && (selected.enabled ? setConfirmOff(selected) : setEnabled(selected, true))}
      />
    </div>
  )
}
