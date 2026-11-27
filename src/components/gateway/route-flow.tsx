"use client"

import * as React from "react"
import { ArrowDown, ChevronRight, CircleCheck, CircleX, Inbox, Play, RotateCcw, Route as RouteIcon, Send } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { ICON_STROKE } from "@/components/shared/icon-tile"
import { strategyMeta, type RoutingConfig } from "@/lib/gateway-data"
import { modelById } from "@/lib/mock-data"
import { usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type Scenario = "idle" | "success" | "fallback"
type NodeState = "idle" | "active" | "done" | "failed" | "skipped"

/** Order targets for display: priority order, primary first. */
export const orderedTargets = (r: RoutingConfig) => [...r.targets].sort((a, b) => a.priority - b.priority)

/** Which target the selector picks first for this strategy (deterministic). */
function selectedFirst(r: RoutingConfig) {
  const ts = orderedTargets(r)
  if (r.strategy === "lowest-cost") return [...ts].sort((a, b) => (modelById(a.modelId)?.inputPrice ?? 0) - (modelById(b.modelId)?.inputPrice ?? 0))[0]
  if (r.strategy === "latency") return [...ts].sort((a, b) => (modelById(a.modelId)?.latency ?? 0) - (modelById(b.modelId)?.latency ?? 0))[0]
  if (r.strategy === "load-balance") return [...ts].sort((a, b) => b.weight - a.weight)[0]
  return ts[0]
}

const Connector = ({ lit, failed }: { lit: boolean; failed?: boolean }) => (
  <div className="flex shrink-0 items-center justify-center py-1 @4xl:px-1 @4xl:py-0" aria-hidden>
    <ArrowDown className={cn("size-4 @4xl:hidden", lit ? (failed ? "text-danger" : "text-icon-gold") : "text-muted-foreground/40")} strokeWidth={ICON_STROKE} />
    <ChevronRight className={cn("hidden size-4 @4xl:block", lit ? (failed ? "text-danger" : "text-icon-gold") : "text-muted-foreground/40")} strokeWidth={ICON_STROKE} />
  </div>
)

function FlowNode({ title, state, icon, children, className }: { title: string; state: NodeState; icon: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border bg-card p-3.5 transition-all duration-300",
        state === "active" && "border-gold shadow-lift ring-2 ring-gold/40",
        state === "done" && "border-success/50 bg-success-soft/40",
        state === "failed" && "border-danger/50 bg-danger-soft/50",
        state === "skipped" && "opacity-45",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {icon}
        <span className="truncate">{title}</span>
        {state === "done" && <CircleCheck className="ml-auto size-4 text-success" strokeWidth={ICON_STROKE} aria-label="succeeded" />}
        {state === "failed" && <CircleX className="ml-auto size-4 text-danger" strokeWidth={ICON_STROKE} aria-label="failed" />}
      </div>
      {children}
    </div>
  )
}

function ModelChip({ modelId, highlight, note }: { modelId: string; highlight?: boolean; note?: string }) {
  const m = modelById(modelId)
  if (!m) return null
  return (
    <div className={cn("flex min-w-0 items-center gap-2 rounded-xl px-2 py-1.5", highlight ? "bg-icon-gold-bg ring-1 ring-gold/30" : "bg-surface")}>
      <ProviderAvatar providerId={m.providerId} size="sm" />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.name}</span>
      {note && <span className="shrink-0 text-[11px] text-muted-foreground tabular">{note}</span>}
    </div>
  )
}

