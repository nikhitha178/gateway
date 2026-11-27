import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Peafox icon colour system.
 *
 *  navy    → default: navigation, dashboard metrics, controls — duotone (navy outline,
 *            soft gold fill on closed shapes) on a light gold tint
 *  gold    → AI, marketplace, model discovery, premium highlights
 *  success / info / warning / danger → semantic status
 *  neutral → inactive or secondary
 *  solid   → strong emphasis (navy tile, gold icon) — use sparingly, max one or two per screen
 *
 * Every icon uses Lucide at strokeWidth 1.75 via ICON_STROKE for consistency.
 */
export type IconTone = "navy" | "gold" | "success" | "info" | "warning" | "danger" | "neutral" | "solid"

export const ICON_STROKE = 1.75

export const iconTone: Record<IconTone, { tile: string; icon: string }> = {
  navy: { tile: "bg-icon-navy-bg ring-1 ring-gold/20", icon: "text-icon-navy icon-duo" },
  gold: { tile: "bg-icon-gold-bg ring-1 ring-gold/25", icon: "text-icon-gold" },
  success: { tile: "bg-success-soft", icon: "text-success" },
  info: { tile: "bg-info-soft", icon: "text-info" },
  warning: { tile: "bg-warning-soft", icon: "text-warning" },
  danger: { tile: "bg-danger-soft", icon: "text-danger" },
  neutral: { tile: "bg-surface", icon: "text-icon-muted" },
  solid: { tile: "bg-[#172B4D] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] dark:bg-icon-navy-bg dark:ring-1 dark:ring-gold/25", icon: "text-[#D6A94D] icon-duo" },
}

const sizes = {
  xs: { tile: "size-6 rounded-md", icon: "size-3.5" },
  sm: { tile: "size-8 rounded-lg", icon: "size-4" },
  md: { tile: "size-10 rounded-xl", icon: "size-[18px]" },
  lg: { tile: "size-12 rounded-2xl", icon: "size-5" },
} as const

export function IconTile({ icon: Icon, tone = "navy", size = "sm", className, label }: { icon: LucideIcon; tone?: IconTone; size?: keyof typeof sizes; className?: string; label?: string }) {
  const t = iconTone[tone]
  const s = sizes[size]
  return (
    <span className={cn("inline-grid shrink-0 place-items-center transition-colors", s.tile, t.tile, className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Icon className={cn(s.icon, t.icon)} strokeWidth={ICON_STROKE} />
    </span>
  )
}

/** Bare icon in a tone colour (no tile) — for inline use in buttons, lists and labels. */
export function ToneIcon({ icon: Icon, tone = "navy", className }: { icon: LucideIcon; tone?: IconTone; className?: string }) {
  return <Icon className={cn("size-4 shrink-0", iconTone[tone].icon, className)} strokeWidth={ICON_STROKE} aria-hidden />
}
