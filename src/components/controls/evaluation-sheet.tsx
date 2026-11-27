"use client"

import * as React from "react"
import { History } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { guardrailEvaluations, type Guardrail, type GuardrailEvaluation } from "@/lib/gateway-data"
import { dateTimeFmt } from "@/lib/format"
import { cn } from "@/lib/utils"

const resultTone: Record<GuardrailEvaluation["result"], Tone> = { passed: "success", blocked: "danger", masked: "gold", flagged: "warning" }
const filters = ["all", "passed", "blocked", "masked", "flagged"] as const

export function EvaluationSheet({ guardrail, onOpenChange }: { guardrail: Guardrail | null; onOpenChange: (o: boolean) => void }) {
  const [result, setResult] = React.useState<(typeof filters)[number]>("all")
  const all = guardrail ? guardrailEvaluations.filter((e) => e.guardrailId === guardrail.id) : []
  const items = all.filter((e) => result === "all" || e.result === result)
  const { slice, ...pager } = usePagination(items, 10)

  React.useEffect(() => setResult("all"), [guardrail?.id])

  return (
    <Sheet open={!!guardrail} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b p-6">
          <SheetTitle>Evaluation history</SheetTitle>
          <SheetDescription>
            {guardrail?.name} · recent sampled evaluations. Simulated — no real content was scanned.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 p-6">
          <div role="radiogroup" aria-label="Filter by result" className="flex flex-wrap gap-1 rounded-xl bg-surface p-1">
            {filters.map((f) => {
              const count = f === "all" ? all.length : all.filter((e) => e.result === f).length
              return (
                <button key={f} type="button" role="radio" aria-checked={result === f} onClick={() => setResult(f)} className={cn("rounded-lg px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground transition-colors hover:text-foreground", result === f && "bg-elevated text-foreground shadow-soft")}>
                  {f} <span className="tabular opacity-70">{count}</span>
                </button>
              )
            })}
          </div>

          {items.length === 0 ? (
            <EmptyState icon={History} title={guardrail?.enabled === false && all.length === 0 ? "No evaluations — guardrail is disabled" : "No evaluations match"} description="Try another result filter." />
          ) : (
            <>
              <ul className="divide-y rounded-2xl border">
                {slice.map((e) => (
                  <li key={e.id} className="space-y-1.5 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <StatusBadge tone={resultTone[e.result]} className="capitalize">{e.result}</StatusBadge>
                      <span className="text-xs text-muted-foreground tabular">{dateTimeFmt(e.time)} UTC</span>
                    </div>
                    <p className="text-sm">{e.detail}</p>
                    <p className="flex flex-wrap gap-x-3 font-mono text-[11px] text-muted-foreground">
                      <span>{e.requestId}</span>
                      <span>{e.keyName}</span>
                      <span>score {e.score.toFixed(2)}</span>
                    </p>
                  </li>
                ))}
              </ul>
              <Pagination {...pager} />
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
