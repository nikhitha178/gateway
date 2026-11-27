"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpRight, Power, RotateCcw, TriangleAlert, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { FormField } from "@/components/shared/form-field"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { AreaTrend } from "@/components/charts/charts"
import { CircuitIndicator, HealthBars, healthHistory } from "@/components/gateway/provider-health"
import { DetailRow, MiniStat, SimulatedNote, deploymentTypeLabel, healthTone } from "@/components/gateway/shared"
import { useAppState } from "@/providers/app-state"
import { dailySeries, filterFacts, rangeAgo, totals } from "@/lib/analytics"
import type { CircuitState } from "@/lib/mock-data"
import type { ProviderConfig } from "@/lib/gateway-data"
import { compact, pct, usd } from "@/lib/format"

export type ProviderState = ProviderConfig

const incidents: Record<string, { title: string; time: string; status: "resolved" | "monitoring" | "open" }[]> = {
  deepseek: [
    { title: "Elevated 503 errors from upstream API", time: "Today, 04:10 UTC", status: "open" },
    { title: "Circuit breaker opened automatically", time: "Today, 04:12 UTC", status: "open" },
  ],
  google: [{ title: "Increased p95 latency and 5xx errors", time: "Since Nov 24", status: "monitoring" }],
  cohere: [{ title: "Scheduled maintenance — embed endpoints", time: "Today, 02:00–04:00 UTC", status: "monitoring" }],
  openai: [{ title: "Intermittent 429s on batch endpoint", time: "Nov 22", status: "resolved" }],
}

