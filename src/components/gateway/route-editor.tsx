"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { FormField } from "@/components/shared/form-field"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { slugOk } from "@/components/gateway/shared"
import { useAppState } from "@/providers/app-state"
import { strategyMeta, type RoutingConfig, type RoutingStrategy } from "@/lib/gateway-data"
import { modelById } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

const triggers: RoutingConfig["fallbackOn"] = ["error", "timeout", "rate-limit", "budget"]
const triggerLabel: Record<RoutingConfig["fallbackOn"][number], string> = { error: "Provider error (5xx)", timeout: "Timeout", "rate-limit": "Rate limited (429)", budget: "Budget exceeded" }

type Draft = Omit<RoutingConfig, "id" | "updated" | "enabled">
const blank: Draft = { name: "", alias: "", strategy: "fallback", targets: [], retries: 2, timeoutMs: 30000, fallbackOn: ["error", "timeout"], teamIds: [] }

export function RouteEditor({ open, onOpenChange, editing, initialStrategy, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; editing: RoutingConfig | null; initialStrategy?: RoutingStrategy; onSave: (d: Draft) => void }) {
  const { deployments, routes, teams } = useAppState()
  const [d, setD] = React.useState<Draft>(blank)
  const [touched, setTouched] = React.useState(false)
  const [adding, setAdding] = React.useState("")

  React.useEffect(() => {
    if (!open) return
    setTouched(false)
    setAdding("")
    setD(editing ? { name: editing.name, alias: editing.alias, strategy: editing.strategy, targets: [...editing.targets].sort((a, b) => a.priority - b.priority), retries: editing.retries, timeoutMs: editing.timeoutMs, fallbackOn: [...editing.fallbackOn], teamIds: [...editing.teamIds] } : { ...blank, strategy: initialStrategy ?? blank.strategy })
  }, [open, editing, initialStrategy])

  // models that have at least one deployment can be routed to
  const routable = [...new Map(deployments.items.map((x) => [x.modelId, x])).values()]
  const available = routable.filter((x) => !d.targets.some((t) => t.modelId === x.modelId))
  const lb = d.strategy === "load-balance"
  const weightSum = d.targets.reduce((s, t) => s + t.weight, 0)

  const setTargets = (targets: Draft["targets"]) => setD((x) => ({ ...x, targets: targets.map((t, i) => ({ ...t, priority: i + 1 })) }))
  const move = (i: number, dir: -1 | 1) => {
    const ts = [...d.targets]
    const j = i + dir
    if (j < 0 || j >= ts.length) return
    ;[ts[i], ts[j]] = [ts[j], ts[i]]
    setTargets(ts)
  }
  const addTarget = (modelId: string) => {
    if (!modelId) return
    const ts = [...d.targets, { modelId, priority: d.targets.length + 1, weight: 0 }]
    // spread weights evenly when load-balancing
    if (lb) {
      const even = Math.floor(100 / ts.length)
      ts.forEach((t, i) => (t.weight = i === ts.length - 1 ? 100 - even * (ts.length - 1) : even))
    }
    setTargets(ts)
    setAdding("")
  }

  const errors = {
    name: d.name.trim().length < 3 ? "Name must be at least 3 characters." : "",
    alias: !slugOk(d.alias.trim()) ? "Use 2–48 lowercase letters, numbers or dashes." : routes.items.some((r) => r.alias === d.alias.trim() && r.id !== editing?.id) ? "Another route already uses this alias." : "",
    targets: d.targets.length === 0 ? "Add at least one model." : d.strategy === "fallback" && d.targets.length < 2 ? "Fallback routing needs a primary and at least one fallback model." : "",
    weights: lb && weightSum !== 100 ? `Weights must add up to 100% (currently ${weightSum}%).` : "",
    retries: !Number.isInteger(d.retries) || d.retries < 0 || d.retries > 5 ? "0–5 retries." : "",
    timeout: !Number.isInteger(d.timeoutMs) || d.timeoutMs < 1000 || d.timeoutMs > 120000 ? "1,000–120,000 ms." : "",
  }
  const valid = Object.values(errors).every((e) => !e)
  const err = (k: keyof typeof errors) => (touched && errors[k] ? errors[k] : undefined)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        <form
          noValidate
          className="flex min-h-full flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            setTouched(true)
            if (valid) onSave({ ...d, name: d.name.trim(), alias: d.alias.trim() })
          }}
        >
          <SheetHeader className="border-b p-6">
            <SheetTitle>{editing ? `Edit ${editing.alias}` : "Create routing configuration"}</SheetTitle>
            <SheetDescription>Clients call the alias as the model name; the gateway picks a target using the strategy. Simulated only.</SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-7 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="rt-name" label="Name" placeholder="Production chat" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} error={err("name")} />
              <FormField id="rt-alias" label="Alias (model name)" placeholder="chat-default" className="font-mono text-sm" value={d.alias} onChange={(e) => setD({ ...d, alias: e.target.value.toLowerCase() })} error={err("alias")} />
            </div>

            <fieldset className="space-y-2">
              <legend className="mb-2 text-[13px] font-medium">Routing strategy</legend>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Routing strategy">
                {(Object.keys(strategyMeta) as RoutingStrategy[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={d.strategy === s}
                    onClick={() => {
                      const ts = d.targets.map((t) => ({ ...t }))
                      if (s === "load-balance" && ts.length) {
                        const even = Math.floor(100 / ts.length)
                        ts.forEach((t, i) => (t.weight = i === ts.length - 1 ? 100 - even * (ts.length - 1) : even))
                      }
                      setD({ ...d, strategy: s, targets: ts })
                    }}
                    className={cn("rounded-xl border p-3 text-left transition-colors hover:border-gold/50", d.strategy === s && "border-gold bg-icon-gold-bg ring-1 ring-gold/30")}
                  >
                    <div className="text-sm font-medium">{strategyMeta[s].label}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{strategyMeta[s].description}</div>
                  </button>
                ))}
              </div>
            </fieldset>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-medium">Models in order {lb ? "(with traffic weights)" : "(primary first)"}</h3>
                {lb && <span className={cn("text-xs tabular", weightSum === 100 ? "text-success" : "text-warning")}>Total {weightSum}%</span>}
              </div>
              {d.targets.length === 0 ? (
                <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No models yet — add a primary model below.</p>
              ) : (
                <ol className="space-y-2">
                  {d.targets.map((t, i) => {
                    const m = modelById(t.modelId)
                    const dep = deployments.items.find((x) => x.modelId === t.modelId)
                    return (
                      <li key={t.modelId} className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2.5 sm:flex-nowrap">
                        <span className={cn("grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-semibold", i === 0 ? "bg-icon-gold-bg text-icon-gold" : "bg-surface text-muted-foreground")}>{i + 1}</span>
                        {m && <ProviderAvatar providerId={m.providerId} size="sm" />}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{m?.name ?? t.modelId}</div>
                          <div className="text-[11px] text-muted-foreground">{i === 0 ? "Primary" : `Fallback ${i}`}{dep?.status === "disabled" ? " · deployment disabled" : ""}</div>
                        </div>
                        {lb && (
                          <div className="flex items-center gap-1">
                            <Label htmlFor={`w-${t.modelId}`} className="sr-only">Weight for {m?.name}</Label>
                            <Input id={`w-${t.modelId}`} inputMode="numeric" className="h-8 w-16 text-right tabular" value={t.weight} onChange={(e) => setTargets(d.targets.map((x) => (x.modelId === t.modelId ? { ...x, weight: Math.max(0, Math.min(100, Number(e.target.value.replace(/\D/g, "")) || 0)) } : x)))} />
                            <span className="text-xs text-muted-foreground">%</span>
                          </div>
                        )}
                        <div className="flex">
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${m?.name} up`}><ArrowUp /></Button>
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => move(i, 1)} disabled={i === d.targets.length - 1} aria-label={`Move ${m?.name} down`}><ArrowDown /></Button>
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => setTargets(d.targets.filter((x) => x.modelId !== t.modelId))} aria-label={`Remove ${m?.name}`}><X /></Button>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
              <div className="flex gap-2">
                <Select value={adding} onValueChange={addTarget}>
                  <SelectTrigger className="h-10 flex-1 rounded-xl" aria-label={d.targets.length ? "Add fallback model" : "Choose primary model"}>
                    <SelectValue placeholder={d.targets.length ? "Add a fallback model…" : "Choose the primary model…"} />
                  </SelectTrigger>
                  <SelectContent>
                    {available.length === 0 ? (
                      <div className="px-2 py-1.5 text-sm text-muted-foreground">All deployed models added</div>
                    ) : (
                      available.map((x) => (
                        <SelectItem key={x.modelId} value={x.modelId}>
                          {modelById(x.modelId)?.name} <span className="text-muted-foreground">· {x.publicName}{x.status === "disabled" ? " (disabled)" : ""}</span>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              {(err("targets") || err("weights")) && <p role="alert" className="text-[13px] text-danger">{err("targets") ?? err("weights")}</p>}
              <p className="text-xs text-muted-foreground">Only models with a deployment in Models &amp; Deployments can be routed to.</p>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="rt-retries" label="Retry attempts" inputMode="numeric" value={String(d.retries)} onChange={(e) => setD({ ...d, retries: Number(e.target.value.replace(/\D/g, "") || 0) })} error={err("retries")} hint="Per target, before falling back" />
              <FormField id="rt-timeout" label="Timeout (ms)" inputMode="numeric" value={String(d.timeoutMs)} onChange={(e) => setD({ ...d, timeoutMs: Number(e.target.value.replace(/\D/g, "") || 0) })} error={err("timeout")} />
            </div>

            <fieldset className="space-y-2">
              <legend className="mb-2 text-[13px] font-medium">Fall back on</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {triggers.map((t) => (
                  <label key={t} className="flex items-center gap-2.5 rounded-xl border p-3 text-sm">
                    <Checkbox checked={d.fallbackOn.includes(t)} onCheckedChange={(v) => setD({ ...d, fallbackOn: v ? [...d.fallbackOn, t] : d.fallbackOn.filter((x) => x !== t) })} />
                    {triggerLabel[t]}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="mb-2 text-[13px] font-medium">Teams that can use this route</legend>
              <div className="flex flex-wrap gap-2">
                {teams.items.map((t) => {
                  const on = d.teamIds.includes(t.id)
                  return (
                    <button key={t.id} type="button" aria-pressed={on} onClick={() => setD({ ...d, teamIds: on ? d.teamIds.filter((x) => x !== t.id) : [...d.teamIds, t.id] })} className={cn("rounded-full border px-3 py-1 text-sm transition-colors", on ? "border-transparent bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-surface")}>
                      {t.name}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground">{d.teamIds.length ? `${d.teamIds.length} team${d.teamIds.length > 1 ? "s" : ""} selected` : "No team selected — available to all teams."}</p>
            </fieldset>
          </div>

          <SheetFooter className="flex-row justify-end gap-2 border-t p-6">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save route" : "Create route"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
