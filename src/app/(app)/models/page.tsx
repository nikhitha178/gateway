"use client"

import * as React from "react"
import Link from "next/link"
import { Activity, ArrowUpRight, Boxes, CircleCheck, Eye, MoreHorizontal, Pencil, Plus, Power, Server, Sparkles, Trash2, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { SearchInput } from "@/components/shared/search-input"
import { EmptyState } from "@/components/shared/empty-state"
import { CopyButton } from "@/components/shared/copy-button"
import { IconTile } from "@/components/shared/icon-tile"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { AreaTrend } from "@/components/charts/charts"
import { DeploymentDialog } from "@/components/gateway/deployment-dialog"
import { DetailRow, FilterSelect, MiniStat, SimulatedNote, deploymentTypeLabel, healthTone } from "@/components/gateway/shared"
import { useAppState } from "@/providers/app-state"
import { dailySeries, filterFacts, rangeAgo, totals } from "@/lib/analytics"
import type { Deployment, DeploymentType } from "@/lib/gateway-data"
import { modelById, providerById, providers } from "@/lib/mock-data"
import { compact, dateFmt, num, pct, usd } from "@/lib/format"



type Row = Deployment & { providerName: string; input: number; output: number }

export default function ModelsPage() {
  const { deployments, audit } = useAppState()
  const [q, setQ] = React.useState("")
  const [provider, setProvider] = React.useState("all")
  const [type, setType] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Deployment | null>(null)
  const [viewId, setViewId] = React.useState<string | null>(null)
  const [deleting, setDeleting] = React.useState<Deployment | null>(null)

  const list = deployments.items
  const rows: Row[] = React.useMemo(
    () =>
      list.map((d) => {
        const m = modelById(d.modelId)
        return { ...d, providerName: providerById(d.providerId).name, input: m?.inputPrice ?? 0, output: m?.outputPrice ?? 0 }
      }),
    [list],
  )
  const filtered = React.useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter(
      (d) =>
        (provider === "all" || d.providerId === provider) &&
        (type === "all" || d.type === type) &&
        (status === "all" || d.status === status) &&
        (!s || [d.name, d.publicName, d.providerModel, d.providerName].join(" ").toLowerCase().includes(s)),
    )
  }, [rows, q, provider, type, status])
  const { sorted, headerProps } = useSort<Row>(filtered, "updated")
  const pg = usePagination(sorted, 10)

  const enabled = list.filter((d) => d.status === "enabled")
  const degraded = enabled.filter((d) => d.health !== "healthy").length
  const providerCount = new Set(enabled.map((d) => d.providerId)).size
  const viewing = list.find((d) => d.id === viewId) ?? null

  const toggle = (d: Deployment, on: boolean) => {
    deployments.update(d.id, { status: on ? "enabled" : "disabled", updated: new Date().toISOString(), updatedBy: "Ava Mitchell" })
    audit({ action: on ? "Deployment enabled" : "Deployment disabled", resource: d.name, description: on ? `Now serving ${d.publicName}.` : `${d.publicName} no longer routes to this deployment.`, category: "deployment" })
    toast[on ? "success" : "warning"](`${d.name} ${on ? "enabled" : "disabled"}`, { description: "Simulated — no provider was contacted." })
  }

  const clear = () => {
    setQ("")
    setProvider("all")
    setType("all")
    setStatus("all")
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Models & Deployments"
        description="Deployments make marketplace models callable through the gateway. A model listed in the marketplace isn’t live until you deploy it here."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/marketplace"><Sparkles className="text-icon-gold" /> Browse marketplace</Link>
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus /> Add deployment
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Deployments" value={list.length} icon={Boxes} tone="gold" hint={`${list.length - enabled.length} disabled`} />
        <StatCard label="Enabled" value={enabled.length} icon={Power} tone="navy" hint="Serving traffic" />
        <StatCard label="Healthy" value={`${enabled.length - degraded} / ${enabled.length}`} icon={degraded ? TriangleAlert : CircleCheck} tone={degraded ? "warning" : "success"} hint={degraded ? `${degraded} degraded or down · simulated` : "All enabled deployments healthy"} />
        <StatCard label="Providers in use" value={providerCount} icon={Server} hint="Across enabled deployments" />
      </div>

      <SectionCard
        title="Deployments"
        description={`${filtered.length} of ${list.length} shown`}
        icon={Boxes}
        tone="gold"
        action={<SimulatedNote />}
      >
        <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search deployments…" label="Search deployments" className="lg:w-72" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:ml-auto lg:flex">
            <FilterSelect label="Provider" value={provider} onChange={setProvider} options={[{ value: "all", label: "All providers" }, ...providers.map((p) => ({ value: p.id, label: p.name }))]} />
            <FilterSelect label="Type" value={type} onChange={setType} options={[{ value: "all", label: "All types" }, ...(Object.keys(deploymentTypeLabel) as DeploymentType[]).map((t) => ({ value: t, label: deploymentTypeLabel[t] }))]} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, { value: "enabled", label: "Enabled" }, { value: "disabled", label: "Disabled" }]} />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={Boxes} tone="gold" title="No deployments match" description="Try a different search or clear the filters." action={<Button variant="outline" onClick={clear}>Clear filters</Button>} />
        ) : (
          <>
            <DataTable minWidth={1080}>
              <thead>
                <tr>
                  <Th><SortHeader label="Deployment" {...headerProps("name")} /></Th>
                  <Th>Public name</Th>
                  <Th><SortHeader label="Provider" {...headerProps("providerName")} /></Th>
                  <Th>Provider model</Th>
                  <Th>Type</Th>
                  <Th align="right"><SortHeader label="In / Out per 1M" align="right" {...headerProps("input")} /></Th>
                  <Th>Status</Th>
                  <Th>Health</Th>
                  <Th><SortHeader label="Updated" {...headerProps("updated")} /></Th>
                  <Th><span className="sr-only">Actions</span></Th>
                </tr>
              </thead>
              <tbody>
                {pg.slice.map((d) => (
                  <Tr key={d.id} className={d.status === "disabled" ? "opacity-70" : undefined}>
                    <Td>
                      <button type="button" onClick={() => setViewId(d.id)} className="rounded font-medium hover:text-navy hover:underline">
                        {d.name}
                      </button>
                      <div className="text-xs text-muted-foreground">{d.region}{d.rpm ? ` · ${num(d.rpm)} RPM` : ""}</div>
                    </Td>
                    <Td><code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs">{d.publicName}</code></Td>
                    <Td>
                      <span className="flex items-center gap-2"><ProviderAvatar providerId={d.providerId} size="sm" /> {d.providerName}</span>
                    </Td>
                    <Td className="max-w-56 truncate font-mono text-xs text-muted-foreground">{d.providerModel}</Td>
                    <Td><StatusBadge tone={d.type === "reasoning" || d.type === "multimodal" ? "gold" : "neutral"} dot={false}>{deploymentTypeLabel[d.type]}</StatusBadge></Td>
                    <Td align="right" className="text-xs">{usd(d.input)} / {d.output ? usd(d.output) : "—"}</Td>
                    <Td>
                      <Switch checked={d.status === "enabled"} onCheckedChange={(v) => toggle(d, v)} aria-label={`${d.status === "enabled" ? "Disable" : "Enable"} ${d.name}`} />
                    </Td>
                    <Td><StatusBadge tone={d.status === "disabled" ? "neutral" : healthTone[d.health]}>{d.status === "disabled" ? "Off" : d.health.charAt(0).toUpperCase() + d.health.slice(1)}</StatusBadge></Td>
                    <Td className="text-xs whitespace-nowrap text-muted-foreground">{dateFmt(d.updated)}<div>{d.updatedBy}</div></Td>
                    <Td align="right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${d.name}`}><MoreHorizontal /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setViewId(d.id)}><Eye /> View details</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => { setEditing(d); setDialogOpen(true) }}><Pencil /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => toggle(d, d.status !== "enabled")}><Power /> {d.status === "enabled" ? "Disable" : "Enable"}</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(d)}><Trash2 /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            {pg.pageCount > 1 && <Pagination {...pg} />}
          </>
        )}
      </SectionCard>

      <DeploymentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        existing={list}
        onSave={(d) => {
          const now = new Date().toISOString()
          if (editing) {
            deployments.update(editing.id, { ...d, updated: now, updatedBy: "Ava Mitchell" })
            audit({ action: "Deployment updated", resource: d.name, description: `${d.publicName} → ${d.providerModel} (${d.region}).`, category: "deployment" })
            toast.success(`${d.name} saved`)
          } else {
            const p = providerById(d.providerId)
            deployments.add({ ...d, id: `dep_${Date.now()}`, status: "enabled", health: p.status === "outage" ? "down" : p.status === "degraded" ? "degraded" : "healthy", updated: now, updatedBy: "Ava Mitchell" })
            audit({ action: "Deployment created", resource: d.name, description: `Serving ${d.publicName} via ${d.providerModel}.`, category: "deployment" })
            toast.success(`${d.name} deployed`, { description: "Simulated deployment — available to routes immediately." })
          }
          setDialogOpen(false)
        }}
      />

      <DeploymentSheet
        deployment={viewing}
        onClose={() => setViewId(null)}
        onEdit={() => {
          if (!viewing) return
          setEditing(viewing)
          setViewId(null)
          setDialogOpen(true)
        }}
        onToggle={(on) => viewing && toggle(viewing, on)}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Requests for <span className="font-mono">{deleting?.publicName}</span> will no longer route to this deployment. Routes that reference the model fall back to their next target.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (!deleting) return
                deployments.remove(deleting.id)
                audit({ action: "Deployment deleted", resource: deleting.name, description: `Removed ${deleting.providerModel}.`, category: "deployment" })
                toast.success(`${deleting.name} deleted`)
                setDeleting(null)
              }}
            >
              Delete deployment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function DeploymentSheet({ deployment, onClose, onEdit, onToggle }: { deployment: Deployment | null; onClose: () => void; onEdit: () => void; onToggle: (on: boolean) => void }) {
  const d = deployment
  const m = d ? modelById(d.modelId) : undefined
  const facts = d ? filterFacts({ range: "7d", modelId: d.modelId }) : []
  const t = totals(facts)
  const series = d ? dailySeries(facts, rangeAgo("7d")) : []
  return (
    <Sheet open={!!d} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {d && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-3 pr-6">
                <ProviderAvatar providerId={d.providerId} size="lg" />
                <div className="min-w-0">
                  <SheetTitle className="truncate">{d.name}</SheetTitle>
                  <SheetDescription>{m?.name} · {providerById(d.providerId).name}</SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <StatusBadge tone={d.status === "enabled" ? "success" : "neutral"}>{d.status === "enabled" ? "Enabled" : "Disabled"}</StatusBadge>
                <StatusBadge tone={healthTone[d.health]}>{d.health.charAt(0).toUpperCase() + d.health.slice(1)}</StatusBadge>
                <SimulatedNote />
              </div>
            </SheetHeader>
            <div className="space-y-8 p-6">
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <IconTile icon={Activity} size="xs" />
                  <h3 className="text-sm font-semibold">Last 7 days · {m?.name}</h3>
                </div>
                <dl className="grid grid-cols-2 gap-4 rounded-xl bg-surface p-4 sm:grid-cols-4">
                  <MiniStat label="Requests" value={compact(t.requests)} />
                  <MiniStat label="Spend" value={usd(t.cost)} />
                  <MiniStat label="Avg latency" value={`${t.latency} ms`} />
                  <MiniStat label="Error rate" value={pct(t.errorRate, 2)} tone={t.errorRate > 1 ? "warning" : undefined} />
                </dl>
                {t.requests > 0 ? (
                  <AreaTrend data={series} xKey="date" series={[{ key: "requests", label: "Requests" }]} format={(v) => compact(v)} height={160} label={`${d.name} requests, last 7 days`} />
                ) : (
                  <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No traffic in the last 7 days for this model.</p>
                )}
                <p className="text-xs text-muted-foreground">Usage is aggregated per model across all its deployments.</p>
              </section>

              <section>
                <h3 className="mb-1 text-sm font-semibold">Configuration</h3>
                <dl className="divide-y">
                  <DetailRow label="Public model name"><code className="font-mono text-xs">{d.publicName}</code></DetailRow>
                  <DetailRow label="Provider model">
                    <span className="inline-flex items-center gap-1"><code className="font-mono text-xs">{d.providerModel}</code><CopyButton value={d.providerModel} size="icon-xs" label="Provider model id copied" /></span>
                  </DetailRow>
                  <DetailRow label="Type">{deploymentTypeLabel[d.type]}</DetailRow>
                  <DetailRow label="Region">{d.region}</DetailRow>
                  <DetailRow label="RPM limit">{d.rpm ? num(d.rpm) : "No limit"}</DetailRow>
                  <DetailRow label="Pricing (per 1M)">{m ? `${usd(m.inputPrice)} in · ${m.outputPrice ? usd(m.outputPrice) : "—"} out` : "—"}</DetailRow>
                  <DetailRow label="Context window">{m ? num(m.contextWindow) : "—"} tokens</DetailRow>
                  <DetailRow label="Last updated">{dateFmt(d.updated)} · {d.updatedBy}</DetailRow>
                </dl>
              </section>

              <div className="flex flex-wrap gap-2">
                <Button onClick={onEdit}><Pencil /> Edit</Button>
                <Button variant="outline" onClick={() => onToggle(d.status !== "enabled")}><Power /> {d.status === "enabled" ? "Disable" : "Enable"}</Button>
                <Button variant="ghost" asChild>
                  <Link href={`/marketplace/${d.modelId}`}>Model page <ArrowUpRight /></Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
