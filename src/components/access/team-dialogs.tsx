"use client"

import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FormField } from "@/components/shared/form-field"
import { StatusBadge } from "@/components/shared/status-badge"
import { ModelMultiSelect, PersonAvatar, keyStatus, parseOptionalMoney } from "@/components/access/shared"
import { useAppState } from "@/providers/app-state"
import { CURRENT_ORG_ID, type Team } from "@/lib/gateway-data"
import { usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const TEAM_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

/** Keep a team's budget row (Budgets & Limits) in step with the team's monthly budget. */
export function useSyncTeamBudget() {
  const { budgets } = useAppState()
  return (teamId: string, amount: number) => {
    const b = budgets.items.find((x) => x.scope === "team" && x.targetId === teamId && x.period === "monthly")
    if (b) budgets.update(b.id, { amount })
    else budgets.add({ id: `bud_t_${teamId}`, scope: "team", targetId: teamId, amount, period: "monthly", warnAt: 80, enforcement: "soft", action: "warn", fallbackModel: null, enabled: true })
  }
}

/* -------------------- create / edit -------------------- */

export function TeamFormDialog({ open, team, onClose }: { open: boolean; team: Team | null; onClose: () => void }) {
  const { teams, audit } = useAppState()
  const syncBudget = useSyncTeamBudget()
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [models, setModels] = React.useState<string[]>([])
  const [budget, setBudget] = React.useState("")
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (!open) return
    setName(team?.name ?? "")
    setDescription(team?.description ?? "")
    setModels(team?.models ?? [])
    setBudget(team ? String(team.monthlyBudget) : "")
    setErrors({})
  }, [open, team])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const n = name.trim()
    if (n.length < 2 || n.length > 40) errs.name = "Use 2–40 characters."
    else if (teams.items.some((t) => t.id !== team?.id && t.name.toLowerCase() === n.toLowerCase())) errs.name = "A team with this name already exists."
    if (models.length === 0) errs.models = "Assign at least one model."
    const [amount, bErr] = parseOptionalMoney(budget, "Monthly budget")
    if (bErr) errs.budget = bErr
    else if (amount === null) errs.budget = "Set a monthly budget."
    if (Object.keys(errs).length) return setErrors(errs)

    if (team) {
      teams.update(team.id, { name: n, description: description.trim(), models, monthlyBudget: amount! })
      if (amount !== team.monthlyBudget) syncBudget(team.id, amount!)
      audit({ action: "Team updated", resource: n, description: amount !== team.monthlyBudget ? `Monthly budget ${usd(team.monthlyBudget, 0)} → ${usd(amount!, 0)}.` : "Details and model access updated.", category: "team" })
      toast.success(`${n} updated`)
    } else {
      const id = `team_${n.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${teams.items.length + 1}`
      teams.add({ id, name: n, orgId: CURRENT_ORG_ID, description: description.trim(), models, monthlyBudget: amount!, status: "active", created: new Date().toISOString(), color: TEAM_COLORS[teams.items.length % TEAM_COLORS.length] })
      syncBudget(id, amount!)
      audit({ action: "Team created", resource: n, description: `${models.length} models · ${usd(amount!, 0)}/mo budget.`, category: "team" })
      toast.success(`Team “${n}” created`, { description: "Add members and assign API keys next." })
    }
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-6" noValidate>
          <DialogHeader>
            <DialogTitle>{team ? `Edit ${team.name}` : "Create team"}</DialogTitle>
            <DialogDescription>Teams group members and API keys under shared model access and a monthly budget.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <FormField id="team-name" label="Team name" value={name} onChange={(e) => { setName(e.target.value); setErrors({}) }} error={errors.name} placeholder="e.g. Search" autoFocus />
            <div className="space-y-2">
              <Label htmlFor="team-desc" className="text-[13px]">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Textarea id="team-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="rounded-xl" placeholder="What does this team use AI for?" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="team-models" className="text-[13px]">Assigned models</Label>
              <ModelMultiSelect id="team-models" value={models} onChange={(m) => { setModels(m); setErrors({}) }} invalid={!!errors.models} />
              {errors.models && <p role="alert" className="text-[13px] text-danger">{errors.models}</p>}
            </div>
            <FormField id="team-budget" label="Monthly budget (USD)" inputMode="decimal" value={budget} onChange={(e) => { setBudget(e.target.value); setErrors({}) }} error={errors.budget} hint="Also appears under Budgets & Limits." />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit">{team ? "Save changes" : "Create team"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* -------------------- members -------------------- */

