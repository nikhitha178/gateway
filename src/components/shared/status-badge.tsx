import { cn } from "@/lib/utils"

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "gold" | "navy"

const tones: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  neutral: "bg-surface text-muted-foreground",
  gold: "bg-gold-soft text-warning",
  navy: "bg-navy-soft text-navy",
}

const statusTone: Record<string, Tone> = {
  operational: "success", active: "success", available: "success", completed: "success", paid: "success", matched: "success", approved: "success", closed: "success", "200": "success",
  resolved: "info", trial: "info", preview: "info", maintenance: "info",
  degraded: "warning", limited: "warning", pending: "warning", open: "warning", "half-open": "warning", "429": "warning", warning: "warning",
  outage: "danger", unavailable: "danger", failed: "danger", overdue: "danger", mismatch: "danger", rejected: "danger", suspended: "danger", critical: "danger",
  "400": "danger", "401": "danger", "408": "danger", "500": "danger", "503": "danger",
  revoked: "neutral", void: "neutral", info: "neutral",
  // gateway states
  enabled: "success", healthy: "success", success: "success", passed: "success",
  draft: "info", invited: "info", masked: "info",
  flagged: "warning", expiring: "warning",
  disabled: "neutral", expired: "neutral",
  down: "danger", blocked: "danger", exceeded: "danger", invalid: "danger",
}

const labels: Record<string, string> = { "half-open": "Half-open" }

export function StatusBadge({ status, tone, children, dot = true, className }: { status?: string; tone?: Tone; children?: React.ReactNode; dot?: boolean; className?: string }) {
  const t = tone ?? (status ? statusTone[status] ?? "neutral" : "neutral")
  const text = children ?? (status ? labels[status] ?? status.charAt(0).toUpperCase() + status.slice(1) : null)
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", tones[t], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {text}
    </span>
  )
}
