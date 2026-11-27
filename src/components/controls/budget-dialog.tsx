"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { FormField } from "@/components/shared/form-field"
import { scopeMeta, targetOptions, type ControlScope } from "@/components/controls/shared"
import { deployedModelIds, type Budget, type BudgetPeriod, type LimitAction } from "@/lib/gateway-data"
import { modelById } from "@/lib/mock-data"
import { useAppState } from "@/providers/app-state"
import { cn } from "@/lib/utils"

const actions: { value: LimitAction; label: string; hint: string }[] = [
  { value: "warn", label: "Warn only", hint: "Notify owners; requests keep flowing." },
  { value: "block", label: "Block", hint: "Reject with 429 budget_exceeded." },
  { value: "throttle", label: "Throttle", hint: "Queue requests at a reduced RPM." },
  { value: "fallback", label: "Use fallback model", hint: "Serve with a cheaper model." },
]

type Draft = {
  scope: ControlScope
  targetId: string
  amount: string
  period: BudgetPeriod
  warnAt: number
  enforcement: "soft" | "hard"
  action: LimitAction
  fallbackModel: string
  enabled: boolean
}

const fromBudget = (b?: Budget): Draft =>
  b
    ? { scope: b.scope, targetId: b.targetId, amount: String(b.amount), period: b.period, warnAt: b.warnAt, enforcement: b.enforcement, action: b.action, fallbackModel: b.fallbackModel ?? "", enabled: b.enabled }
    : { scope: "team", targetId: "", amount: "", period: "monthly", warnAt: 80, enforcement: "hard", action: "warn", fallbackModel: "", enabled: true }

export function BudgetDialog({ open, onOpenChange, budget, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; budget?: Budget; onSave: (b: Budget) => void }) {
  const { teams, keys } = useAppState()
  const [d, setD] = React.useState<Draft>(fromBudget(budget))
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (open) {
      setD(fromBudget(budget))
      setErrors({})
    }
  }, [open, budget])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    setErrors((e) => ({ ...e, [k]: "" }))
  }
  const options = targetOptions(d.scope, teams.items, keys)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!d.targetId) errs.targetId = "Choose what this budget applies to."
    const amt = Number(d.amount)
    if (!d.amount.trim() || !Number.isFinite(amt) || amt <= 0) errs.amount = "Enter an amount greater than $0."
    else if (amt > 1_000_000) errs.amount = "Amount must be at most $1,000,000."
    if (d.action === "fallback" && !d.fallbackModel) errs.fallbackModel = "Pick the model to fall back to."
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return
    onSave({
      id: budget?.id ?? `bud_${Date.now()}`,
      scope: d.scope,
      targetId: d.targetId,
      amount: Math.round(amt * 100) / 100,
      period: d.period,
      warnAt: d.warnAt,
      enforcement: d.enforcement,
      action: d.enforcement === "soft" ? "warn" : d.action,
      fallbackModel: d.action === "fallback" && d.enforcement === "hard" ? d.fallbackModel : null,
      enabled: d.enabled,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>{budget ? "Edit budget" : "Create budget"}</DialogTitle>
            <DialogDescription>Spending caps are simulated in this demo — nothing is actually blocked.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="bud-scope" className="text-[13px]">Level</Label>
              <Select value={d.scope} onValueChange={(v) => setD((x) => ({ ...x, scope: v as ControlScope, targetId: "" }))}>
                <SelectTrigger id="bud-scope" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(scopeMeta) as ControlScope[]).map((s) => (
                    <SelectItem key={s} value={s}>{scopeMeta[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bud-target" className="text-[13px]">Applies to</Label>
              <Select value={d.targetId} onValueChange={(v) => set("targetId", v)}>
                <SelectTrigger id="bud-target" className="w-full" aria-invalid={!!errors.targetId}><SelectValue placeholder={`Select ${scopeMeta[d.scope].label.toLowerCase()}`} /></SelectTrigger>
                <SelectContent>
                  {options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.targetId && <p role="alert" className="text-[13px] text-danger">{errors.targetId}</p>}
            </div>
            <FormField id="bud-amount" label="Budget amount (USD)" inputMode="decimal" placeholder="500" value={d.amount} onChange={(e) => set("amount", e.target.value)} error={errors.amount} />
            <div className="space-y-2">
              <Label htmlFor="bud-period" className="text-[13px]">Reset period</Label>
              <Select value={d.period} onValueChange={(v) => set("period", v as BudgetPeriod)}>
                <SelectTrigger id="bud-period" className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <Label htmlFor="bud-warn">Warning threshold</Label>
              <span className="font-semibold tabular">{d.warnAt}%</span>
            </div>
            <Slider id="bud-warn" min={50} max={100} step={5} value={[d.warnAt]} onValueChange={([v]) => set("warnAt", v)} aria-label="Warning threshold percent" />
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-medium">Limit type</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Limit type">
              {(["soft", "hard"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={d.enforcement === m}
                  onClick={() => set("enforcement", m)}
                  className={cn("rounded-xl border p-3 text-left text-sm transition-colors", d.enforcement === m ? "border-navy bg-icon-navy-bg/60 ring-1 ring-navy/30" : "hover:bg-surface")}
                >
                  <span className="block font-medium">{m === "soft" ? "Soft limit" : "Hard limit"}</span>
                  <span className="text-xs text-muted-foreground">{m === "soft" ? "Alerts only" : "Applies an action at 100%"}</span>
                </button>
              ))}
            </div>
          </div>

          {d.enforcement === "hard" && (
            <div className="space-y-2">
              <p className="text-[13px] font-medium">At 100% of the budget</p>
              <RadioGroup value={d.action} onValueChange={(v) => set("action", v as LimitAction)} className="grid gap-2 sm:grid-cols-2">
                {actions.map((a) => (
                  <Label key={a.value} htmlFor={`act-${a.value}`} className={cn("flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 font-normal", d.action === a.value && "border-navy bg-icon-navy-bg/60")}>
                    <RadioGroupItem id={`act-${a.value}`} value={a.value} className="mt-0.5" />
                    <span>
                      <span className="block text-sm font-medium">{a.label}</span>
                      <span className="text-xs text-muted-foreground">{a.hint}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
              {d.action === "fallback" && (
                <div className="space-y-2 pt-1">
                  <Label htmlFor="bud-fallback" className="text-[13px]">Fallback model</Label>
                  <Select value={d.fallbackModel} onValueChange={(v) => set("fallbackModel", v)}>
                    <SelectTrigger id="bud-fallback" className="w-full" aria-invalid={!!errors.fallbackModel}><SelectValue placeholder="Select a cheaper model" /></SelectTrigger>
                    <SelectContent>
                      {deployedModelIds.map((id) => (
                        <SelectItem key={id} value={id}>{modelById(id)?.name ?? id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.fallbackModel && <p role="alert" className="text-[13px] text-danger">{errors.fallbackModel}</p>}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
            <Label htmlFor="bud-enabled" className="text-sm">Budget enabled</Label>
            <Switch id="bud-enabled" checked={d.enabled} onCheckedChange={(v) => set("enabled", v)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{budget ? "Save changes" : "Create budget"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
