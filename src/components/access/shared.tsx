"use client"

import * as React from "react"
import { Check, ChevronsUpDown, X } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import type { Tone } from "@/components/shared/status-badge"
import { modelById, models, NOW } from "@/lib/mock-data"
import { deployedModelIds, type VirtualKey } from "@/lib/gateway-data"
import { dateFmt, initials } from "@/lib/format"
import { cn } from "@/lib/utils"

const DAY = 86_400_000

/** "5m ago", "3d ago", or a date — relative to the demo clock. */
export function relative(iso: string | null) {
  if (!iso) return "Never"
  const diff = NOW - new Date(iso).getTime()
  if (diff < 60_000) return "Just now"
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return d < 30 ? `${d}d ago` : dateFmt(iso)
}

export const envTone: Record<VirtualKey["environment"], Tone> = { production: "navy", staging: "gold", development: "neutral" }

/** Status that also accounts for an expiry date that has passed. */
export function keyStatus(k: VirtualKey): VirtualKey["status"] {
  if (k.status === "revoked") return "revoked"
  if (k.status === "expired" || (k.expires && new Date(k.expires).getTime() < NOW)) return "expired"
  return "active"
}

/** Days until expiry (negative = already expired), or null if it never expires. */
export function daysToExpiry(k: VirtualKey) {
  if (!k.expires) return null
  return Math.ceil((new Date(k.expires).getTime() - NOW) / DAY)
}

export const isoInDays = (days: number) => new Date(NOW + days * DAY).toISOString()

/** Spend / limit bar with warning ≥80% and danger ≥100%. */
export function UsageBar({ value, max, className, label }: { value: number; max: number | null; className?: string; label?: string }) {
  if (!max) {
    return <div className={cn("h-1.5 w-full rounded-full bg-surface", className)} aria-hidden />
  }
  const pct = (value / max) * 100
  const tone = pct >= 100 ? "bg-danger" : pct >= 80 ? "bg-warning" : "bg-navy"
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.min(pct, 100))}
      aria-label={label ?? `${Math.round(pct)}% used`}
    >
      <div className={cn("h-full rounded-full transition-[width]", tone)} style={{ width: `${Math.min(100, Math.max(pct, 2))}%` }} />
    </div>
  )
}

export const usageTone = (value: number, max: number | null): Tone => {
  if (!max) return "neutral"
  const pct = (value / max) * 100
  return pct >= 100 ? "danger" : pct >= 80 ? "warning" : "success"
}

export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-icon-navy-bg text-[11px] font-semibold text-icon-navy ring-1 ring-gold/15", className)}>{initials(name)}</span>
}

/** Models offered in pickers: deployed ones first, then the rest of the catalogue. */
export const modelOptions = [...models]
  .filter((m) => m.availability !== "unavailable" || deployedModelIds.includes(m.id))
  .sort((a, b) => Number(deployedModelIds.includes(b.id)) - Number(deployedModelIds.includes(a.id)) || b.popularity - a.popularity)

export function ModelChips({ ids, max = 2, empty = "All models" }: { ids: string[]; max?: number; empty?: string }) {
  if (!ids.length) return <span className="text-xs text-muted-foreground">{empty}</span>
  const shown = ids.slice(0, max)
  return (
    <div className="flex flex-wrap items-center gap-1">
      {shown.map((id) => (
        <span key={id} className="inline-flex items-center gap-1 rounded-md bg-icon-gold-bg px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap">
          {modelById(id)?.name ?? id}
        </span>
      ))}
      {ids.length > max && <span className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">+{ids.length - max}</span>}
    </div>
  )
}

/** Searchable multi-select for models (Popover + Command). */
export function ModelMultiSelect({ id, value, onChange, invalid, allowedIds }: { id: string; value: string[]; onChange: (ids: string[]) => void; invalid?: boolean; allowedIds?: string[] }) {
  const [open, setOpen] = React.useState(false)
  const options = allowedIds ? modelOptions.filter((m) => allowedIds.includes(m.id)) : modelOptions
  const toggle = (mid: string) => onChange(value.includes(mid) ? value.filter((x) => x !== mid) : [...value, mid])
  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            data-invalid={invalid || undefined}
            aria-expanded={open}
            aria-haspopup="listbox"
            className="flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-background px-3.5 text-left text-[15px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[invalid]:border-destructive"
          >
            <span className={cn("truncate", !value.length && "text-muted-foreground")}>{value.length ? `${value.length} model${value.length === 1 ? "" : "s"} selected` : "Select models…"}</span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
          <Command>
            <CommandInput placeholder="Search models…" />
            <CommandList>
              <CommandEmpty>No models found.</CommandEmpty>
              <CommandGroup>
                {options.map((m) => {
                  const on = value.includes(m.id)
                  return (
                    <CommandItem key={m.id} value={`${m.name} ${m.id}`} onSelect={() => toggle(m.id)}>
                      <ProviderAvatar providerId={m.providerId} size="sm" />
                      <span className="flex-1 truncate">{m.name}</span>
                      {deployedModelIds.includes(m.id) && <span className="text-[10px] text-muted-foreground">deployed</span>}
                      <Check className={cn("size-4", on ? "opacity-100" : "opacity-0")} />
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((mid) => (
            <span key={mid} className="inline-flex items-center gap-1 rounded-md bg-icon-gold-bg py-0.5 pr-0.5 pl-2 text-xs font-medium">
              {modelById(mid)?.name ?? mid}
              <button type="button" onClick={() => toggle(mid)} aria-label={`Remove ${modelById(mid)?.name ?? mid}`} className="grid size-5 place-items-center rounded hover:bg-surface">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/** Small labelled stat used in sheets. */
export function MiniStat({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-2xl bg-surface p-3", className)}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 truncate font-semibold tracking-tight tabular">{value}</div>
    </div>
  )
}

export function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  )
}

/** Parse an optional positive integer field. Returns [value, error]. */
export function parseOptionalInt(raw: string, label: string, max = 100_000_000): [number | null, string] {
  const t = raw.trim().replace(/,/g, "")
  if (!t) return [null, ""]
  const n = Number(t)
  if (!Number.isInteger(n) || n <= 0) return [null, `${label} must be a whole number above 0.`]
  if (n > max) return [null, `${label} can’t exceed ${max.toLocaleString("en-US")}.`]
  return [n, ""]
}

/** Parse an optional positive money field. */
export function parseOptionalMoney(raw: string, label: string, max = 1_000_000): [number | null, string] {
  const t = raw.trim().replace(/[$,]/g, "")
  if (!t) return [null, ""]
  const n = Number(t)
  if (Number.isNaN(n) || n <= 0) return [null, `${label} must be greater than 0.`]
  if (n > max) return [null, `${label} can’t exceed $${max.toLocaleString("en-US")}.`]
  return [Math.round(n * 100) / 100, ""]
}
