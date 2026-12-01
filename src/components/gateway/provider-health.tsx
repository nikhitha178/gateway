import type { CircuitState, Provider } from "@/lib/mock-data"
import { dayLabel } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

const circuitSteps: CircuitState[] = ["closed", "half-open", "open"]

export function CircuitIndicator({ state }: { state: CircuitState }) {
    // healthy (closed) stays neutral navy; only problem states get colour
  const tone = { closed: "bg-icon-navy", "half-open": "bg-warning", open: "bg-danger" }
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

// Small coloured squares: every day is readable at a glance, but the colour stays small.
const barTone: Record<DayHealth["state"], string> = { ok: "bg-success", degraded: "bg-warning", outage: "bg-danger", maintenance: "bg-info" }

export function HealthBars({ history, compact }: { history: DayHealth[]; compact?: boolean }) {
  return (
    <div>
      <ol className="flex items-center justify-between" aria-label="Daily uptime, oldest to newest">
        {history.map((d) => (
          <li key={d.ago} className="flex flex-1 justify-center" title={`${d.date}: ${d.uptime}% uptime (${d.state})`}>
            <span className={cn("rounded-[3px]", compact ? "size-2.5" : "size-3", barTone[d.state])} />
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
