"use client"

import { Boxes, Building2, FlaskConical, KeyRound, type LucideIcon, Users } from "lucide-react"
import { modelById, orgs } from "@/lib/mock-data"
import { CURRENT_ORG_ID, deployedModelIds, type Team, type VirtualKey } from "@/lib/gateway-data"
import { cn } from "@/lib/utils"

export type ControlScope = "organization" | "team" | "key" | "model"

export const scopeMeta: Record<ControlScope, { label: string; icon: LucideIcon; tone: "navy" | "gold" }> = {
  organization: { label: "Organization", icon: Building2, tone: "navy" },
  team: { label: "Team", icon: Users, tone: "navy" },
  key: { label: "API key", icon: KeyRound, tone: "navy" },
  model: { label: "Model", icon: Boxes, tone: "gold" },
}

/** Resolve a scope target to a display name using live app state (teams/keys may be edited). */
export function targetName(scope: ControlScope, id: string, teams: Team[], keys: VirtualKey[]) {
  switch (scope) {
    case "organization":
      return orgs.find((o) => o.id === id)?.name ?? id
    case "team":
      return teams.find((t) => t.id === id)?.name ?? id
    case "key":
      return keys.find((k) => k.id === id)?.name ?? id
    case "model":
      return modelById(id)?.name ?? id
  }
}

/** Selectable targets for a scope. */
export function targetOptions(scope: ControlScope, teams: Team[], keys: VirtualKey[]) {
  switch (scope) {
    case "organization":
      return [{ value: CURRENT_ORG_ID, label: orgs.find((o) => o.id === CURRENT_ORG_ID)?.name ?? "Organization" }]
    case "team":
      return teams.map((t) => ({ value: t.id, label: t.name }))
    case "key":
      return keys.filter((k) => k.status === "active").map((k) => ({ value: k.id, label: k.name }))
    case "model":
      return deployedModelIds.map((id) => ({ value: id, label: modelById(id)?.name ?? id }))
  }
}

export type Level = "ok" | "warning" | "danger"

/** Colored usage bar. `pct` may exceed 100 — the bar caps at full width. */
export function UsageBar({ pct, level, label, className }: { pct: number; level: Level; label: string; className?: string }) {
  const color = level === "danger" ? "bg-danger" : level === "warning" ? "bg-warning" : "bg-success"
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.min(pct, 100))}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.min(100, Math.max(pct, pct > 0 ? 2 : 0))}%` }} />
    </div>
  )
}

export const levelText: Record<Level, string> = { ok: "text-success", warning: "text-warning", danger: "text-danger" }

/** Simulation notice shown on every controls page. */
export function SimulationNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-2xl border border-gold/25 bg-icon-gold-bg/60 px-4 py-3 text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-icon-gold" strokeWidth={1.75} aria-hidden />
      <p className="text-foreground/80">{children}</p>
    </div>
  )
}

export const isPositiveInt = (s: string) => /^\d+$/.test(s.trim()) && Number(s) > 0
