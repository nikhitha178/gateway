"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { DeploymentType, RoutingStrategy } from "@/lib/gateway-data"
import { cn } from "@/lib/utils"

/** Compact labelled Select used for table filters. */
export function FilterSelect({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn("h-9 w-full rounded-xl sm:w-40", className)}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  )
}

/** Small labelled metric used inside cards and sheets. */
export function MiniStat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "danger" | "warning" | "success" }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 truncate font-medium tabular", tone === "danger" && "text-danger", tone === "warning" && "text-warning", tone === "success" && "text-success")}>{value}</dd>
    </div>
  )
}

export const deploymentTypeLabel: Record<DeploymentType, string> = {
  chat: "Chat",
  reasoning: "Reasoning",
  embedding: "Embedding",
  image: "Image",
  audio: "Audio",
  multimodal: "Multimodal",
}

export const regions = ["us-east-1", "us-west-2", "eu-west-1", "ca-central-1", "ap-southeast-1", "global"]

export const strategyTone: Record<RoutingStrategy, "navy" | "gold" | "info" | "success" | "warning" | "neutral"> = {
  simple: "neutral",
  priority: "navy",
  "lowest-cost": "success",
  latency: "info",
  "load-balance": "gold",
  fallback: "warning",
}

/** Pill shown next to simulated operational data. */
export function SimulatedNote({ children = "Simulated health", className }: { children?: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground", className)}>
      <span className="size-1.5 rounded-full bg-icon-gold" aria-hidden />
      {children}
    </span>
  )
}

export const slugOk = (s: string) => /^[a-z0-9][a-z0-9-_.]{1,47}$/.test(s)

export const healthTone: Record<"healthy" | "degraded" | "down", "success" | "warning" | "danger"> = { healthy: "success", degraded: "warning", down: "danger" }
