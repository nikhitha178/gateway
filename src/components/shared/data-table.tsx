import { cn } from "@/lib/utils"

/** Thin styled wrappers around a native table — horizontally scrollable on small screens. */
export function DataTable({ children, className, minWidth = 640 }: { children: React.ReactNode; className?: string; minWidth?: number }) {
  return (
    // `relative` makes this scroller the containing block for absolutely-positioned
    // descendants (e.g. sr-only sort labels) so they can't escape and widen the page.
    <div className={cn("relative -mx-6 overflow-x-auto px-6", className)}>
      <table className="w-full border-separate border-spacing-0 text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  )
}

type Align = "left" | "right" | "center"
const alignCls = (a: Align) => (a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left")

export function Th({ children, className, align = "left" }: { children?: React.ReactNode; className?: string; align?: Align }) {
  return (
    <th scope="col" className={cn("border-b py-2.5 pr-4 text-xs font-medium whitespace-nowrap text-muted-foreground last:pr-0", alignCls(align), className)}>
      {children}
    </th>
  )
}

export function Td({ children, className, align = "left", colSpan }: { children?: React.ReactNode; className?: string; align?: Align; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("border-b py-3 pr-4 align-middle last:pr-0 group-last/row:border-b-0", alignCls(align), align === "right" && "tabular", className)}>
      {children}
    </td>
  )
}

export function Tr({ children, className, onClick, label }: { children: React.ReactNode; className?: string; onClick?: () => void; label?: string }) {
  return (
    <tr
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      tabIndex={onClick ? 0 : undefined}
      aria-label={label}
      className={cn("group/row transition-colors hover:bg-surface/70", onClick && "cursor-pointer focus-visible:bg-surface focus-visible:outline-none", className)}
    >
      {children}
    </tr>
  )
}
