"use client"

import * as React from "react"
import { Activity, Power, RotateCcw, Server, TriangleAlert, Zap } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { DetailRow, FilterSelect } from "@/components/admin/admin-utils"
import { ChartLegend, LineTrend } from "@/components/charts/charts"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { FormField } from "@/components/shared/form-field"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { models, providers as seed, type CircuitState, type Provider } from "@/lib/mock-data"
import { pct } from "@/lib/format"
import { cn } from "@/lib/utils"

type P = Provider & { thresholdError: number; thresholdLatency: number }

// Deterministic 24h health series (no randomness at render time)
const chartProviders = seed.slice(0, 5)
const healthSeries = Array.from({ length: 24 }, (_, h) => {
  const row: Record<string, number | string> = { hour: `${String(h).padStart(2, "0")}:00` }
  chartProviders.forEach((p, i) => {
    const wave = Math.sin((h + i * 3) / 3.2) * 0.18 + Math.cos((h * (i + 1)) / 5) * 0.08
    const spike = p.status === "degraded" && h >= 15 && h <= 19 ? 1.9 : 1
    row[`${p.id}_lat`] = Math.round(p.latencyP50 * (1 + wave) * spike)
    row[`${p.id}_err`] = +Math.max(0.02, p.errorRate * (1 + wave * 2) * spike).toFixed(2)
  })
  return row
})

const incidents: Record<string, { title: string; time: string; status: "resolved" | "monitoring" | "open" }[]> = {
  deepseek: [
    { title: "Elevated 503 errors from upstream API", time: "Today, 06:40 UTC", status: "open" },
    { title: "Circuit breaker opened automatically", time: "Today, 06:42 UTC", status: "open" },
  ],
  google: [{ title: "Increased p95 latency in us-central", time: "Today, 15:10 UTC", status: "monitoring" }],
  cohere: [{ title: "Scheduled maintenance — embed endpoints", time: "Today, 02:00–04:00 UTC", status: "monitoring" }],
  openai: [{ title: "Intermittent 429s on batch endpoint", time: "Nov 22, 11:05 UTC", status: "resolved" }],
}

const circuitSteps: CircuitState[] = ["closed", "half-open", "open"]

function CircuitIndicator({ state }: { state: CircuitState }) {
  const tone = { closed: "bg-success", "half-open": "bg-warning", open: "bg-danger" }
  return (
    <div className="flex items-center gap-2" aria-label={`Circuit breaker ${state}`}>
      <div className="flex gap-1" aria-hidden>
        {circuitSteps.map((s) => (
          <span key={s} className={cn("h-1.5 w-5 rounded-full", s === state ? tone[s] : "bg-surface")} />
        ))}
      </div>
      <span className="text-xs font-medium capitalize">{state === "half-open" ? "Half-open" : state}</span>
    </div>
  )
}

