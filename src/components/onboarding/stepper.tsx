import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface StepMeta {
  id: string
  label: string
}

/** Horizontal step indicator: compact progress bar on mobile, labelled steps on desktop. */
export function Stepper({ steps, current, onSelect }: { steps: StepMeta[]; current: number; onSelect: (i: number) => void }) {
  const pct = (current / (steps.length - 1)) * 100
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-muted-foreground md:hidden">
        <span className="font-medium text-foreground">{steps[current].label}</span>
        <span className="tabular">
          {current + 1} / {steps.length}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface md:hidden" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={current + 1} aria-label="Onboarding progress">
        <div className="h-full rounded-full bg-navy transition-[width] duration-500" style={{ width: `${Math.max(pct, 4)}%` }} />
      </div>

      <ol className="hidden items-center gap-2 md:flex" aria-label="Onboarding steps">
        {steps.map((s, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={s.id} className="flex flex-1 items-center gap-2 last:flex-none">
              <button
                type="button"
                onClick={() => i <= current && onSelect(i)}
                disabled={i > current}
                aria-current={active ? "step" : undefined}
                className={cn("flex items-center gap-2 rounded-full py-1 pr-2 text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-default", active ? "text-foreground" : done ? "text-muted-foreground hover:text-foreground" : "text-muted-foreground/60")}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border text-[11px] tabular transition-colors",
                    done && "border-transparent bg-navy text-primary-foreground dark:text-black",
                    active && "border-navy bg-navy-soft text-navy",
                  )}
                >
                  {done ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span className="hidden lg:inline">{s.label}</span>
              </button>
              {i < steps.length - 1 && <span className={cn("h-px flex-1 transition-colors", done ? "bg-navy" : "bg-border")} aria-hidden />}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
