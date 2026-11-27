"use client"

import * as React from "react"
import { ArrowRight, Ban, Bell, CircleCheck, Hourglass, Pencil, Plus, Route, ShieldCheck, TriangleAlert, Trash2, WalletCards, Zap } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { IconTile, ICON_STROKE } from "@/components/shared/icon-tile"
import { BudgetDialog } from "@/components/controls/budget-dialog"
import { levelText, scopeMeta, SimulationNote, targetName, UsageBar, type ControlScope, type Level } from "@/components/controls/shared"
import { periodSpend } from "@/lib/analytics"
import { CURRENT_ORG_ID, type Budget } from "@/lib/gateway-data"
import { modelById, NOW } from "@/lib/mock-data"
import { useAppState } from "@/providers/app-state"
import { usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const periodLabel = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" } as const
const spendWindow = { daily: "today so far", weekly: "last 7 days", monthly: "month to date" } as const

function resetText(period: Budget["period"]) {
  const now = new Date(NOW)
  if (period === "daily") return "Resets daily at 00:00 UTC"
  if (period === "weekly") {
    const daysToMonday = ((8 - now.getUTCDay()) % 7) || 7
    const next = new Date(NOW + daysToMonday * 86_400_000)
    return `Resets Mon, ${next.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`
  }
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
  return `Resets ${next.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`
}

type Row = Budget & { name: string; spend: number; remaining: number; pct: number; level: Level }

const actionMeta = {
  warn: { label: "Warn", icon: Bell, tone: "info" as const },
  block: { label: "Block", icon: Ban, tone: "danger" as const },
  throttle: { label: "Throttle", icon: Hourglass, tone: "warning" as const },
  fallback: { label: "Fallback", icon: Route, tone: "gold" as const },
}

export default function BudgetsPage() {
  const { budgets, teams, keys, audit } = useAppState()
  const [level, setLevel] = React.useState<"all" | ControlScope>("all")
  const [dialog, setDialog] = React.useState<{ open: boolean; budget?: Budget }>({ open: false })
  const [toDelete, setToDelete] = React.useState<Row | null>(null)
  const [selectedId, setSelectedId] = React.useState<string>("bud_t_platform")

  const rows: Row[] = budgets.items.map((b) => {
    const spend = periodSpend(b.scope, b.targetId, b.period)
    const pct = b.amount > 0 ? (spend / b.amount) * 100 : 0
    const level: Level = pct >= 100 ? "danger" : pct >= b.warnAt ? "warning" : "ok"
    return { ...b, name: targetName(b.scope, b.targetId, teams.items, keys), spend, remaining: Math.max(0, Math.round((b.amount - spend) * 100) / 100), pct, level }
  })
  const visible = rows.filter((r) => level === "all" || r.scope === level)
  const active = rows.filter((r) => r.enabled)
  const orgBudget = rows.find((r) => r.scope === "organization" && r.targetId === CURRENT_ORG_ID && r.period === "monthly")
  const warning = active.filter((r) => r.level === "warning").length
  const exceeded = active.filter((r) => r.level === "danger").length
  const selected = rows.find((r) => r.id === selectedId) ?? rows[0]

  const save = (b: Budget) => {
    const name = targetName(b.scope, b.targetId, teams.items, keys)
    if (budgets.get(b.id)) {
      budgets.update(b.id, b)
      audit({ action: "Budget updated", resource: name, description: `${periodLabel[b.period]} budget ${usd(b.amount)} · ${b.enforcement} limit · ${b.action}.`, category: "budget" })
      toast.success("Budget updated", { description: `${name} · ${usd(b.amount)} ${b.period}` })
    } else {
      budgets.add(b)
      audit({ action: "Budget created", resource: name, description: `${periodLabel[b.period]} budget ${usd(b.amount)} · warn at ${b.warnAt}%.`, category: "budget" })
      toast.success("Budget created", { description: `${name} · ${usd(b.amount)} ${b.period}` })
      setSelectedId(b.id)
    }
    setDialog({ open: false })
  }

  const toggle = (r: Row, enabled: boolean) => {
    budgets.update(r.id, { enabled })
    audit({ action: enabled ? "Budget enabled" : "Budget disabled", resource: r.name, description: `${periodLabel[r.period]} budget ${usd(r.amount)}.`, category: "budget" })
    toast(enabled ? "Budget enabled" : "Budget disabled", { description: r.name })
  }

  const simulate = (r: Row) => {
    const name = r.name
    if (!r.enabled) return toast("Budget is disabled", { description: `Requests for ${name} are not checked against this budget.` })
    if (r.enforcement === "soft" || r.action === "warn") return toast.warning("Simulated: request allowed with warning", { description: `${name} is at 100% — owners notified, request served normally.` })
    if (r.action === "block") return toast.error("Simulated: 429 budget_exceeded", { description: `Request for ${name} rejected until the budget resets (${resetText(r.period).replace("Resets ", "")}).` })
    if (r.action === "throttle") return toast.warning("Simulated: request queued", { description: `${name} throttled to 10% of its normal RPM; request served after a short delay.` })
    return toast.success("Simulated: served by fallback model", { description: `${name} request routed to ${modelById(r.fallbackModel ?? "")?.name ?? "the fallback model"} at lower cost.` })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Budgets & Limits"
        description="Spending caps for the organization, teams, API keys and models — with warnings and an action at the limit."
        actions={
          <Button onClick={() => setDialog({ open: true })}>
            <Plus /> Create budget
          </Button>
        }
      />

      <SimulationNote>
        <strong className="font-semibold">Budget enforcement is simulated in this demo — no requests are actually blocked.</strong> Current spend is computed from the same demo usage data as Usage and Cost Analytics.
      </SimulationNote>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Org budget used · MTD"
          value={orgBudget ? `${orgBudget.pct.toFixed(1)}%` : "—"}
          icon={WalletCards}
          tone={orgBudget?.level === "danger" ? "danger" : orgBudget?.level === "warning" ? "warning" : "navy"}
          hint={orgBudget ? `${usd(orgBudget.spend)} of ${usd(orgBudget.amount)}` : "No organization budget"}
        />
        <StatCard label="At warning threshold" value={warning} icon={TriangleAlert} tone={warning ? "warning" : "neutral"} hint="Enabled budgets past their warn %" />
        <StatCard label="Exceeded" value={exceeded} icon={Ban} tone={exceeded ? "danger" : "success"} hint={exceeded ? "Limit action is applied" : "No budget at 100%"} />
        <StatCard label="Org remaining this month" value={orgBudget ? usd(orgBudget.remaining) : "—"} icon={CircleCheck} tone="success" hint={resetText("monthly")} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SectionCard
          title="Budgets"
          description={`${visible.length} of ${rows.length} budgets`}
          icon={WalletCards}
          action={
            <div role="radiogroup" aria-label="Filter by level" className="flex max-w-full flex-wrap gap-1 rounded-xl bg-surface p-1">
              {(["all", "organization", "team", "key", "model"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={level === l}
                  onClick={() => setLevel(l)}
                  className={cn("rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground", level === l && "bg-elevated text-foreground shadow-soft")}
                >
                  {l === "all" ? "All" : scopeMeta[l].label}
                </button>
              ))}
            </div>
          }
        >
          {visible.length === 0 ? (
            <EmptyState icon={WalletCards} title="No budgets at this level" description="Create a budget to cap spend and get warned before it runs out." action={<Button variant="outline" onClick={() => setDialog({ open: true })}><Plus /> Create budget</Button>} />
          ) : (
            <ul className="divide-y">
              {visible.map((r) => {
                const meta = scopeMeta[r.scope]
                const am = actionMeta[r.enforcement === "soft" ? "warn" : r.action]
                return (
                  <li key={r.id} className={cn("group flex flex-col gap-4 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center", !r.enabled && "opacity-60")}>
                    <button type="button" onClick={() => setSelectedId(r.id)} className="flex min-w-0 flex-1 items-start gap-3 rounded-xl text-left" aria-label={`Show limit behaviour for ${r.name}`}>
                      <IconTile icon={meta.icon} tone={r.id === selected?.id ? "solid" : meta.tone} />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="truncate font-medium">{r.name}</span>
                          <span className="text-xs text-muted-foreground">{meta.label} · {periodLabel[r.period]}</span>
                          {!r.enabled ? <StatusBadge tone="neutral">Disabled</StatusBadge> : r.level === "danger" ? <StatusBadge tone="danger">Exceeded</StatusBadge> : r.level === "warning" ? <StatusBadge tone="warning">Warning</StatusBadge> : <StatusBadge tone="success">On track</StatusBadge>}
                        </div>
                        <UsageBar pct={r.pct} level={r.enabled ? r.level : "ok"} label={`${r.name} budget used`} />
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="tabular">
                            <span className={cn("font-semibold", r.enabled ? levelText[r.level] : "")}>{r.pct.toFixed(1)}%</span> · {usd(r.spend)} of {usd(r.amount)} ({spendWindow[r.period]})
                          </span>
                          <span className="tabular">{usd(r.remaining)} left · {resetText(r.period)}</span>
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-2 pl-[52px] lg:pl-0">
                      <StatusBadge tone={am.tone} dot={false} className="gap-1">
                        <am.icon className="size-3" strokeWidth={ICON_STROKE} aria-hidden /> {r.enforcement === "soft" ? "Soft · warn" : am.label}
                      </StatusBadge>
                      <Switch checked={r.enabled} onCheckedChange={(v) => toggle(r, v)} aria-label={`${r.enabled ? "Disable" : "Enable"} budget for ${r.name}`} />
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit budget for ${r.name}`} onClick={() => setDialog({ open: true, budget: budgets.get(r.id) })}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete budget for ${r.name}`} className="text-muted-foreground hover:text-danger" onClick={() => setToDelete(r)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </SectionCard>

        {selected && <LimitExplainer row={selected} rows={rows} onSelect={setSelectedId} onSimulate={simulate} />}
      </div>

      <BudgetDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} budget={dialog.budget} onSave={save} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this budget?</AlertDialogTitle>
            <AlertDialogDescription>
              The {toDelete && periodLabel[toDelete.period].toLowerCase()} budget for <strong>{toDelete?.name}</strong> ({toDelete && usd(toDelete.amount)}) will be removed. Spend will no longer be capped at this level.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (!toDelete) return
                budgets.remove(toDelete.id)
                audit({ action: "Budget deleted", resource: toDelete.name, description: `${periodLabel[toDelete.period]} budget ${usd(toDelete.amount)} removed.`, category: "budget" })
                toast.success("Budget deleted", { description: toDelete.name })
                setToDelete(null)
              }}
            >
              Delete budget
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ---------------- "What happens at the limit" ---------------- */

function LimitExplainer({ row, rows, onSelect, onSimulate }: { row: Row; rows: Row[]; onSelect: (id: string) => void; onSimulate: (r: Row) => void }) {
  const action = row.enforcement === "soft" ? "warn" : row.action
  const outcome = {
    warn: { icon: Bell, tone: "info" as const, title: "Request allowed", body: "Owners get an alert; traffic keeps flowing." },
    block: { icon: Ban, tone: "danger" as const, title: "429 budget_exceeded", body: `Rejected until the budget resets.` },
    throttle: { icon: Hourglass, tone: "warning" as const, title: "Queued & throttled", body: "Served at a reduced RPM to slow spend." },
    fallback: { icon: Route, tone: "gold" as const, title: `Served by ${modelById(row.fallbackModel ?? "")?.name ?? "fallback"}`, body: "Routed to the cheaper fallback model." },
  }[action]
  const steps = [
    { icon: Zap, tone: "navy" as const, title: "Incoming request", body: `${scopeMeta[row.scope].label}: ${row.name}` },
    { icon: ShieldCheck, tone: "navy" as const, title: "Budget check", body: `${usd(row.amount)} ${row.period} · warn at ${row.warnAt}%` },
    outcome,
  ]
  return (
    <SectionCard title="What happens at the limit" description="Pick a budget to see its configured behaviour." icon={Route} tone="gold" className="self-start xl:sticky xl:top-24">
      <div className="space-y-5">
        <Select value={row.id} onValueChange={onSelect}>
          <SelectTrigger className="w-full" aria-label="Budget to explain"><SelectValue /></SelectTrigger>
          <SelectContent>
            {rows.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name} · {periodLabel[r.period]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <ol className="relative space-y-3" aria-label="Request flow at 100% of the budget">
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex items-start gap-3">
              {i < steps.length - 1 && <span aria-hidden className="absolute top-10 left-[19px] h-[calc(100%-28px)] w-px bg-border" />}
              <IconTile icon={s.icon} tone={s.tone} size="md" />
              <div className="min-w-0 pt-0.5">
                <p className="text-sm font-medium">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.body}</p>
              </div>
              {i < steps.length - 1 && <ArrowRight aria-hidden className="sr-only" />}
            </li>
          ))}
        </ol>

        <div className="rounded-xl bg-surface px-3 py-2.5 text-xs text-muted-foreground">
          Now at <span className={cn("font-semibold tabular", levelText[row.level])}>{row.pct.toFixed(1)}%</span> ({usd(row.spend)} {spendWindow[row.period]}). {row.enforcement === "soft" ? "Soft limit — alerts only." : "Hard limit — the action above applies at 100%."}
        </div>

        <Button variant="outline" className="w-full" onClick={() => onSimulate(row)}>
          <Zap className="text-icon-gold" /> Simulate request at 100%
        </Button>
      </div>
    </SectionCard>
  )
}
