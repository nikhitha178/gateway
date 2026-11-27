import { Info } from "lucide-react"

export function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}

export function DemoNote() {
  return (
    <p className="flex items-start gap-2 rounded-xl bg-surface px-3 py-2.5 text-xs text-muted-foreground">
      <Info className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>
        <strong className="font-medium text-foreground">Demo only</strong> — no real authentication. Any valid-looking details will work.
      </span>
    </p>
  )
}

export function StepDots({ step, total = 3 }: { step: number; total?: number }) {
  return (
    <div className="flex items-center gap-2" aria-label={`Step ${step} of ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={`h-1 rounded-full transition-all ${i + 1 <= step ? "w-8 bg-navy" : "w-4 bg-separator"}`} />
      ))}
      <span className="ml-1 text-xs text-muted-foreground">
        Step {step} of {total}
      </span>
    </div>
  )
}
