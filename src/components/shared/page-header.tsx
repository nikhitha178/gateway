import { cn } from "@/lib/utils"

/**
 * Page intro row for dashboard screens.
 *
 * The header toolbar already shows the page name (breadcrumb title), so the `title` is
 * rendered as a visually-hidden <h1> by default — screen readers and the document outline
 * keep it, sighted users don't see the same words twice. What remains visible is the
 * helpful context (description, an optional eyebrow) and the page's primary actions.
 * Pass `showTitle` only where the visible title says something the toolbar doesn't.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  showTitle = false,
  className,
}: {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  eyebrow?: React.ReactNode
  showTitle?: boolean
  className?: string
}) {
  const hasVisible = showTitle || description || actions || eyebrow
  if (!hasVisible) return <h1 className="sr-only">{title}</h1>
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="min-w-0 space-y-1.5">
        {eyebrow}
        <h1 className={cn(showTitle ? "text-2xl font-semibold tracking-tight sm:text-[28px]" : "sr-only")}>{title}</h1>
        {description && <p className="max-w-2xl text-[15px] text-pretty text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
