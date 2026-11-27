"use client"

import * as React from "react"
import { FlaskConical, Hammer, Rocket } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/shared/form-field"
import { ModelMultiSelect, isoInDays, parseOptionalInt, parseOptionalMoney } from "@/components/access/shared"
import { useAppState, type NewKeyInput } from "@/providers/app-state"
import type { KeyPermission, VirtualKey } from "@/lib/gateway-data"
import { NOW } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export const PERMISSIONS: { id: KeyPermission; label: string; hint: string }[] = [
  { id: "chat", label: "Chat completions", hint: "/v1/chat/completions" },
  { id: "embeddings", label: "Embeddings", hint: "/v1/embeddings" },
  { id: "images", label: "Images", hint: "/v1/images" },
  { id: "audio", label: "Audio", hint: "/v1/audio" },
]

const ENVS: { id: VirtualKey["environment"]; label: string; desc: string; icon: typeof Rocket }[] = [
  { id: "production", label: "Production", desc: "Live traffic", icon: Rocket },
  { id: "staging", label: "Staging", desc: "Pre-release", icon: FlaskConical },
  { id: "development", label: "Development", desc: "Experiments", icon: Hammer },
]

export const EXPIRY_OPTIONS = [
  { value: "never", label: "Never expires" },
  { value: "30", label: "In 30 days" },
  { value: "90", label: "In 90 days" },
  { value: "365", label: "In 1 year" },
  { value: "custom", label: "Custom date…" },
]

export interface KeyFormValues {
  name: string
  owner: string
  teamId: string
  allTeamModels: boolean
  models: string[]
  permissions: KeyPermission[]
  budget: string
  rpm: string
  tpm: string
  environment: VirtualKey["environment"]
  expiry: string
  expiryDate: string
}

const toDateInput = (iso: string) => iso.slice(0, 10)

export function emptyKeyForm(owner: string, teamId: string): KeyFormValues {
  return { name: "", owner, teamId, allTeamModels: true, models: [], permissions: ["chat"], budget: "", rpm: "", tpm: "", environment: "production", expiry: "90", expiryDate: toDateInput(isoInDays(30)) }
}

export function keyToForm(k: VirtualKey): KeyFormValues {
  return {
    name: k.name,
    owner: k.owner,
    teamId: k.teamId ?? "none",
    allTeamModels: false,
    models: k.models,
    permissions: k.permissions,
    budget: k.budget ? String(k.budget) : "",
    rpm: k.rpm ? String(k.rpm) : "",
    tpm: k.tpm ? String(k.tpm) : "",
    environment: k.environment,
    expiry: k.expires ? "custom" : "never",
    expiryDate: k.expires ? toDateInput(k.expires) : toDateInput(isoInDays(30)),
  }
}

/** Validates the form. Returns the parsed key input, or field errors. */
export function validateKeyForm(v: KeyFormValues, existingNames: string[], teamModels: (teamId: string) => string[]): { input?: NewKeyInput; errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const name = v.name.trim()
  if (name.length < 3 || name.length > 40) errors.name = "Use 3–40 characters."
  else if (!/^[a-z0-9][a-z0-9-_.]*$/i.test(name)) errors.name = "Use letters, numbers, dashes, dots or underscores."
  else if (existingNames.some((n) => n.toLowerCase() === name.toLowerCase())) errors.name = "A key with this name already exists."
  if (!v.owner) errors.owner = "Choose an owner."
  const teamId = v.teamId === "none" ? null : v.teamId
  const models = v.allTeamModels ? (teamId ? teamModels(teamId) : []) : v.models
  if (!v.allTeamModels && models.length === 0) errors.models = "Pick at least one model, or allow all team models."
  if (v.allTeamModels && !teamId) errors.models = "“All team models” needs a team — pick a team or choose models."
  if (v.permissions.length === 0) errors.permissions = "Select at least one permission."
  const [budget, budgetErr] = parseOptionalMoney(v.budget, "Budget")
  if (budgetErr) errors.budget = budgetErr
  const [rpm, rpmErr] = parseOptionalInt(v.rpm, "RPM", 1_000_000)
  if (rpmErr) errors.rpm = rpmErr
  const [tpm, tpmErr] = parseOptionalInt(v.tpm, "TPM", 1_000_000_000)
  if (tpmErr) errors.tpm = tpmErr
  let expires: string | null = null
  if (v.expiry === "custom") {
    const t = new Date(`${v.expiryDate}T23:59:59Z`).getTime()
    if (!v.expiryDate || Number.isNaN(t)) errors.expiry = "Pick a date."
    else if (t <= NOW) errors.expiry = "Expiration must be in the future."
    else expires = new Date(t).toISOString()
  } else if (v.expiry !== "never") expires = isoInDays(Number(v.expiry))
  if (Object.keys(errors).length) return { errors }
  return { errors, input: { name, owner: v.owner, teamId, models, permissions: v.permissions, budget, rpm, tpm, environment: v.environment, expires } }
}

