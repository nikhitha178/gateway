import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"
import { IconTile, type IconTone } from "@/components/shared/icon-tile"
import { cn } from "@/lib/utils"

export function StatCard({
  label,
  value,
  delta,
  deltaLabel = "vs last period",
  icon,
  tone = "navy",
  invertDelta,
  hint,
  className,
  children,
}: {
  label: string
  value: React.ReactNode
  delta?: number
  deltaLabel?: string
  icon?: LucideIcon
  tone?: IconTone
  invertDelta?: boolean
  hint?: React.ReactNode
  className?: string
  /** Optional footer slot, e.g. a sparkline. */
  children?: React.ReactNode
}) {
  const positive = delta !== undefined && (invertDelta ? delta < 0 : delta >= 0)
  return (
    <div className={cn("group flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {icon && <IconTile icon={icon} tone={tone} />}
      </div>
      <div className="text-[26px] leading-none font-semibold tracking-tight tabular">{value}</div>
      {(delta !== undefined || hint) && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {delta !== undefined && (
            <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium", positive ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
              {delta >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {Math.abs(delta).toFixed(1)}%
            </span>
          )}
          <span className="truncate">{delta !== undefined ? deltaLabel : hint}</span>
        </div>
      )}
      {children}
    </div>
  )
}
