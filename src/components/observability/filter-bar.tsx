"use client"

import * as React from "react"
import { CalendarDays, RotateCcw, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ICON_STROKE } from "@/components/shared/icon-tile"
import { RANGES, RANGE_OPTIONS, rangeCaption, type FactFilter, type RangeKey } from "@/lib/analytics"
import { CURRENT_ORG_ID, teams, usageFacts, virtualKeys } from "@/lib/gateway-data"
import { modelById, orgs, providerById } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

/** Filter state shared by Usage, Latency & Errors and Cost Analytics. */
export interface ObsFilters {
  range: RangeKey
  modelId: string | null
  providerId: string | null
  teamId: string | null
  keyId: string | null
  orgId: string | null
}

export const defaultFilters: ObsFilters = { range: "30d", modelId: null, providerId: null, teamId: null, keyId: null, orgId: null }

export const toFactFilter = (f: ObsFilters): FactFilter => ({ range: f.range, modelId: f.modelId, providerId: f.providerId, teamId: f.teamId, keyId: f.keyId, orgId: f.orgId })

export function useObsFilters(initial: Partial<ObsFilters> = {}) {
  const [filters, setFilters] = React.useState<ObsFilters>({ ...defaultFilters, ...initial })
  const set = React.useCallback(<K extends keyof ObsFilters>(k: K, v: ObsFilters[K]) => setFilters((f) => ({ ...f, [k]: v })), [])
  const reset = React.useCallback(() => setFilters({ ...defaultFilters, ...initial }), [initial])
  return { filters, set, reset, factFilter: toFactFilter(filters) }
}

/** Human-readable label for the active filters, used in CSV filenames and captions. */
export function describeFilters(f: ObsFilters) {
  const parts = [RANGES[f.range].label]
  if (f.modelId) parts.push(modelById(f.modelId)?.name ?? f.modelId)
  if (f.providerId) parts.push(providerById(f.providerId).name)
  if (f.teamId) parts.push(teams.find((t) => t.id === f.teamId)?.name ?? f.teamId)
  if (f.keyId) parts.push(virtualKeys.find((k) => k.id === f.keyId)?.name ?? f.keyId)
  if (f.orgId) parts.push(orgs.find((o) => o.id === f.orgId)?.name ?? f.orgId)
  return parts.join(" · ")
}

export const filtersSlug = (f: ObsFilters) => describeFilters(f).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

// Option lists come from the usage dataset so every option can actually return data.
const modelOptions = [...new Set(usageFacts.map((f) => f.modelId))].map((id) => ({ value: id, label: modelById(id)?.name ?? id, group: providerById(modelById(id)!.providerId).name })).sort((a, b) => a.label.localeCompare(b.label))
const providerOptions = [...new Set(usageFacts.map((f) => f.providerId))].map((id) => ({ value: id, label: providerById(id).name })).sort((a, b) => a.label.localeCompare(b.label))
const teamOptions = teams.map((t) => ({ value: t.id, label: t.name }))
const keyOptions = virtualKeys.filter((k) => usageFacts.some((f) => f.keyId === k.id)).map((k) => ({ value: k.id, label: k.name }))
const orgOptions = orgs.map((o) => ({ value: o.id, label: o.name, hasUsage: o.id === CURRENT_ORG_ID }))

const ALL = "__all"

function FilterSelect({ label, value, onChange, options, width = "w-40", allLabel }: { label: string; value: string | null; onChange: (v: string | null) => void; options: { value: string; label: string; hint?: string }[]; width?: string; allLabel: string }) {
  return (
    <Select value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? null : v)}>
      <SelectTrigger size="sm" className={cn(width, "bg-background", value && "border-gold/50 bg-icon-gold-bg/40")} aria-label={label}>
        <SelectValue placeholder={allLabel} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        <SelectGroup>
          <SelectLabel>{label}</SelectLabel>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
              {o.hint && <span className="text-xs text-muted-foreground"> · {o.hint}</span>}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

export function FilterBar({ filters, set, reset, extra, className }: { filters: ObsFilters; set: <K extends keyof ObsFilters>(k: K, v: ObsFilters[K]) => void; reset: () => void; extra?: React.ReactNode; className?: string }) {
  const chips: { key: keyof ObsFilters; label: string }[] = []
  if (filters.modelId) chips.push({ key: "modelId", label: `Model: ${modelById(filters.modelId)?.name ?? filters.modelId}` })
  if (filters.providerId) chips.push({ key: "providerId", label: `Provider: ${providerById(filters.providerId).name}` })
  if (filters.teamId) chips.push({ key: "teamId", label: `Team: ${teams.find((t) => t.id === filters.teamId)?.name}` })
  if (filters.keyId) chips.push({ key: "keyId", label: `Key: ${virtualKeys.find((k) => k.id === filters.keyId)?.name}` })
  if (filters.orgId) chips.push({ key: "orgId", label: `Org: ${orgs.find((o) => o.id === filters.orgId)?.name}` })
  const dirty = chips.length > 0 || filters.range !== defaultFilters.range
  const orgWithoutUsage = filters.orgId && filters.orgId !== CURRENT_ORG_ID

  return (
    <div className={cn("space-y-3 rounded-2xl border bg-card p-3 shadow-soft sm:p-4", className)} role="search" aria-label="Analytics filters">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={filters.range} onValueChange={(v) => set("range", v as RangeKey)}>
          <SelectTrigger size="sm" className="w-44 bg-background font-medium" aria-label="Date range">
            <CalendarDays className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FilterSelect label="Model" allLabel="All models" value={filters.modelId} onChange={(v) => set("modelId", v)} options={modelOptions} width="w-44" />
        <FilterSelect label="Provider" allLabel="All providers" value={filters.providerId} onChange={(v) => set("providerId", v)} options={providerOptions} />
        <FilterSelect label="Team" allLabel="All teams" value={filters.teamId} onChange={(v) => set("teamId", v)} options={teamOptions} width="w-36" />
        <FilterSelect label="API key" allLabel="All API keys" value={filters.keyId} onChange={(v) => set("keyId", v)} options={keyOptions} width="w-44" />
        <FilterSelect label="Organization" allLabel="All organizations" value={filters.orgId} onChange={(v) => set("orgId", v)} options={orgOptions.map((o) => ({ value: o.value, label: o.label, hint: o.hasUsage ? undefined : "no demo traffic" }))} width="w-48" />
        <div className="ml-auto flex items-center gap-2">
          {extra}
          <Button variant="ghost" size="sm" onClick={reset} disabled={!dirty}>
            <RotateCcw /> Reset
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-soft px-2.5 py-1 font-medium text-navy">
          {RANGES[filters.range].label} · {rangeCaption(filters.range)}
        </span>
        {chips.map((c) => (
          <span key={c.key} className="inline-flex items-center gap-1 rounded-full bg-icon-gold-bg py-1 pr-1 pl-2.5 font-medium ring-1 ring-gold/25">
            {c.label}
            <button type="button" onClick={() => set(c.key, null as never)} aria-label={`Remove filter ${c.label}`} className="grid size-4 place-items-center rounded-full hover:bg-background">
              <X className="size-3" />
            </button>
          </span>
        ))}
        {orgWithoutUsage && <span className="text-muted-foreground">Only Northwind Labs has traffic in this demo dataset.</span>}
      </div>
    </div>
  )
}
