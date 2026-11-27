"use client"

import * as React from "react"
import { Ban, EyeOff, KeyRound, Lock, type LucideIcon, MessageSquareWarning, ScanFace, ShieldAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/shared/form-field"
import { CURRENT_ORG_ID, guardrailTypeMeta, type Guardrail, type GuardrailType } from "@/lib/gateway-data"
import { useAppState } from "@/providers/app-state"

export const guardrailIcons: Record<GuardrailType, LucideIcon> = {
  pii: ScanFace,
  masking: EyeOff,
  "prompt-injection": ShieldAlert,
  secrets: KeyRound,
  moderation: MessageSquareWarning,
  toxicity: Ban,
  "model-access": Lock,
}

export const modeMeta: Record<Guardrail["mode"], { label: string; tone: "danger" | "gold" | "warning" | "neutral"; hint: string }> = {
  block: { label: "Block", tone: "danger", hint: "Reject the request" },
  mask: { label: "Mask", tone: "gold", hint: "Redact matches, then forward" },
  flag: { label: "Flag", tone: "warning", hint: "Allow and mark for review" },
  log: { label: "Log only", tone: "neutral", hint: "Record the score silently" },
}

type Draft = { name: string; type: GuardrailType; description: string; stage: Guardrail["stage"]; scopeKind: Guardrail["scope"]["kind"]; ids: string[]; mode: Guardrail["mode"]; threshold: number; enabled: boolean }

const fromGuardrail = (g?: Guardrail): Draft =>
  g
    ? { name: g.name, type: g.type, description: g.description, stage: g.stage, scopeKind: g.scope.kind, ids: g.scope.ids, mode: g.mode, threshold: g.threshold, enabled: g.enabled }
    : { name: "", type: "pii", description: "", stage: "input", scopeKind: "organization", ids: [CURRENT_ORG_ID], mode: "flag", threshold: 0.7, enabled: true }

export function GuardrailDialog({ open, onOpenChange, guardrail, existingNames, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; guardrail?: Guardrail; existingNames: string[]; onSave: (g: Guardrail) => void }) {
  const { teams, keys } = useAppState()
  const [d, setD] = React.useState<Draft>(fromGuardrail(guardrail))
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (open) {
      setD(fromGuardrail(guardrail))
      setErrors({})
    }
  }, [open, guardrail])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    setErrors((e) => ({ ...e, [k]: "" }))
  }

  const scopeTargets = d.scopeKind === "team" ? teams.items.map((t) => ({ id: t.id, label: t.name })) : d.scopeKind === "key" ? keys.filter((k) => k.status === "active").map((k) => ({ id: k.id, label: k.name })) : []

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const name = d.name.trim()
    if (name.length < 3) errs.name = "Name must be at least 3 characters."
    else if (existingNames.some((n) => n.toLowerCase() === name.toLowerCase() && n !== guardrail?.name)) errs.name = "A guardrail with this name already exists."
    if (d.scopeKind !== "organization" && d.ids.length === 0) errs.ids = `Select at least one ${d.scopeKind === "team" ? "team" : "API key"}.`
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return
    onSave({
      id: guardrail?.id ?? `gr_${Date.now()}`,
      name,
      type: d.type,
      description: d.description.trim() || guardrailTypeMeta[d.type],
      stage: d.stage,
      scope: { kind: d.scopeKind, ids: d.scopeKind === "organization" ? [CURRENT_ORG_ID] : d.ids },
      mode: d.mode,
      threshold: Math.round(d.threshold * 100) / 100,
      enabled: d.enabled,
      updated: new Date().toISOString(),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>{guardrail ? "Edit guardrail" : "Add guardrail"}</DialogTitle>
            <DialogDescription>Guardrails are simulated in this demo — no content is actually scanned.</DialogDescription>
          </DialogHeader>

          <FormField id="gr-name" label="Name" placeholder="e.g. Block leaked credentials" value={d.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="gr-type" className="text-[13px]">Type</Label>
              <Select value={d.type} onValueChange={(v) => set("type", v as GuardrailType)}>
                <SelectTrigger id="gr-type" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(guardrailTypeMeta) as GuardrailType[]).map((t) => (
                    <SelectItem key={t} value={t}>{guardrailTypeMeta[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="gr-stage" className="text-[13px]">Runs on</Label>
              <Select value={d.stage} onValueChange={(v) => set("stage", v as Guardrail["stage"])}>
                <SelectTrigger id="gr-stage" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="input">Input (prompt)</SelectItem>
                  <SelectItem value="output">Output (response)</SelectItem>
                  <SelectItem value="both">Input &amp; output</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="gr-desc" className="text-[13px]">Description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="gr-desc" rows={2} value={d.description} onChange={(e) => set("description", e.target.value)} placeholder="What does this guardrail check?" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="gr-scope" className="text-[13px]">Scope</Label>
            <Select value={d.scopeKind} onValueChange={(v) => setD((x) => ({ ...x, scopeKind: v as Draft["scopeKind"], ids: v === "organization" ? [CURRENT_ORG_ID] : [] }))}>
              <SelectTrigger id="gr-scope" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="organization">Whole organization</SelectItem>
                <SelectItem value="team">Specific teams</SelectItem>
                <SelectItem value="key">Specific API keys</SelectItem>
              </SelectContent>
            </Select>
            {scopeTargets.length > 0 && (
              <fieldset className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
                <legend className="sr-only">{d.scopeKind === "team" ? "Teams" : "API keys"}</legend>
                {scopeTargets.map((t) => (
                  <Label key={t.id} className="flex items-center gap-2 text-sm font-normal">
                    <Checkbox checked={d.ids.includes(t.id)} onCheckedChange={(c) => set("ids", c ? [...d.ids, t.id] : d.ids.filter((x) => x !== t.id))} />
                    {t.label}
                  </Label>
                ))}
              </fieldset>
            )}
            {errors.ids && <p role="alert" className="text-[13px] text-danger">{errors.ids}</p>}
          </div>

          <div className="space-y-2">
            <p className="text-[13px] font-medium">Mode</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Mode">
              {(Object.keys(modeMeta) as Guardrail["mode"][]).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={d.mode === m} onClick={() => set("mode", m)} className={`rounded-xl border p-2.5 text-left text-sm transition-colors ${d.mode === m ? "border-navy bg-icon-navy-bg/60 ring-1 ring-navy/30" : "hover:bg-surface"}`}>
                  <span className="block font-medium">{modeMeta[m].label}</span>
                  <span className="text-[11px] leading-tight text-muted-foreground">{modeMeta[m].hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <Label htmlFor="gr-threshold">Trigger threshold</Label>
              <span className="font-semibold tabular">{d.threshold.toFixed(2)}</span>
            </div>
            <Slider id="gr-threshold" min={0} max={1} step={0.05} value={[d.threshold]} onValueChange={([v]) => set("threshold", v)} aria-label="Trigger threshold" />
            <p className="text-xs text-muted-foreground">Requests scoring at or above this value trigger the guardrail. Lower = stricter.</p>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
            <Label htmlFor="gr-enabled" className="text-sm">Enabled</Label>
            <Switch id="gr-enabled" checked={d.enabled} onCheckedChange={(v) => set("enabled", v)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{guardrail ? "Save configuration" : "Add guardrail"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
