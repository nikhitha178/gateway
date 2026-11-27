"use client"

import * as React from "react"
import { Activity, Ban, CircleCheck, History, Lock, Pencil, Plus, SearchX, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { SimulationNote } from "@/components/controls/shared"
import { GuardrailDialog, guardrailIcons, modeMeta } from "@/components/controls/guardrail-dialog"
import { EvaluationSheet } from "@/components/controls/evaluation-sheet"
import { deployedModelIds, guardrailStats, guardrailTypeMeta, type Guardrail } from "@/lib/gateway-data"
import { modelById } from "@/lib/mock-data"
import { useAppState } from "@/providers/app-state"
import { compact, dateFmt, num } from "@/lib/format"
import { cn } from "@/lib/utils"

const stageLabel = { input: "Input", output: "Output", both: "Input & output" } as const

export default function GuardrailsPage() {
  const { guardrails, teams, keys, audit } = useAppState()
  const [q, setQ] = React.useState("")
  const [dialog, setDialog] = React.useState<{ open: boolean; guardrail?: Guardrail }>({ open: false })
  const [history, setHistory] = React.useState<Guardrail | null>(null)
  const [confirmOff, setConfirmOff] = React.useState<Guardrail | null>(null)

  // 30-day stats for seeded guardrails; new ones have no history yet
  const statsFor = (g: Guardrail) => {
    const s = guardrailStats.find((x) => x.id === g.id)
    if (!s || !g.enabled) return { evaluations: 0, hits: 0, blocked: 0 }
    return { ...s, blocked: g.mode === "block" ? s.hits : 0 }
  }
  const all = guardrails.items.map((g) => ({ g, s: statsFor(g) }))
  const evaluations = all.reduce((sum, x) => sum + x.s.evaluations, 0)
  const hits = all.reduce((sum, x) => sum + x.s.hits, 0)
  const blocked = all.reduce((sum, x) => sum + x.s.blocked, 0)
  const passRate = evaluations ? (1 - hits / evaluations) * 100 : 100
  const activeCount = guardrails.items.filter((g) => g.enabled).length

  const scopeText = (g: Guardrail) => {
    if (g.scope.kind === "organization") return "Whole organization"
    const names = g.scope.ids.map((id) => (g.scope.kind === "team" ? teams.get(id)?.name : keys.find((k) => k.id === id)?.name) ?? id)
    return `${g.scope.kind === "team" ? "Teams" : "Keys"}: ${names.join(", ")}`
  }

  const visible = all.filter(({ g }) => !q.trim() || `${g.name} ${guardrailTypeMeta[g.type]} ${g.mode}`.toLowerCase().includes(q.trim().toLowerCase()))

  const setEnabled = (g: Guardrail, enabled: boolean) => {
    guardrails.update(g.id, { enabled, updated: new Date().toISOString() })
    audit({ action: enabled ? "Guardrail enabled" : "Guardrail disabled", resource: g.name, description: `${guardrailTypeMeta[g.type]} · mode ${modeMeta[g.mode].label.toLowerCase()}.`, category: "guardrail" })
    toast(enabled ? "Guardrail enabled" : "Guardrail disabled", { description: g.name })
  }

  const save = (g: Guardrail) => {
    if (guardrails.get(g.id)) {
      guardrails.update(g.id, g)
      audit({ action: "Guardrail updated", resource: g.name, description: `Mode ${modeMeta[g.mode].label.toLowerCase()} · threshold ${g.threshold.toFixed(2)} · ${stageLabel[g.stage].toLowerCase()}.`, category: "guardrail" })
      toast.success("Configuration saved", { description: g.name })
    } else {
      guardrails.add(g)
      audit({ action: "Guardrail added", resource: g.name, description: `${guardrailTypeMeta[g.type]} · ${modeMeta[g.mode].label.toLowerCase()}.`, category: "guardrail" })
      toast.success("Guardrail added", { description: `${g.name} — evaluations will appear as demo traffic is simulated.` })
    }
    setDialog({ open: false })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Guardrails & Policies"
        description="Checks that run on prompts and responses as they pass through the gateway, plus which teams may call which models."
        actions={
          <Button onClick={() => setDialog({ open: true })}>
            <Plus /> Add guardrail
          </Button>
        }
      />

      <SimulationNote>
        <strong className="font-semibold">Guardrail evaluations are simulated — no real content scanning takes place.</strong> Counts are derived from demo request volume over the last 30 days.
      </SimulationNote>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Evaluations · 30 days" value={compact(evaluations)} icon={Activity} hint={`${num(hits)} triggered`} />
        <StatCard label="Blocked requests" value={num(blocked)} icon={Ban} tone="danger" hint="By guardrails in block mode" />
        <StatCard label="Pass rate" value={`${passRate.toFixed(2)}%`} icon={CircleCheck} tone="success" hint="Evaluations not triggered" />
        <StatCard label="Active guardrails" value={`${activeCount} / ${guardrails.items.length}`} icon={ShieldCheck} tone="gold" hint={`${guardrails.items.length - activeCount} disabled`} />
      </div>

      <SectionCard
        title="Guardrails"
        description={`${visible.length} of ${guardrails.items.length}`}
        icon={ShieldCheck}
        action={<SearchInput value={q} onChange={setQ} placeholder="Search guardrails…" label="Search guardrails" className="sm:w-64" />}
      >
        {visible.length === 0 ? (
          <EmptyState icon={SearchX} title="No guardrails match" description="Try a different search term." action={<Button variant="outline" onClick={() => setQ("")}>Clear search</Button>} />
        ) : (
          <DataTable minWidth={980}>
            <thead>
              <tr>
                <Th>Guardrail</Th>
                <Th>Stage</Th>
                <Th>Scope</Th>
                <Th>Mode</Th>
                <Th align="right">Triggered · 30d</Th>
                <Th>Updated</Th>
                <Th>Status</Th>
                <Th className="sr-only">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ g, s }) => {
                const Icon = guardrailIcons[g.type]
                return (
                  <Tr key={g.id} className={cn(!g.enabled && "opacity-60")}>
                    <Td>
                      <div className="flex max-w-xs items-start gap-3">
                        <IconTile icon={Icon} tone={g.enabled ? (g.mode === "block" ? "navy" : "gold") : "neutral"} />
                        <div className="min-w-0">
                          <p className="font-medium">{g.name}</p>
                          <p className="text-xs text-muted-foreground">{guardrailTypeMeta[g.type]}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{stageLabel[g.stage]}</Td>
                    <Td className="max-w-52 text-muted-foreground"><span className="line-clamp-2 text-xs">{scopeText(g)}</span></Td>
                    <Td>
                      <StatusBadge tone={modeMeta[g.mode].tone}>{modeMeta[g.mode].label}</StatusBadge>
                      <p className="mt-1 text-[11px] text-muted-foreground tabular">≥ {g.threshold.toFixed(2)}</p>
                    </Td>
                    <Td align="right">
                      {g.enabled ? (
                        <>
                          <span className="font-medium">{num(s.hits)}</span>
                          <span className="block text-[11px] text-muted-foreground">of {compact(s.evaluations)}</span>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">Off</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{dateFmt(g.updated)}</Td>
                    <Td>
                      <Switch
                        checked={g.enabled}
                        onCheckedChange={(v) => (!v && g.mode === "block" ? setConfirmOff(g) : setEnabled(g, v))}
                        aria-label={`${g.enabled ? "Disable" : "Enable"} ${g.name}`}
                      />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setHistory(g)}>
                          <History /> History
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${g.name}`} onClick={() => setDialog({ open: true, guardrail: g })}>
                          <Pencil />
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

      <ModelAccessMatrix />

      <GuardrailDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} guardrail={dialog.guardrail} existingNames={guardrails.items.map((g) => g.name)} onSave={save} />
      <EvaluationSheet guardrail={history} onOpenChange={(o) => !o && setHistory(null)} />

      <AlertDialog open={!!confirmOff} onOpenChange={(o) => !o && setConfirmOff(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable a blocking guardrail?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{confirmOff?.name}</strong> currently blocks matching requests. While it&apos;s disabled, those requests would reach the provider unchecked (in this simulation).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep enabled</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (confirmOff) setEnabled(confirmOff, false)
                setConfirmOff(null)
              }}
            >
              Disable guardrail
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ---------------- Model access policies (teams × deployed models) ---------------- */

function ModelAccessMatrix() {
  const { teams, audit } = useAppState()
  const toggle = (teamId: string, modelId: string, allowed: boolean) => {
    const t = teams.get(teamId)
    if (!t) return
    const models = allowed ? [...t.models, modelId] : t.models.filter((m) => m !== modelId)
    teams.update(teamId, { models })
    const name = modelById(modelId)?.name ?? modelId
    audit({ action: allowed ? "Model access granted" : "Model access revoked", resource: t.name, description: `${name} ${allowed ? "added to" : "removed from"} allowed models.`, category: "security" })
    toast.success(allowed ? "Access granted" : "Access revoked", { description: `${t.name} · ${name}` })
  }

  return (
    <SectionCard title="Model access policies" description="Which teams may call each deployed model. Requests outside a team’s list are rejected by the access policy (simulated)." icon={Lock} tone="gold">
      <DataTable minWidth={760}>
        <thead>
          <tr>
            <Th>Model</Th>
            {teams.items.map((t) => (
              <Th key={t.id} align="center">{t.name}</Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {deployedModelIds.map((id) => {
            const m = modelById(id)
            if (!m) return null
            return (
              <Tr key={id}>
                <Td>
                  <div className="flex items-center gap-2.5">
                    <ProviderAvatar providerId={m.providerId} size="sm" />
                    <span className="font-medium">{m.name}</span>
                  </div>
                </Td>
                {teams.items.map((t) => {
                  const allowed = t.models.includes(id)
                  return (
                    <Td key={t.id} align="center">
                      <Checkbox
                        checked={allowed}
                        onCheckedChange={(c) => toggle(t.id, id, !!c)}
                        disabled={t.status === "disabled"}
                        aria-label={`${t.name} may call ${m.name}`}
                        className="data-[state=checked]:border-navy data-[state=checked]:bg-navy dark:data-[state=checked]:text-black"
                      />
                    </Td>
                  )
                })}
              </Tr>
            )
          })}
        </tbody>
      </DataTable>
    </SectionCard>
  )
}
