"use client"

import * as React from "react"
import { Ban, Gauge, Pencil, Plus, SearchX, TriangleAlert, Trash2, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { IconTile } from "@/components/shared/icon-tile"
import { SearchInput } from "@/components/shared/search-input"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { RateLimitDialog } from "@/components/controls/rate-limit-dialog"
import { levelText, scopeMeta, SimulationNote, targetName, UsageBar, type ControlScope, type Level } from "@/components/controls/shared"
import { currentLoad, filterFacts, totals } from "@/lib/analytics"
import type { RateLimit } from "@/lib/gateway-data"
import { useAppState } from "@/providers/app-state"
import { compact, num } from "@/lib/format"
import { cn } from "@/lib/utils"

const levelOf = (pct: number): Level => (pct >= 95 ? "danger" : pct >= 80 ? "warning" : "ok")

type Row = RateLimit & { name: string; rpmUse: number; tpmUse: number; rpdUse: number; rpmPct: number; tpmPct: number; rpdPct: number; peakPct: number; level: Level }

export default function RateLimitsPage() {
  const { rateLimits, teams, keys, audit } = useAppState()
  const [scope, setScope] = React.useState<"all" | ControlScope>("all")
  const [q, setQ] = React.useState("")
  const [dialog, setDialog] = React.useState<{ open: boolean; limit?: RateLimit }>({ open: false })
  const [toDelete, setToDelete] = React.useState<Row | null>(null)

  const rows: Row[] = rateLimits.items.map((l) => {
    const load = currentLoad(l.scope, l.targetId)
    const rpmPct = (load.rpm / l.rpm) * 100
    const tpmPct = (load.tpm / l.tpm) * 100
    const rpdPct = l.rpd ? (load.rpd / l.rpd) * 100 : 0
    const peakPct = Math.max(rpmPct, tpmPct, rpdPct)
    return { ...l, name: targetName(l.scope, l.targetId, teams.items, keys), rpmUse: load.rpm, tpmUse: load.tpm, rpdUse: load.rpd, rpmPct, tpmPct, rpdPct, peakPct, level: levelOf(peakPct) }
  })
  const filtered = rows.filter((r) => (scope === "all" || r.scope === scope) && (!q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase())))
  const { sorted, headerProps } = useSort(filtered, "peakPct")

  const enabled = rows.filter((r) => r.enabled)
  const near = enabled.filter((r) => r.level === "warning").length
  const atLimit = enabled.filter((r) => r.level === "danger").length
  const est429 = Math.round(totals(filterFacts({ range: "today" })).errors * 0.35)

  const save = (l: RateLimit) => {
    const name = targetName(l.scope, l.targetId, teams.items, keys)
    if (rateLimits.get(l.id)) {
      rateLimits.update(l.id, l)
      audit({ action: "Rate limit updated", resource: name, description: `${num(l.rpm)} RPM · ${compact(l.tpm)} TPM · ${l.concurrent} concurrent.`, category: "budget" })
      toast.success("Rate limit updated", { description: name })
    } else {
      rateLimits.add(l)
      audit({ action: "Rate limit added", resource: name, description: `${num(l.rpm)} RPM · ${compact(l.tpm)} TPM.`, category: "budget" })
      toast.success("Rate limit added", { description: name })
    }
    setDialog({ open: false })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rate Limits"
        description="Requests-per-minute, tokens-per-minute, daily and concurrency caps per organization, team, key or model."
        actions={
          <Button onClick={() => setDialog({ open: true })}>
            <Plus /> Add limit
          </Button>
        }
      />

      <SimulationNote>
        Limits are simulated. <strong className="font-semibold">Current usage</strong> is the estimated peak per-minute load for today (demo traffic since 00:00 UTC), so you can see which limits are close to being hit.
      </SimulationNote>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Limits configured" value={rows.length} icon={Gauge} hint={`${enabled.length} enabled`} />
        <StatCard label="Near limit (≥80%)" value={near} icon={TriangleAlert} tone={near ? "warning" : "neutral"} hint="Peak RPM, TPM or daily use" />
        <StatCard label="At limit (≥95%)" value={atLimit} icon={Ban} tone={atLimit ? "danger" : "success"} hint={atLimit ? "Requests may be rejected" : "Headroom everywhere"} />
        <StatCard label="429s today (estimated)" value={num(est429)} icon={Zap} tone="info" hint="≈35% of today’s failed requests" />
      </div>

      <SectionCard
        title="Limits"
        description={`${filtered.length} of ${rows.length} limits`}
        icon={Gauge}
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div role="radiogroup" aria-label="Filter by scope" className="flex flex-wrap gap-1 rounded-xl bg-surface p-1">
              {(["all", "organization", "team", "key", "model"] as const).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={scope === s} onClick={() => setScope(s)} className={cn("rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground", scope === s && "bg-elevated text-foreground shadow-soft")}>
                  {s === "all" ? "All" : scopeMeta[s].label}
                </button>
              ))}
            </div>
            <SearchInput value={q} onChange={setQ} placeholder="Search targets…" label="Search rate limits" className="sm:w-56" />
          </div>
        }
      >
        {sorted.length === 0 ? (
          <EmptyState icon={SearchX} title="No limits match" description="Try another scope or clear the search." action={<Button variant="outline" onClick={() => { setScope("all"); setQ("") }}>Clear filters</Button>} />
        ) : (
          <DataTable minWidth={980}>
            <thead>
              <tr>
                <Th><SortHeader label="Target" {...headerProps("name")} /></Th>
                <Th><SortHeader label="RPM" {...headerProps("rpmPct")} /></Th>
                <Th><SortHeader label="TPM" {...headerProps("tpmPct")} /></Th>
                <Th>Requests / day</Th>
                <Th align="right">Concurrent</Th>
                <Th>At limit</Th>
                <Th>Status</Th>
                <Th className="sr-only">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const meta = scopeMeta[r.scope]
                return (
                  <Tr key={r.id} className={cn(!r.enabled && "opacity-60")}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <IconTile icon={meta.icon} tone={meta.tone} size="xs" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{r.name}</p>
                          <p className="text-xs text-muted-foreground">{meta.label}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="w-40">
                      <UsageCell use={r.rpmUse} limit={r.rpm} pct={r.rpmPct} label={`${r.name} RPM usage`} fmt={num} />
                    </Td>
                    <Td className="w-40">
                      <UsageCell use={r.tpmUse} limit={r.tpm} pct={r.tpmPct} label={`${r.name} TPM usage`} fmt={compact} />
                    </Td>
                    <Td className="w-40">
                      {r.rpd ? <UsageCell use={r.rpdUse} limit={r.rpd} pct={r.rpdPct} label={`${r.name} daily usage`} fmt={compact} /> : <span className="text-xs text-muted-foreground">No daily cap · {compact(r.rpdUse)} today</span>}
                    </Td>
                    <Td align="right">{num(r.concurrent)}</Td>
                    <Td>
                      <StatusBadge tone={r.action === "reject" ? "danger" : "info"} dot={false}>{r.action === "reject" ? "Reject · 429" : "Queue"}</StatusBadge>
                    </Td>
                    <Td>
                      <Switch
                        checked={r.enabled}
                        onCheckedChange={(v) => {
                          rateLimits.update(r.id, { enabled: v })
                          audit({ action: v ? "Rate limit enabled" : "Rate limit disabled", resource: r.name, description: `${num(r.rpm)} RPM · ${compact(r.tpm)} TPM.`, category: "budget" })
                          toast(v ? "Rate limit enabled" : "Rate limit disabled", { description: r.name })
                        }}
                        aria-label={`${r.enabled ? "Disable" : "Enable"} rate limit for ${r.name}`}
                      />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit rate limit for ${r.name}`} onClick={() => setDialog({ open: true, limit: rateLimits.get(r.id) })}>
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Delete rate limit for ${r.name}`} className="text-muted-foreground hover:text-danger" onClick={() => setToDelete(r)}>
                          <Trash2 />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                )
              })}
            </tbody>
          </DataTable>
        )}
      </SectionCard>

      <RateLimitDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} limit={dialog.limit} existing={rateLimits.items} onSave={save} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this rate limit?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{toDelete?.name}</strong> will no longer be capped at {toDelete && num(toDelete.rpm)} RPM. Higher-level limits (team or organization) still apply.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (!toDelete) return
                rateLimits.remove(toDelete.id)
                audit({ action: "Rate limit deleted", resource: toDelete.name, description: `${num(toDelete.rpm)} RPM limit removed.`, category: "budget" })
                toast.success("Rate limit deleted", { description: toDelete.name })
                setToDelete(null)
              }}
            >
              Delete limit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function UsageCell({ use, limit, pct, label, fmt }: { use: number; limit: number; pct: number; label: string; fmt: (n: number) => string }) {
  const level = levelOf(pct)
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="tabular">
          <span className="font-medium text-foreground">{fmt(use)}</span>
          <span className="text-muted-foreground"> / {fmt(limit)}</span>
        </span>
        <span className={cn("font-semibold tabular", levelText[level])}>{Math.round(pct)}%</span>
      </div>
      <UsageBar pct={pct} level={level} label={label} />
    </div>
  )
}
