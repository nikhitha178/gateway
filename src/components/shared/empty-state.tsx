import { type LucideIcon, Inbox } from "lucide-react"
import { IconTile, type IconTone } from "@/components/shared/icon-tile"
import { cn } from "@/lib/utils"

export function EmptyState({ icon = Inbox, tone = "navy", title, description, action, className }: { icon?: LucideIcon; tone?: IconTone; title: string; description?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-surface/40 px-6 py-14 text-center", className)}>
      <IconTile icon={icon} tone={tone} size="lg" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}