export function RouteFlow({ route }: { route: RoutingConfig }) {
  const [scenario, setScenario] = React.useState<Scenario>("idle")
  const [step, setStep] = React.useState(0)
  const [runs, setRuns] = React.useState(0)
  const timers = React.useRef<number[]>([])

  React.useEffect(() => {
    // the array is only ever mutated (never reassigned), so this captures every pending timer
    const pending = timers.current
    setScenario("idle")
    setStep(0)
    return () => pending.forEach(clearTimeout)
  }, [route.id])

  const targets = orderedTargets(route)
  const first = selectedFirst(route) ?? targets[0]
  const fallbacks = targets.filter((t) => t.modelId !== first?.modelId)
  const hasFallback = fallbacks.length > 0 && route.fallbackOn.length > 0
  const fallbackModel = fallbacks[0]?.modelId

  const simulate = () => {
    timers.current.forEach(clearTimeout)
    // deterministic: alternate success / fallback (fallback only when the route has one)
    const next: Scenario = hasFallback && runs % 2 === 1 ? "fallback" : "success"
    setRuns((r) => r + 1)
    setScenario(next)
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const total = next === "fallback" ? 5 : 4
    const finish = () => {
      const served = next === "fallback" ? fallbackModel : first?.modelId
      const m = served ? modelById(served) : undefined
      const est = m ? (1000 * m.inputPrice + 300 * m.outputPrice) / 1e6 : 0
      if (next === "success") toast.success(`Served by ${m?.name ?? "primary"}`, { description: `Simulated request · est. ${usd(est, 4)} for ~1.3K tokens.` })
      else toast.warning(`Fallback to ${m?.name ?? "next model"}`, { description: `${modelById(first.modelId)?.name} failed (simulated ${route.fallbackOn[0]}); ${route.retries} retr${route.retries === 1 ? "y" : "ies"} allowed.` })
    }
    if (reduce) {
      setStep(total)
      finish()
      return
    }
    setStep(1)
    for (let i = 2; i <= total; i++) timers.current.push(window.setTimeout(() => setStep(i), (i - 1) * 450))
    timers.current.push(window.setTimeout(finish, (total - 1) * 450 + 100))
  }

  // node states per scenario/step
  const s = (n: number, failed = false): NodeState => (scenario === "idle" ? "idle" : step === n ? "active" : step > n ? (failed ? "failed" : "done") : "idle")
  const fb = scenario === "fallback"
  const requestState = s(1)
  const primaryState = s(2, fb)
  const outcomeState: NodeState = scenario === "idle" ? "idle" : step >= 3 ? (fb ? "failed" : "done") : "idle"
  const fallbackState: NodeState = scenario === "success" && step >= 3 ? "skipped" : fb ? s(4) : "idle"
  const responseState: NodeState = scenario === "idle" ? "idle" : (fb ? step >= 5 : step >= 4) ? "done" : "idle"

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{strategyMeta[route.strategy].label}:</span> {strategyMeta[route.strategy].description}
        </p>
        <div className="flex gap-2">
          {scenario !== "idle" && (
            <Button variant="ghost" size="sm" onClick={() => { timers.current.forEach(clearTimeout); setScenario("idle"); setStep(0) }}>
              <RotateCcw /> Reset
            </Button>
          )}
          <Button size="sm" onClick={simulate} disabled={!route.enabled || !first}>
            <Play /> Simulate request
          </Button>
        </div>
      </div>
      {!route.enabled && <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">This route is disabled. Enable it to simulate traffic.</p>}

      <div className="@container"><div className="flex flex-col items-stretch @4xl:flex-row @4xl:items-stretch" role="group" aria-label={`Routing flow for ${route.alias}`}>
        <FlowNode title="Incoming request" state={requestState} icon={<Inbox className="size-3.5 text-icon-navy" strokeWidth={ICON_STROKE} />}>
          <code className="truncate rounded-lg bg-surface px-2 py-1.5 font-mono text-xs">model: &quot;{route.alias}&quot;</code>
          <span className="text-[11px] text-muted-foreground">Timeout {route.timeoutMs / 1000}s · {route.retries} retries</span>
        </FlowNode>
        <Connector lit={step >= 2} />
        <FlowNode title={route.strategy === "simple" || route.strategy === "fallback" || route.strategy === "priority" ? "Primary model" : "Model selection"} state={primaryState} icon={<RouteIcon className="size-3.5 text-icon-gold" strokeWidth={ICON_STROKE} />}>
          {first ? <ModelChip modelId={first.modelId} highlight note={route.strategy === "load-balance" ? `${first.weight}%` : "P1"} /> : <span className="text-sm text-muted-foreground">No target</span>}
          {["lowest-cost", "latency", "load-balance"].includes(route.strategy) && fallbacks.length > 0 && (
            <span className="text-[11px] text-muted-foreground">Chosen from {targets.length} candidates by {strategyMeta[route.strategy].label.toLowerCase()}</span>
          )}
        </FlowNode>
        <Connector lit={step >= 3} failed={fb} />
        <FlowNode title={fb ? "Failure" : "Outcome"} state={outcomeState} icon={fb ? <CircleX className="size-3.5 text-danger" strokeWidth={ICON_STROKE} /> : <CircleCheck className="size-3.5 text-success" strokeWidth={ICON_STROKE} />} className="@4xl:max-w-44">
          <div className="space-y-1 text-xs">
            <div className={cn("flex items-center gap-1.5", scenario === "success" && "font-medium text-success")}><CircleCheck className="size-3.5" strokeWidth={ICON_STROKE} /> Success → respond</div>
            <div className={cn("flex items-center gap-1.5", fb && "font-medium text-danger")}>
              <CircleX className="size-3.5" strokeWidth={ICON_STROKE} /> {route.fallbackOn.length ? route.fallbackOn.join(" / ") : "No fallback triggers"}
            </div>
          </div>
        </FlowNode>
        <Connector lit={fb && step >= 4} />
        <FlowNode title="Fallback models" state={fallbackState} icon={<RouteIcon className="size-3.5 text-icon-gold" strokeWidth={ICON_STROKE} />}>
          {hasFallback ? (
            <div className="space-y-1.5">
              {fallbacks.map((t, i) => (
                <ModelChip key={t.modelId} modelId={t.modelId} highlight={fb && i === 0 && step >= 4} note={`P${t.priority}`} />
              ))}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">{fallbacks.length ? "No fallback triggers set" : "None configured"}</span>
          )}
        </FlowNode>
        <Connector lit={responseState === "done"} />
        <FlowNode title="Final response" state={responseState} icon={<Send className="size-3.5 text-icon-navy" strokeWidth={ICON_STROKE} />} className="@4xl:max-w-48">
          <span className="text-sm">
            {scenario === "idle" ? "Waiting for a request" : responseState === "done" ? <>200 OK · served by <span className="font-medium">{modelById(fb ? fallbackModel ?? "" : first?.modelId ?? "")?.name}</span></> : "…"}
          </span>
        </FlowNode>
      </div>
      </div>
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {scenario === "idle" ? "Simulation only — no request is sent." : fb ? "Simulated failure on the primary model; the gateway retried on the next fallback." : "Simulated success on the first selected model."}
      </p>
    </div>
  )
}
