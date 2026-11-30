import * as React from "react"
import { runningBalances } from "@/components/billing/ledger"
import { OPENING_BALANCE, type Transaction } from "@/lib/gateway-data"
import { usd } from "@/lib/format"

/**
 * Balance over the ledger period, drawn as a soft gold area inside the navy balance card.
 * It stretches to fill the card's free space (flex-1), so the card never shows an empty block.
 */
export function BalanceTrend({ transactions }: { transactions: Transaction[] }) {
  const id = React.useId().replace(/:/g, "")
  const values = React.useMemo(() => {
    const running = runningBalances(transactions)
    const ordered = [...transactions].filter((t) => t.status === "completed").sort((a, b) => a.date.localeCompare(b.date))
    return [OPENING_BALANCE, ...ordered.map((t) => running.get(t.id)!)]
  }, [transactions])

  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 36 - ((v - min) / range) * 32] as const)
  const line = pts.map(([x, y]) => `${x},${y}`).join(" ")
  const area = `0,40 ${line} 100,40`

  return (
    <div className="relative mt-5 flex min-h-0 flex-1 flex-col">
      <div className="flex items-baseline justify-between text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        <span>Balance · last 30 days</span>
        <span className="normal-case tabular">
          Low {usd(min, 0)} · High {usd(max, 0)}
        </span>
      </div>
      {/* absolutely positioned so the SVG never sizes the card — it only fills the space left over */}
      <div className="relative mt-2 min-h-14 flex-1">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={`Balance trend from ${usd(values[0])} to ${usd(values[values.length - 1])}`}>
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D6A94D" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#D6A94D" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill={`url(#${id}-fill)`} />
        <polyline points={line} fill="none" stroke="#D6A94D" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      </div>
    </div>
  )
}
