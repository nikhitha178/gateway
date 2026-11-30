import type { LucideIcon } from "lucide-react"
import { IconTile, type IconTone } from "@/components/shared/icon-tile"
import { cn } from "@/lib/utils"

/** Standard content panel used across dashboard screens. Optional `icon` adds a toned tile beside the title. */
export function SectionCard({
  title,
  description,
  action,
  icon,
  tone = "navy",
  fill = false,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  icon?: LucideIcon
  tone?: IconTone
  /** Stretch the body to the card height (use when the card sits in a row with a taller neighbour). */
  fill?: boolean
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border bg-card text-card-foreground shadow-soft", fill && "flex flex-col", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-6 pt-5">
          <div className="flex min-w-0 items-start gap-3">
            {icon && <IconTile icon={icon} tone={tone} />}
            <div className="min-w-0 space-y-0.5">
              {title && <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-6", (title || action) && "pt-4", fill && "flex flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  )
}
