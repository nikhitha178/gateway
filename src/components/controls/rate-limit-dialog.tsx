"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { FormField } from "@/components/shared/form-field"
import { isPositiveInt, scopeMeta, targetOptions, type ControlScope } from "@/components/controls/shared"
import type { RateLimit } from "@/lib/gateway-data"
import { useAppState } from "@/providers/app-state"
import { cn } from "@/lib/utils"

type Draft = { scope: ControlScope; targetId: string; rpm: string; tpm: string; rpd: string; concurrent: string; action: RateLimit["action"]; enabled: boolean }

const fromLimit = (l?: RateLimit): Draft =>
  l
    ? { scope: l.scope, targetId: l.targetId, rpm: String(l.rpm), tpm: String(l.tpm), rpd: l.rpd ? String(l.rpd) : "", concurrent: String(l.concurrent), action: l.action, enabled: l.enabled }
    : { scope: "key", targetId: "", rpm: "", tpm: "", rpd: "", concurrent: "", action: "reject", enabled: true }

export function RateLimitDialog({ open, onOpenChange, limit, existing, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; limit?: RateLimit; existing: RateLimit[]; onSave: (l: RateLimit) => void }) {
  const { teams, keys } = useAppState()
  const [d, setD] = React.useState<Draft>(fromLimit(limit))
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (open) {
      setD(fromLimit(limit))
      setErrors({})
    }
  }, [open, limit])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    setErrors((e) => ({ ...e, [k]: "" }))
  }
  // a target may only have one limit
  const taken = new Set(existing.filter((l) => l.id !== limit?.id && l.scope === d.scope).map((l) => l.targetId))
  const options = targetOptions(d.scope, teams.items, keys).filter((o) => !taken.has(o.value))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!d.targetId) errs.targetId = "Choose what this limit applies to."
    if (!isPositiveInt(d.rpm)) errs.rpm = "Enter a whole number above 0."
    if (!isPositiveInt(d.tpm)) errs.tpm = "Enter a whole number above 0."
    else if (isPositiveInt(d.rpm) && Number(d.tpm) < Number(d.rpm)) errs.tpm = "TPM must be at least the RPM (each request uses ≥1 token)."
    if (d.rpd.trim() && !isPositiveInt(d.rpd)) errs.rpd = "Leave empty for no daily cap, or enter a whole number above 0."
    else if (d.rpd.trim() && isPositiveInt(d.rpm) && Number(d.rpd) < Number(d.rpm)) errs.rpd = "Daily requests must be at least the RPM."
    if (!isPositiveInt(d.concurrent)) errs.concurrent = "Enter a whole number above 0."
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return
    onSave({
      id: limit?.id ?? `rl_${Date.now()}`,
      scope: d.scope,
      targetId: d.targetId,
      rpm: Number(d.rpm),
      tpm: Number(d.tpm),
      rpd: d.rpd.trim() ? Number(d.rpd) : null,
      concurrent: Number(d.concurrent),
      action: d.action,
      enabled: d.enabled,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>{limit ? "Edit rate limit" : "Add rate limit"}</DialogTitle>
            <DialogDescription>Limits are simulated — they don&apos;t throttle real traffic.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rl-scope" className="text-[13px]">Scope</Label>
              <Select value={d.scope} disabled={!!limit} onValueChange={(v) => setD((x) => ({ ...x, scope: v as ControlScope, targetId: "" }))}>
                <SelectTrigger id="rl-scope" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(scopeMeta) as ControlScope[]).map((s) => (
                    <SelectItem key={s} value={s}>{scopeMeta[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rl-target" className="text-[13px]">Applies to</Label>
              <Select value={d.targetId} disabled={!!limit} onValueChange={(v) => set("targetId", v)}>
                <SelectTrigger id="rl-target" className="w-full" aria-invalid={!!errors.targetId}><SelectValue placeholder={options.length ? "Select target" : "All targets have a limit"} /></SelectTrigger>
                <SelectContent>
                  {(limit ? targetOptions(d.scope, teams.items, keys) : options).map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.targetId && <p role="alert" className="text-[13px] text-danger">{errors.targetId}</p>}
            </div>
            <FormField id="rl-rpm" label="Requests / minute (RPM)" inputMode="numeric" value={d.rpm} onChange={(e) => set("rpm", e.target.value)} error={errors.rpm} />
            <FormField id="rl-tpm" label="Tokens / minute (TPM)" inputMode="numeric" value={d.tpm} onChange={(e) => set("tpm", e.target.value)} error={errors.tpm} />
            <FormField id="rl-rpd" label="Requests / day" inputMode="numeric" placeholder="No daily cap" value={d.rpd} onChange={(e) => set("rpd", e.target.value)} error={errors.rpd} />
            <FormField id="rl-conc" label="Concurrent requests" inputMode="numeric" value={d.concurrent} onChange={(e) => set("concurrent", e.target.value)} error={errors.concurrent} />
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-medium">When the limit is hit</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Limit action">
              {([
                ["reject", "Reject with 429", "Client retries with backoff"],
                ["queue", "Queue briefly", "Wait up to 10s for capacity"],
              ] as const).map(([v, label, hint]) => (
                <button key={v} type="button" role="radio" aria-checked={d.action === v} onClick={() => set("action", v)} className={cn("rounded-xl border p-3 text-left text-sm transition-colors", d.action === v ? "border-navy bg-icon-navy-bg/60 ring-1 ring-navy/30" : "hover:bg-surface")}>
                  <span className="block font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
            <Label htmlFor="rl-enabled" className="text-sm">Limit enabled</Label>
            <Switch id="rl-enabled" checked={d.enabled} onCheckedChange={(v) => set("enabled", v)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{limit ? "Save changes" : "Add limit"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