export function ProviderSheet({
  provider,
  tab,
  onTab,
  onClose,
  onCircuit,
  onSaveSettings,
  onKill,
}: {
  provider: ProviderState | null
  tab: string
  onTab: (t: string) => void
  onClose: () => void
  onCircuit: (s: CircuitState) => void
  onSaveSettings: (patch: Pick<ProviderState, "thresholdError" | "thresholdLatency" | "baseUrl" | "timeoutMs" | "maxRetries">) => void
  onKill: () => void
}) {
  const { deployments, audit } = useAppState()
  const p = provider
  const facts30 = React.useMemo(() => (p ? filterFacts({ range: "30d", providerId: p.id }) : []), [p])
  const t = totals(facts30)
  const series = React.useMemo(() => (p ? dailySeries(facts30, rangeAgo("30d")) : []), [p, facts30])
  const deps = p ? deployments.items.filter((d) => d.providerId === p.id) : []
  const history = p ? healthHistory(p) : []

  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        {p && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-3 pr-6">
                <ProviderAvatar providerId={p.id} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <SheetTitle>{p.name}</SheetTitle>
                    <StatusBadge status={p.enabled ? p.status : "outage"}>{p.enabled ? undefined : "Disabled"}</StatusBadge>
                  </div>
                  <SheetDescription>{p.description}</SheetDescription>
                </div>
              </div>
              <div className="pt-2"><SimulatedNote>Simulated provider — no live connection</SimulatedNote></div>
            </SheetHeader>

            <Tabs value={tab} onValueChange={onTab} className="gap-0">
              <div className="relative overflow-x-auto border-b px-6 pt-4 pb-3">
                <TabsList aria-label="Provider details">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="models">Models</TabsTrigger>
                  <TabsTrigger value="usage">Usage</TabsTrigger>
                  <TabsTrigger value="settings">Settings</TabsTrigger>
                  <TabsTrigger value="health">Health</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="overview" className="space-y-8 p-6">
                <dl className="grid grid-cols-2 gap-4 rounded-xl bg-surface p-4 sm:grid-cols-4">
                  <MiniStat label="Requests · 30d" value={compact(t.requests)} />
                  <MiniStat label="Spend · 30d" value={usd(t.cost)} />
                  <MiniStat label="Avg latency" value={t.requests ? `${t.latency} ms` : "—"} />
                  <MiniStat label="Error rate" value={t.requests ? pct(t.errorRate, 2) : "—"} tone={t.errorRate > 1 ? "warning" : undefined} />
                </dl>
                <dl className="divide-y">
                  <DetailRow label="Region">{p.region}</DetailRow>
                  <DetailRow label="Uptime (30d, simulated)">{pct(p.uptime, 2)}</DetailRow>
                  <DetailRow label="Latency p50 / p95">{p.latencyP50} ms / {p.latencyP95} ms</DetailRow>
                  <DetailRow label="Configured deployments">{deps.length}</DetailRow>
                </dl>
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold">Circuit breaker</h3>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4">
                    <CircuitIndicator state={p.circuit} />
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" disabled={p.circuit === "open"} onClick={() => onCircuit("open")}><Zap /> Force open</Button>
                      <Button size="sm" variant="outline" disabled={p.circuit === "closed"} onClick={() => onCircuit("closed")}><RotateCcw /> Reset</Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Trips at {p.thresholdError}% errors or {p.thresholdLatency} ms p95 — change in Settings.</p>
                </section>
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 p-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">Provider kill switch</div>
                    <p className="text-xs text-muted-foreground">{p.enabled ? "Immediately stop all traffic to this provider." : "Traffic is currently blocked."}</p>
                  </div>
                  <Button size="sm" variant={p.enabled ? "destructive" : "default"} onClick={onKill}><Power /> {p.enabled ? "Disable provider" : "Enable provider"}</Button>
                </section>
              </TabsContent>

              <TabsContent value="models" className="space-y-4 p-6">
                {deps.length === 0 ? (
                  <EmptyState title="No deployments for this provider" description="Add one from Models & Deployments to route traffic here." action={<Button variant="outline" asChild><Link href="/models">Open Models & Deployments</Link></Button>} />
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {deps.map((d) => (
                      <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{d.name}</div>
                          <div className="truncate font-mono text-xs text-muted-foreground">{d.providerModel} · {deploymentTypeLabel[d.type]}</div>
                        </div>
                        <StatusBadge tone={d.status === "disabled" ? "neutral" : healthTone[d.health]}>{d.status === "disabled" ? "Off" : d.health}</StatusBadge>
                        <Switch
                          checked={d.status === "enabled"}
                          disabled={!p.enabled}
                          aria-label={`${d.status === "enabled" ? "Disable" : "Enable"} ${d.name}`}
                          onCheckedChange={(v) => {
                            deployments.update(d.id, { status: v ? "enabled" : "disabled", updated: new Date().toISOString(), updatedBy: "Ava Mitchell" })
                            audit({ action: v ? "Deployment enabled" : "Deployment disabled", resource: d.name, description: `From ${p.name} provider settings.`, category: "deployment" })
                            toast[v ? "success" : "warning"](`${d.name} ${v ? "enabled" : "disabled"}`)
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/models">Manage in Models & Deployments <ArrowUpRight /></Link>
                </Button>
              </TabsContent>

              <TabsContent value="usage" className="space-y-6 p-6">
                {t.requests === 0 ? (
                  <EmptyState title="No traffic in the last 30 days" description="None of your keys called this provider’s models in this period." />
                ) : (
                  <>
                    <div>
                      <h3 className="mb-2 text-sm font-semibold">Spend per day · Last 30 days</h3>
                      <AreaTrend data={series} xKey="date" series={[{ key: "cost", label: "Spend", color: "var(--chart-2)" }]} format={(v) => usd(v, 0)} height={180} label={`${p.name} daily spend`} />
                    </div>
                    <div>
                      <h3 className="mb-2 text-sm font-semibold">Requests per day · Last 30 days</h3>
                      <AreaTrend data={series} xKey="date" series={[{ key: "requests", label: "Requests" }]} format={(v) => compact(v)} height={180} label={`${p.name} daily requests`} />
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href="/usage">Open Usage Analytics <ArrowUpRight /></Link>
                    </Button>
                  </>
                )}
              </TabsContent>

              <TabsContent value="settings" className="p-6">
                <ProviderSettingsForm provider={p} onSave={onSaveSettings} />
              </TabsContent>

              <TabsContent value="health" className="space-y-6 p-6">
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Daily uptime · last 14 days</h3>
                    <SimulatedNote />
                  </div>
                  <HealthBars history={history} />
                  <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-success" /> Operational</span>
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-warning" /> Degraded</span>
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-danger" /> Outage</span>
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-info" /> Maintenance</span>
                  </div>
                </section>
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold">Incidents</h3>
                  {(incidents[p.id] ?? []).length === 0 ? (
                    <p className="rounded-xl bg-surface p-4 text-sm text-muted-foreground">No incidents in the last 30 days.</p>
                  ) : (
                    <ul className="space-y-2">
                      {incidents[p.id].map((i) => (
                        <li key={i.title} className="flex items-start gap-3 rounded-xl border p-3">
                          <TriangleAlert className={i.status === "resolved" ? "mt-0.5 size-4 shrink-0 text-muted-foreground" : "mt-0.5 size-4 shrink-0 text-warning"} aria-hidden />
                          <div className="min-w-0 flex-1 text-sm">
                            <div className="font-medium">{i.title}</div>
                            <div className="text-xs text-muted-foreground">{i.time}</div>
                          </div>
                          <StatusBadge tone={i.status === "resolved" ? "success" : i.status === "open" ? "danger" : "warning"}>{i.status.charAt(0).toUpperCase() + i.status.slice(1)}</StatusBadge>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function ProviderSettingsForm({ provider, onSave }: { provider: ProviderState; onSave: (patch: Pick<ProviderState, "thresholdError" | "thresholdLatency" | "baseUrl" | "timeoutMs" | "maxRetries">) => void }) {
  const [v, setV] = React.useState({ baseUrl: provider.baseUrl, timeout: String(provider.timeoutMs), retries: String(provider.maxRetries), err: String(provider.thresholdError), lat: String(provider.thresholdLatency) })
  React.useEffect(() => {
    setV({ baseUrl: provider.baseUrl, timeout: String(provider.timeoutMs), retries: String(provider.maxRetries), err: String(provider.thresholdError), lat: String(provider.thresholdLatency) })
  }, [provider])
  const n = (s: string) => Number(s)
  const errors = {
    baseUrl: !/^https:\/\/[\w.-]+(\/[\w./-]*)?$/.test(v.baseUrl.trim()) ? "Enter an https:// URL." : "",
    timeout: !Number.isInteger(n(v.timeout)) || n(v.timeout) < 1000 || n(v.timeout) > 120000 ? "1,000–120,000 ms." : "",
    retries: !Number.isInteger(n(v.retries)) || n(v.retries) < 0 || n(v.retries) > 5 ? "0–5 retries." : "",
    err: v.err.trim() === "" || Number.isNaN(n(v.err)) || n(v.err) <= 0 || n(v.err) > 100 ? "Between 0 and 100." : "",
    lat: !Number.isInteger(n(v.lat)) || n(v.lat) < 100 || n(v.lat) > 60000 ? "100–60,000 ms." : "",
  }
  const valid = Object.values(errors).every((e) => !e)
  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return toast.error("Fix the highlighted fields")
        onSave({ baseUrl: v.baseUrl.trim(), timeoutMs: n(v.timeout), maxRetries: n(v.retries), thresholdError: n(v.err), thresholdLatency: n(v.lat) })
      }}
    >
      <FormField id="pv-url" label="Base URL" value={v.baseUrl} onChange={(e) => setV({ ...v, baseUrl: e.target.value })} error={errors.baseUrl || undefined} hint="Placeholder endpoint — nothing is called in this demo." className="font-mono text-sm" />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="pv-timeout" label="Request timeout (ms)" inputMode="numeric" value={v.timeout} onChange={(e) => setV({ ...v, timeout: e.target.value })} error={errors.timeout || undefined} />
        <FormField id="pv-retries" label="Max retries" inputMode="numeric" value={v.retries} onChange={(e) => setV({ ...v, retries: e.target.value })} error={errors.retries || undefined} />
        <FormField id="pv-err" label="Trip circuit at error rate (%)" inputMode="decimal" value={v.err} onChange={(e) => setV({ ...v, err: e.target.value })} error={errors.err || undefined} />
        <FormField id="pv-lat" label="Trip circuit at p95 latency (ms)" inputMode="numeric" value={v.lat} onChange={(e) => setV({ ...v, lat: e.target.value })} error={errors.lat || undefined} />
      </div>
      <p className="text-xs text-muted-foreground">Provider credentials are managed in <Link href="/settings/byok" className="font-medium text-navy underline-offset-2 hover:underline">BYOK Configuration</Link>.</p>
      <Button type="submit" disabled={!valid}>Save settings</Button>
    </form>
  )
}