export default function ProvidersPage() {
  const [list, setList] = React.useState<P[]>(() => seed.map((p) => ({ ...p, thresholdError: 5, thresholdLatency: 3000 })))
  const [modelEnabled, setModelEnabled] = React.useState<Record<string, boolean>>(() => Object.fromEntries(models.map((m) => [m.id, m.availability !== "unavailable"])))
  const [confirmOff, setConfirmOff] = React.useState<P | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [metric, setMetric] = React.useState("lat")

  const update = (id: string, patch: Partial<P>) => setList((l) => l.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const setEnabled = (p: P, enabled: boolean) => {
    update(p.id, enabled ? { enabled, status: p.circuit === "open" ? "degraded" : "operational" } : { enabled, status: "outage", circuit: "open" })
    if (enabled) toast.success(`${p.name} traffic resumed`, { description: "Requests will be routed to this provider again." })
    else toast.warning(`Kill switch engaged for ${p.name}`, { description: "All traffic is routed to fallback providers." })
  }
  const selected = list.find((p) => p.id === openId) ?? null

  const operational = list.filter((p) => p.status === "operational").length
  const avgUptime = list.reduce((s, p) => s + p.uptime, 0) / list.length
  const openCircuits = list.filter((p) => p.circuit !== "closed").length

  return (
    <div className="space-y-8">
      <AdminPageHeader title="Providers" description="Health, availability and traffic controls for every upstream AI provider." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Operational" value={`${operational} / ${list.length}`} icon={Server} tone="success" hint="Providers fully healthy" />
        <StatCard label="Average uptime" value={pct(avgUptime, 2)} icon={Activity} hint="Rolling 30 days" />
        <StatCard label="Circuits not closed" value={openCircuits} icon={Zap} tone="warning" hint="Half-open or open" />
        <StatCard label="Kill switches on" value={list.filter((p) => !p.enabled).length} icon={Power} hint="Traffic fully disabled" />
      </div>

      <SectionCard
        title="Health overview"
        description="Last 24 hours, 1-hour buckets"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <ChartLegend series={chartProviders.map((p, i) => ({ key: p.id, label: p.name, color: `var(--chart-${i + 1})` }))} />
            <FilterSelect value={metric} onChange={setMetric} label="Metric" options={[{ value: "lat", label: "p50 latency" }, { value: "err", label: "Error rate" }]} />
          </div>
        }
      >
        <LineTrend
          data={healthSeries}
          xKey="hour"
          series={chartProviders.map((p, i) => ({ key: `${p.id}_${metric}`, label: p.name, color: `var(--chart-${i + 1})` }))}
          format={metric === "lat" ? (v) => `${v}ms` : (v) => `${v}%`}
          label={metric === "lat" ? "Provider latency over the last 24 hours" : "Provider error rate over the last 24 hours"}
          height={280}
        />
      </SectionCard>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => (
          <article key={p.id} className={cn("relative flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift", !p.enabled && "border-danger/40")}>
            <div className="flex items-start gap-3">
              <ProviderAvatar providerId={p.id} />
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold tracking-tight">
                  <button type="button" onClick={() => setOpenId(p.id)} className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
                    {p.name}
                  </button>
                </h3>
                <p className="text-xs text-muted-foreground">{p.region} · {models.filter((m) => m.providerId === p.id).length} models</p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><dt className="text-xs text-muted-foreground">Uptime</dt><dd className="font-medium tabular">{pct(p.uptime, 2)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">p50</dt><dd className="font-medium tabular">{p.latencyP50}ms</dd></div>
              <div><dt className="text-xs text-muted-foreground">p95</dt><dd className="font-medium tabular">{p.latencyP95}ms</dd></div>
              <div><dt className="text-xs text-muted-foreground">Errors</dt><dd className={cn("font-medium tabular", p.errorRate > p.thresholdError ? "text-danger" : p.errorRate > 1 ? "text-warning" : "")}>{pct(p.errorRate, 2)}</dd></div>
            </dl>
            <div className="relative z-10 mt-auto flex items-center justify-between gap-3 border-t pt-4">
              <CircuitIndicator state={p.circuit} />
              <label className="flex items-center gap-2 text-xs font-medium">
                <span className={cn(!p.enabled && "text-danger")}>{p.enabled ? "Traffic on" : "Killed"}</span>
                <Switch
                  checked={p.enabled}
                  aria-label={`${p.name} traffic kill switch`}
                  onCheckedChange={(v) => (v ? setEnabled(p, true) : setConfirmOff(p))}
                />
              </label>
            </div>
          </article>
        ))}
      </div>

      <AlertDialog open={!!confirmOff} onOpenChange={(o) => !o && setConfirmOff(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Stop all traffic to {confirmOff?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The kill switch immediately blocks every request to this provider. Customers using its models will be routed to fallbacks or receive 503 errors.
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
              Engage kill switch
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProviderSheet
        provider={selected}
        onClose={() => setOpenId(null)}
        modelEnabled={modelEnabled}
        setModelEnabled={(id, v) => {
          setModelEnabled((m) => ({ ...m, [id]: v }))
          const name = models.find((m) => m.id === id)?.name
          if (v) toast.success(`${name} enabled`)
          else toast.warning(`${name} disabled`, { description: "Requests for this model now return 503." })
        }}
        onCircuit={(state) => {
          if (!selected) return
          update(selected.id, { circuit: state, status: state === "open" ? "outage" : selected.enabled ? "operational" : selected.status })
          toast(state === "open" ? `Circuit forced open for ${selected.name}` : `Circuit reset to closed for ${selected.name}`)
        }}
        onThresholds={(err, lat) => {
          if (!selected) return
          update(selected.id, { thresholdError: err, thresholdLatency: lat })
          toast.success("Thresholds saved", { description: `${selected.name}: trip at ${err}% errors or ${lat}ms p95.` })
        }}
        onKill={() => selected && (selected.enabled ? setConfirmOff(selected) : setEnabled(selected, true))}
      />
    </div>
  )
}

function ProviderSheet({
  provider,
  onClose,
  modelEnabled,
  setModelEnabled,
  onCircuit,
  onThresholds,
  onKill,
}: {
  provider: P | null
  onClose: () => void
  modelEnabled: Record<string, boolean>
  setModelEnabled: (id: string, v: boolean) => void
  onCircuit: (s: CircuitState) => void
  onThresholds: (err: number, lat: number) => void
  onKill: () => void
}) {
  const [err, setErr] = React.useState("")
  const [lat, setLat] = React.useState("")
  React.useEffect(() => {
    if (provider) {
      setErr(String(provider.thresholdError))
      setLat(String(provider.thresholdLatency))
    }
  }, [provider?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const errN = Number(err)
  const latN = Number(lat)
  const errError = err.trim() === "" || Number.isNaN(errN) || errN <= 0 || errN > 100 ? "Enter a percentage between 0 and 100." : ""
  const latError = lat.trim() === "" || Number.isNaN(latN) || latN < 100 || latN > 60000 ? "Enter a value between 100 and 60,000 ms." : ""
  const pModels = provider ? models.filter((m) => m.providerId === provider.id) : []

  return (
    <Sheet open={!!provider} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {provider && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-3">
                <ProviderAvatar providerId={provider.id} size="lg" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <SheetTitle>{provider.name}</SheetTitle>
                    <StatusBadge status={provider.status} />
                  </div>
                  <SheetDescription>{provider.description}</SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <div className="space-y-8 p-6">
              <dl className="divide-y">
                <DetailRow label="Region">{provider.region}</DetailRow>
                <DetailRow label="Uptime (30d)">{pct(provider.uptime, 2)}</DetailRow>
                <DetailRow label="Latency p50 / p95">{provider.latencyP50}ms / {provider.latencyP95}ms</DetailRow>
                <DetailRow label="Error rate">{pct(provider.errorRate, 2)}</DetailRow>
                <DetailRow label="Cost share">{provider.costShare}% of provider spend</DetailRow>
              </dl>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Circuit breaker</h3>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4">
                  <CircuitIndicator state={provider.circuit} />
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={provider.circuit === "open"} onClick={() => onCircuit("open")}>
                      <Zap /> Force open
                    </Button>
                    <Button size="sm" variant="outline" disabled={provider.circuit === "closed"} onClick={() => onCircuit("closed")}>
                      <RotateCcw /> Reset
                    </Button>
                  </div>
                </div>
                <form
                  className="grid gap-4 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!errError && !latError) onThresholds(errN, latN)
                  }}
                >
                  <FormField id="th-err" label="Trip at error rate (%)" type="number" step="0.1" value={err} onChange={(e) => setErr(e.target.value)} error={errError} />
                  <FormField id="th-lat" label="Trip at p95 latency (ms)" type="number" value={lat} onChange={(e) => setLat(e.target.value)} error={latError} />
                  <div className="sm:col-span-2">
                    <Button type="submit" size="sm" disabled={!!errError || !!latError}>Save thresholds</Button>
                  </div>
                </form>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Models</h3>
                <ul className="divide-y rounded-xl border">
                  {pModels.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">{m.name}</div>
                        <div className="text-xs text-muted-foreground">{m.category}</div>
                      </div>
                      <StatusBadge status={modelEnabled[m.id] ? m.availability === "unavailable" ? "limited" : m.availability : "unavailable"} />
                      <Switch checked={modelEnabled[m.id]} onCheckedChange={(v) => setModelEnabled(m.id, v)} aria-label={`${m.name} kill switch`} disabled={!provider.enabled} />
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Recent incidents</h3>
                {(incidents[provider.id] ?? []).length === 0 ? (
                  <p className="rounded-xl bg-surface p-4 text-sm text-muted-foreground">No incidents in the last 30 days.</p>
                ) : (
                  <ul className="space-y-2">
                    {incidents[provider.id].map((i) => (
                      <li key={i.title} className="flex items-start gap-3 rounded-xl border p-3">
                        <TriangleAlert className={cn("mt-0.5 size-4 shrink-0", i.status === "resolved" ? "text-muted-foreground" : "text-warning")} />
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

              <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 p-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Provider kill switch</div>
                  <p className="text-xs text-muted-foreground">{provider.enabled ? "Immediately stop all traffic to this provider." : "Traffic is currently blocked."}</p>
                </div>
                <Button size="sm" variant={provider.enabled ? "destructive" : "default"} onClick={onKill}>
                  <Power /> {provider.enabled ? "Disable traffic" : "Resume traffic"}
                </Button>
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