export function KeyFormFields({ v, set, errors, idPrefix, showEnvironment = true }: { v: KeyFormValues; set: (patch: Partial<KeyFormValues>) => void; errors: Record<string, string>; idPrefix: string; showEnvironment?: boolean }) {
  const { members, teams } = useAppState()
  const team = teams.items.find((t) => t.id === v.teamId)
  const fid = (s: string) => `${idPrefix}-${s}`
  return (
    <div className="space-y-5">
      <FormField id={fid("name")} label="Key name" placeholder="e.g. checkout-service" value={v.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} hint="Lowercase with dashes works best." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={fid("owner")} className="text-[13px]">Owner</Label>
          <Select value={v.owner} onValueChange={(owner) => set({ owner })}>
            <SelectTrigger id={fid("owner")} aria-invalid={!!errors.owner} className="h-11 w-full rounded-xl"><SelectValue placeholder="Choose owner" /></SelectTrigger>
            <SelectContent>
              {members.items.filter((m) => m.status === "active").map((m) => (
                <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.owner && <p role="alert" className="text-[13px] text-danger">{errors.owner}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor={fid("team")} className="text-[13px]">Team</Label>
          <Select value={v.teamId} onValueChange={(teamId) => set({ teamId })}>
            <SelectTrigger id={fid("team")} className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No team</SelectItem>
              {teams.items.map((t) => (
                <SelectItem key={t.id} value={t.id} disabled={t.status === "disabled"}>{t.name}{t.status === "disabled" ? " (disabled)" : ""}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <fieldset className="space-y-2.5">
        <legend className="text-[13px] font-medium">Allowed models</legend>
        <label className="flex items-center gap-2.5 text-sm">
          <Checkbox checked={v.allTeamModels} onCheckedChange={(c) => set({ allTeamModels: !!c })} />
          All models assigned to the team{team ? ` (${team.models.length})` : ""}
        </label>
        {!v.allTeamModels && <ModelMultiSelect id={fid("models")} value={v.models} onChange={(models) => set({ models })} invalid={!!errors.models} />}
        {errors.models && <p role="alert" className="text-[13px] text-danger">{errors.models}</p>}
      </fieldset>

      <fieldset className="space-y-2.5">
        <legend className="text-[13px] font-medium">Permissions</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PERMISSIONS.map((p) => {
            const on = v.permissions.includes(p.id)
            return (
              <label key={p.id} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors", on ? "border-navy/40 bg-icon-navy-bg/60" : "hover:bg-surface")}>
                <Checkbox checked={on} onCheckedChange={(c) => set({ permissions: c ? [...v.permissions, p.id] : v.permissions.filter((x) => x !== p.id) })} className="mt-0.5" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{p.label}</span>
                  <span className="block font-mono text-[11px] text-muted-foreground">{p.hint}</span>
                </span>
              </label>
            )
          })}
        </div>
        {errors.permissions && <p role="alert" className="text-[13px] text-danger">{errors.permissions}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id={fid("budget")} label="Monthly budget (USD)" inputMode="decimal" placeholder="No limit" value={v.budget} onChange={(e) => set({ budget: e.target.value })} error={errors.budget} />
        <FormField id={fid("rpm")} label="RPM limit" inputMode="numeric" placeholder="Unlimited" value={v.rpm} onChange={(e) => set({ rpm: e.target.value })} error={errors.rpm} />
        <FormField id={fid("tpm")} label="TPM limit" inputMode="numeric" placeholder="Unlimited" value={v.tpm} onChange={(e) => set({ tpm: e.target.value })} error={errors.tpm} />
      </div>

      {showEnvironment && (
        <fieldset className="space-y-2.5">
          <legend className="text-[13px] font-medium">Environment</legend>
          <RadioGroup value={v.environment} onValueChange={(e) => set({ environment: e as VirtualKey["environment"] })} className="grid gap-2 sm:grid-cols-3">
            {ENVS.map((e) => (
              <Label key={e.id} htmlFor={fid(`env-${e.id}`)} className={cn("flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 font-normal transition-colors", v.environment === e.id ? "border-navy/40 bg-icon-navy-bg/60" : "hover:bg-surface")}>
                <RadioGroupItem id={fid(`env-${e.id}`)} value={e.id} />
                <e.icon className="size-4 text-icon-navy" strokeWidth={1.75} aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{e.label}</span>
                  <span className="block text-xs text-muted-foreground">{e.desc}</span>
                </span>
              </Label>
            ))}
          </RadioGroup>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={fid("expiry")} className="text-[13px]">Expiration</Label>
          <Select value={v.expiry} onValueChange={(expiry) => set({ expiry })}>
            <SelectTrigger id={fid("expiry")} className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              {EXPIRY_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {v.expiry === "custom" && <FormField id={fid("expiry-date")} label="Expires on" type="date" value={v.expiryDate} onChange={(e) => set({ expiryDate: e.target.value })} error={errors.expiry} />}
      </div>
      {v.expiry !== "custom" && errors.expiry && <p role="alert" className="text-[13px] text-danger">{errors.expiry}</p>}
    </div>
  )
}