export function TeamMembersDialog({ team, onClose }: { team: Team | null; onClose: () => void }) {
  const { members, audit } = useAppState()
  const [selected, setSelected] = React.useState<string[]>([])

  React.useEffect(() => {
    if (team) setSelected(members.items.filter((m) => m.teamIds.includes(team.id)).map((m) => m.id))
    // only when the dialog opens for a team
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team?.id])

  const save = () => {
    if (!team) return
    const added: string[] = []
    const removed: string[] = []
    members.items.forEach((m) => {
      const was = m.teamIds.includes(team.id)
      const now = selected.includes(m.id)
      if (was && !now) {
        members.update(m.id, { teamIds: m.teamIds.filter((t) => t !== team.id) })
        removed.push(m.name)
      } else if (!was && now) {
        members.update(m.id, { teamIds: [...m.teamIds, team.id] })
        added.push(m.name)
      }
    })
    if (added.length || removed.length) {
      audit({ action: "Team members changed", resource: team.name, description: [added.length && `Added ${added.join(", ")}`, removed.length && `Removed ${removed.join(", ")}`].filter(Boolean).join(" · ") + ".", category: "team" })
      toast.success(`${team.name} members updated`, { description: `${added.length} added · ${removed.length} removed` })
    }
    onClose()
  }

  return (
    <Dialog open={!!team} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{team?.name} members</DialogTitle>
          <DialogDescription>Add or remove members. Members can use keys assigned to their teams.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y rounded-2xl border">
          {members.items.map((m) => {
            const on = selected.includes(m.id)
            return (
              <li key={m.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-surface/60">
                  <Checkbox checked={on} onCheckedChange={(c) => setSelected((s) => (c ? [...s, m.id] : s.filter((x) => x !== m.id)))} aria-label={`${on ? "Remove" : "Add"} ${m.name}`} />
                  <PersonAvatar name={m.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.email}</span>
                  </span>
                  <StatusBadge tone={m.status === "invited" ? "info" : "neutral"} dot={false}>{m.status === "invited" ? "Invited" : m.role}</StatusBadge>
                </label>
              </li>
            )
          })}
        </ul>
        <DialogFooter>
          <span className="mr-auto self-center text-xs text-muted-foreground">{selected.length} selected</span>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save members</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* -------------------- API keys -------------------- */

export function TeamKeysDialog({ team, onClose }: { team: Team | null; onClose: () => void }) {
  const { keys, updateKey, teams, audit } = useAppState()
  const [selected, setSelected] = React.useState<string[]>([])
  const assignable = keys.filter((k) => keyStatus(k) === "active")

  React.useEffect(() => {
    if (team) setSelected(keys.filter((k) => k.teamId === team.id).map((k) => k.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team?.id])

  const save = () => {
    if (!team) return
    let changed = 0
    assignable.forEach((k) => {
      const was = k.teamId === team.id
      const now = selected.includes(k.id)
      if (!was && now) {
        updateKey(k.id, { teamId: team.id })
        changed++
      } else if (was && !now) {
        updateKey(k.id, { teamId: null })
        changed++
      }
    })
    if (changed) {
      audit({ action: "Team API keys changed", resource: team.name, description: `${changed} key assignment${changed === 1 ? "" : "s"} changed.`, category: "team" })
      toast.success(`${team.name} API keys updated`)
    }
    onClose()
  }

  return (
    <Dialog open={!!team} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign API keys to {team?.name}</DialogTitle>
          <DialogDescription>A key belongs to one team. Moving a key changes which team budget it counts against from now on.</DialogDescription>
        </DialogHeader>
        {assignable.length === 0 ? (
          <p className="rounded-xl bg-surface p-4 text-sm text-muted-foreground">There are no active keys to assign.</p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {assignable.map((k) => {
              const on = selected.includes(k.id)
              const other = k.teamId && k.teamId !== team?.id ? teams.get(k.teamId)?.name : null
              return (
                <li key={k.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-surface/60">
                    <Checkbox checked={on} onCheckedChange={(c) => setSelected((s) => (c ? [...s, k.id] : s.filter((x) => x !== k.id)))} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{k.name}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">{k.prefix}••••</span>
                    </span>
                    {other && <span className={cn("text-xs", on ? "text-warning" : "text-muted-foreground")}>{on ? `moves from ${other}` : other}</span>}
                  </label>
                </li>
              )
            })}
          </ul>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={assignable.length === 0}>Save keys</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* -------------------- models -------------------- */

export function TeamModelsDialog({ team, onClose }: { team: Team | null; onClose: () => void }) {
  const { teams, audit } = useAppState()
  const [models, setModels] = React.useState<string[]>([])
  const [error, setError] = React.useState("")
  React.useEffect(() => {
    if (team) setModels(team.models)
    setError("")
  }, [team])
  const save = () => {
    if (!team) return
    if (models.length === 0) return setError("Assign at least one model.")
    teams.update(team.id, { models })
    audit({ action: "Team models changed", resource: team.name, description: `${models.length} models assigned.`, category: "team" })
    toast.success(`${team.name} now has access to ${models.length} models`)
    onClose()
  }
  return (
    <Dialog open={!!team} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign models to {team?.name}</DialogTitle>
          <DialogDescription>Keys set to “all team models” follow this list.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="team-model-picker" className="text-[13px]">Models</Label>
          <ModelMultiSelect id="team-model-picker" value={models} onChange={(m) => { setModels(m); setError("") }} invalid={!!error} />
          {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save models</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* -------------------- budget -------------------- */

export function TeamBudgetDialog({ team, spend, onClose }: { team: Team | null; spend: number; onClose: () => void }) {
  const { teams, audit } = useAppState()
  const syncBudget = useSyncTeamBudget()
  const [value, setValue] = React.useState("")
  const [error, setError] = React.useState("")
  React.useEffect(() => {
    if (team) setValue(String(team.monthlyBudget))
    setError("")
  }, [team])
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!team) return
    const [amount, err] = parseOptionalMoney(value, "Budget")
    if (err || amount === null) return setError(err || "Enter a budget.")
    teams.update(team.id, { monthlyBudget: amount })
    syncBudget(team.id, amount)
    audit({ action: "Team budget changed", resource: team.name, description: `Monthly budget ${usd(team.monthlyBudget, 0)} → ${usd(amount, 0)}.`, category: "budget" })
    toast.success(`${team.name} budget set to ${usd(amount, 0)}/month`)
    onClose()
  }
  const n = Number(value)
  const pct = n > 0 ? (spend / n) * 100 : 0
  return (
    <Dialog open={!!team} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={save} className="space-y-6" noValidate>
          <DialogHeader>
            <DialogTitle>Change {team?.name} budget</DialogTitle>
            <DialogDescription>Month-to-date spend is {usd(spend)}. Enforcement is simulated in this demo.</DialogDescription>
          </DialogHeader>
          <FormField id="team-budget-amount" label="Monthly budget (USD)" inputMode="decimal" value={value} onChange={(e) => { setValue(e.target.value); setError("") }} error={error} autoFocus />
          {n > 0 && (
            <p className={cn("text-sm", pct >= 100 ? "text-danger" : pct >= 80 ? "text-warning" : "text-muted-foreground")}>
              {pct >= 100 ? "Already over this budget — new requests would hit the team’s limit action." : `${pct.toFixed(0)}% of this budget is already used.`}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save budget</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
