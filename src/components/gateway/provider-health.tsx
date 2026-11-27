import type { CircuitState, Provider } from "@/lib/mock-data"
import { dayLabel } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

const circuitSteps: CircuitState[] = ["closed", "half-open", "open"]

export function CircuitIndicator({ state }: { state: CircuitState }) {
  const tone = { closed: "bg-success", "half-open": "bg-warning", open: "bg-danger" }
  return (
    <div className="flex items-center gap-2" role="img" aria-label={`Circuit breaker ${state}`}>
      <div className="flex gap-1" aria-hidden>
        {circuitSteps.map((s) => (
          <span key={s} className={cn("h-1.5 w-5 rounded-full", s === state ? tone[s] : "bg-surface ring-1 ring-border")} />
        ))}
      </div>
      <span className="text-xs font-medium capitalize">{state === "half-open" ? "Half-open" : state}</span>
    </div>
  )
}

export type DayHealth = { ago: number; date: string; uptime: number; state: "ok" | "degraded" | "outage" | "maintenance" }

/**
 * Deterministic 14-day health history derived from the provider's current status
 * (no randomness). Matches the demo story: Google degraded for the last 4 days,
 * DeepSeek in outage today, Cohere in maintenance.
 */
export function healthHistory(p: Provider, days = 14): DayHealth[] {
  return Array.from({ length: days }, (_, i) => {
    const ago = days - 1 - i
    const wobble = (Math.sin((ago + p.id.length) * 1.7) + 1) / 2 // 0..1
    let state: DayHealth["state"] = "ok"
    let uptime = Math.min(100, p.uptime + (100 - p.uptime) * 0.6 * wobble)
    if (p.status === "degraded" && ago <= 3) {
      state = "degraded"
      uptime = 98.6 + wobble
    }
    if (p.status === "outage" && ago <= 1) {
      state = "outage"
      uptime = ago === 0 ? 71.4 : 94.2
    }
    if (p.status === "maintenance" && ago === 0) {
      state = "maintenance"
      uptime = 99.2
    }
    if (p.id === "openai" && ago === 5) {
      state = "degraded"
      uptime = 99.4
    }
    return { ago, date: dayLabel(ago), uptime: +uptime.toFixed(2), state }
  })
}

const barTone: Record<DayHealth["state"], string> = { ok: "bg-success", degraded: "bg-warning", outage: "bg-danger", maintenance: "bg-info" }

export function HealthBars({ history, compact }: { history: DayHealth[]; compact?: boolean }) {
  return (
    <div>
      <ol className={cn("flex items-end gap-1", compact ? "h-6" : "h-14")} aria-label="Daily uptime, oldest to newest">
        {history.map((d) => (
          <li key={d.ago} className="flex h-full flex-1 items-end" title={`${d.date}: ${d.uptime}% uptime (${d.state})`}>
            <span className={cn("w-full rounded-sm", barTone[d.state])} style={{ height: `${Math.max(18, 100 - (100 - d.uptime) * 12)}%` }} />
            <span className="sr-only">{`${d.date}: ${d.uptime}% uptime, ${d.state}`}</span>
          </li>
        ))}
      </ol>
      {!compact && (
        <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
          <span>{history[0]?.date}</span>
          <span>Today</span>
        </div>
      )}
    </div>
  )
}
