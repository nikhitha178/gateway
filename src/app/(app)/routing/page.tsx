"use client"

import * as React from "react"
import { Copy, GitBranch, ListOrdered, MoreHorizontal, Pencil, Plus, RefreshCw, Route as RouteIcon, Scale, Shuffle, Timer, Trash2, Coins, Gauge, Workflow } from "lucide-react"
import { toast } from "sonner"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { EmptyState } from "@/components/shared/empty-state"
import { IconTile } from "@/components/shared/icon-tile"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { RouteEditor } from "@/components/gateway/route-editor"
import { RouteFlow, orderedTargets } from "@/components/gateway/route-flow"
import { FilterSelect, SimulatedNote, strategyTone } from "@/components/gateway/shared"
import { useAppState } from "@/providers/app-state"
import { filterFacts, totals } from "@/lib/analytics"
import { requestLogs, strategyMeta, type RoutingConfig, type RoutingStrategy } from "@/lib/gateway-data"
import { modelById } from "@/lib/mock-data"
import { compact, dateFmt, dateTimeFmt, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const strategyIcons: Record<RoutingStrategy, LucideIcon> = {
  simple: RouteIcon,
  priority: ListOrdered,
  "lowest-cost": Coins,
  latency: Gauge,
  "load-balance": Scale,
  fallback: GitBranch,
}

const t30 = totals(filterFacts({ range: "30d" }))
const sampleWithRetries = requestLogs.filter((l) => l.retries > 0)
const avgRetries = sampleWithRetries.length ? sampleWithRetries.reduce((s, l) => s + l.retries, 0) / sampleWithRetries.length : 0
const sampleShare = (routeId: string) => (requestLogs.filter((l) => l.routeId === routeId).length / requestLogs.length) * 100

export default function RoutingPage() {
  const { routes, audit } = useAppState()
  const list = routes.items
  const [selectedId, setSelectedId] = React.useState(list[0]?.id ?? "")
  const [editorOpen, setEditorOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<RoutingConfig | null>(null)
  const [initialStrategy, setInitialStrategy] = React.useState<RoutingStrategy | undefined>()
  const [deleting, setDeleting] = React.useState<RoutingConfig | null>(null)
  const [activity, setActivity] = React.useState("all")

  const selected = list.find((r) => r.id === selectedId) ?? list[0]
  const active = list.filter((r) => r.enabled)

  const openCreate = (strategy?: RoutingStrategy) => {
    setEditing(null)
    setInitialStrategy(strategy)
    setEditorOpen(true)
  }
  const openEdit = (r: RoutingConfig) => {
    setEditing(r)
    setInitialStrategy(undefined)
    setEditorOpen(true)
  }
  const toggle = (r: RoutingConfig, on: boolean) => {
    routes.update(r.id, { enabled: on, updated: new Date().toISOString() })
    audit({ action: on ? "Route enabled" : "Route disabled", resource: r.alias, description: on ? "Requests for this alias are routed again." : "Requests for this alias are rejected (simulated).", category: "routing" })
    toast[on ? "success" : "warning"](`${r.alias} ${on ? "enabled" : "disabled"}`)
  }
  const duplicate = (r: RoutingConfig) => {
    let alias = `${r.alias}-copy`
    let n = 2
    while (list.some((x) => x.alias === alias)) alias = `${r.alias}-copy-${n++}`
    const copy: RoutingConfig = { ...r, id: `route_${Date.now()}`, name: `${r.name} (copy)`, alias, enabled: false, targets: r.targets.map((t) => ({ ...t })), updated: new Date().toISOString() }
    routes.add(copy)
    setSelectedId(copy.id)
    audit({ action: "Route duplicated", resource: alias, description: `Copied from ${r.alias}; created disabled.`, category: "routing" })
    toast.success(`Duplicated as ${alias}`, { description: "The copy starts disabled." })
  }

  const logs = React.useMemo(() => {
    const rows = requestLogs.filter((l) => (activity === "fallbacks" ? !!l.fallbackFrom : activity === "failures" ? l.status !== 200 : true))
    return rows
  }, [activity])
  const pg = usePagination(logs, 10)
  const aliasOf = (routeId: string) => list.find((r) => r.id === routeId)?.alias ?? routeId

  return (
    <div className="space-y-8">
      <PageHeader
        title="Routing & Fallbacks"
        description="Map a model alias to one or more deployments, choose how the gateway picks between them, and decide when to fall back."
        actions={
          <Button onClick={() => openCreate()}>
            <Plus /> Create route
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active routes" value={`${active.length} / ${list.length}`} icon={Workflow} tone="gold" hint={`${list.length - active.length} disabled`} />
        <StatCard label="Requests routed" value={compact(t30.requests)} icon={RouteIcon} hint="Last 30 days" />
        <StatCard label="Fallback rate" value={pct((t30.fallbacks / (t30.requests || 1)) * 100, 2)} icon={GitBranch} tone={t30.fallbacks / (t30.requests || 1) > 0.01 ? "warning" : "success"} hint={`${compact(t30.fallbacks)} fallbacks · last 30 days`} />
        <StatCard label="Avg retries" value={avgRetries.toFixed(1)} icon={RefreshCw} hint="Per retried request · recent sample" />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <SectionCard className="xl:col-span-5" title="Routing configurations" description="Select a route to see its flow" icon={Workflow} tone="gold">
          {list.length === 0 ? (
            <EmptyState icon={Workflow} tone="gold" title="No routes yet" description="Create a route to map an alias to your deployments." action={<Button onClick={() => openCreate()}><Plus /> Create route</Button>} />
          ) : (
            <ul className="space-y-2.5">
              {list.map((r) => {
                const isSel = selected?.id === r.id
                const ts = orderedTargets(r)
                return (
                  <li key={r.id}>
                    <div className={cn("relative rounded-2xl border p-4 transition-all", isSel ? "border-gold/60 bg-icon-gold-bg/50 ring-1 ring-gold/30" : "hover:bg-surface/60", !r.enabled && "opacity-75")}>
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <button type="button" onClick={() => setSelectedId(r.id)} aria-pressed={isSel} className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
                            <code className="font-mono text-sm font-semibold">{r.alias}</code>
                          </button>
                          <div className="truncate text-xs text-muted-foreground">{r.name}</div>
                        </div>
                        <StatusBadge tone={strategyTone[r.strategy]} dot={false}>{strategyMeta[r.strategy].label}</StatusBadge>
                        <div className="relative z-10 flex items-center gap-1">
                          <Switch checked={r.enabled} onCheckedChange={(v) => toggle(r, v)} aria-label={`${r.enabled ? "Disable" : "Enable"} route ${r.alias}`} />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${r.alias}`}><MoreHorizontal /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => openEdit(r)}><Pencil /> Edit</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => duplicate(r)}><Copy /> Duplicate</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(r)}><Trash2 /> Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      <ol className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Targets in order">
                        {ts.map((t, i) => {
                          const m = modelById(t.modelId)
                          return (
                            <li key={t.modelId} className="flex items-center gap-1.5">
                              {i > 0 && <span className="text-muted-foreground/50" aria-hidden>→</span>}
                              <span className={cn("inline-flex items-center gap-1.5 rounded-full py-0.5 pr-2 pl-0.5 text-xs", i === 0 ? "bg-background ring-1 ring-gold/30" : "bg-surface")}>
                                {m && <ProviderAvatar providerId={m.providerId} size="sm" className="size-5 rounded-full text-[9px]" />}
                                {m?.name ?? t.modelId}
                                {r.strategy === "load-balance" && <span className="text-muted-foreground tabular">{t.weight}%</span>}
                              </span>
                            </li>
                          )
                        })}
                      </ol>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><RefreshCw className="size-3" /> {r.retries} retries</span>
                        <span className="inline-flex items-center gap-1"><Timer className="size-3" /> {r.timeoutMs / 1000}s timeout</span>
                        <span>{pct(sampleShare(r.id), 0)} of sampled traffic</span>
                        <span>Updated {dateFmt(r.updated)}</span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </SectionCard>

        <SectionCard className="xl:col-span-7" title={selected ? <>Request flow · <code className="font-mono">{selected.alias}</code></> : "Request flow"} description="Incoming request → primary → success or fallback → response" icon={GitBranch} tone="gold" action={<SimulatedNote>Simulation</SimulatedNote>}>
          {selected ? <RouteFlow route={selected} /> : <EmptyState icon={GitBranch} title="Select a route" description="Pick a routing configuration to visualise its flow." />}
        </SectionCard>
      </div>

      <SectionCard title="Routing strategies" description="Pick a strategy to start a new route with it" icon={Shuffle}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(strategyMeta) as RoutingStrategy[]).map((s) => {
            const using = list.filter((r) => r.strategy === s).length
            return (
              <button key={s} type="button" onClick={() => openCreate(s)} className="group flex items-start gap-3 rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-soft">
                <IconTile icon={strategyIcons[s]} tone={s === "fallback" || s === "load-balance" ? "gold" : "navy"} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-sm font-semibold">{strategyMeta[s].label} <span className="text-xs font-normal text-muted-foreground">{using} route{using === 1 ? "" : "s"}</span></span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{strategyMeta[s].description}</span>
                </span>
              </button>
            )
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Routing activity"
        description="Recent request sample · simulated"
        icon={RouteIcon}
        action={<FilterSelect label="Activity filter" value={activity} onChange={setActivity} options={[{ value: "all", label: "All requests" }, { value: "fallbacks", label: "Fallbacks only" }, { value: "failures", label: "Failures only" }]} />}
      >
        {logs.length === 0 ? (
          <EmptyState title="No matching requests" description="Nothing in the recent sample matches this filter." />
        ) : (
          <>
            <DataTable minWidth={900}>
              <thead>
                <tr>
                  <Th>Request</Th>
                  <Th>Route</Th>
                  <Th>Served by</Th>
                  <Th>Fallback</Th>
                  <Th>Strategy</Th>
                  <Th>Status</Th>
                  <Th align="right">Latency</Th>
                  <Th align="right">Est. cost</Th>
                </tr>
              </thead>
              <tbody>
                {pg.slice.map((l) => {
                  const m = modelById(l.model)
                  return (
                    <Tr key={l.id}>
                      <Td>
                        <div className="font-mono text-xs">{l.id}</div>
                        <div className="text-[11px] text-muted-foreground">{dateTimeFmt(l.time)}</div>
                      </Td>
                      <Td><code className="font-mono text-xs">{aliasOf(l.routeId)}</code></Td>
                      <Td><span className="flex items-center gap-2 whitespace-nowrap">{m && <ProviderAvatar providerId={m.providerId} size="sm" />}{m?.name}</span></Td>
                      <Td>{l.fallbackFrom ? <StatusBadge tone="gold">from {modelById(l.fallbackFrom)?.name}</StatusBadge> : <span className="text-xs text-muted-foreground">—</span>}</Td>
                      <Td className="text-xs">{strategyMeta[l.strategy].label}</Td>
                      <Td><StatusBadge status={String(l.status)}>{l.status}</StatusBadge></Td>
                      <Td align="right">{l.latency.toLocaleString("en-US")} ms</Td>
                      <Td align="right">{usd(l.cost, 4)}</Td>
                    </Tr>
                  )
                })}
              </tbody>
            </DataTable>
            <Pagination {...pg} />
          </>
        )}
      </SectionCard>

      <RouteEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        editing={editing}
        initialStrategy={initialStrategy}
        onSave={(d) => {
          const now = new Date().toISOString()
          if (editing) {
            routes.update(editing.id, { ...d, updated: now })
            audit({ action: "Routing configuration updated", resource: d.alias, description: `${strategyMeta[d.strategy].label} · ${d.targets.length} target${d.targets.length === 1 ? "" : "s"} · ${d.retries} retries.`, category: "routing" })
            toast.success(`${d.alias} saved`)
          } else {
            const id = `route_${Date.now()}`
            routes.add({ ...d, id, enabled: true, updated: now })
            setSelectedId(id)
            audit({ action: "Routing configuration created", resource: d.alias, description: `${strategyMeta[d.strategy].label} with ${d.targets.map((t) => t.modelId).join(" → ")}.`, category: "routing" })
            toast.success(`Route ${d.alias} created`, { description: "Simulated — clients can call this alias as a model name." })
          }
          setEditorOpen(false)
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete route {deleting?.alias}?</AlertDialogTitle>
            <AlertDialogDescription>Clients calling this alias would receive a “model not found” error. Deployments are not affected.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (!deleting) return
                routes.remove(deleting.id)
                if (selectedId === deleting.id) setSelectedId(list.find((r) => r.id !== deleting.id)?.id ?? "")
                audit({ action: "Routing configuration deleted", resource: deleting.alias, description: `Removed ${strategyMeta[deleting.strategy].label.toLowerCase()} route.`, category: "routing" })
                toast.success(`${deleting.alias} deleted`)
                setDeleting(null)
              }}
            >
              Delete route
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
