"use client"

import { ArrowDownLeft, ArrowUpRight, Gift, RotateCcw, SlidersHorizontal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { StatusBadge } from "@/components/shared/status-badge"
import { CopyButton } from "@/components/shared/copy-button"
import { ICON_STROKE } from "@/components/shared/icon-tile"
import { OPENING_BALANCE, type Transaction } from "@/lib/gateway-data"
import { dateTimeFmt, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

export const typeLabel: Record<Transaction["type"], string> = {
  "top-up": "Top-up",
  usage: "Usage settlement",
  refund: "Refund",
  credit: "Credit",
  adjustment: "Adjustment",
}

const r2 = (n: number) => Math.round(n * 100) / 100

/**
 * Ledger maths. Only completed entries move the balance; pending and failed entries are
 * shown but excluded. opening + top-ups + credits + refunds + adjustments − usage = balance.
 */
export function ledgerSummary(transactions: Transaction[]) {
  const done = transactions.filter((t) => t.status === "completed")
  const sum = (type: Transaction["type"]) => r2(done.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0))
  const topUps = sum("top-up")
  const credits = sum("credit")
  const refunds = sum("refund")
  const adjustments = sum("adjustment")
  const usage = r2(-sum("usage"))
  const closing = r2(OPENING_BALANCE + topUps + credits + refunds + adjustments - usage)
  const pending = r2(transactions.filter((t) => t.status === "pending").reduce((s, t) => s + t.amount, 0))
  return { opening: OPENING_BALANCE, topUps, credits, refunds, adjustments, usage, closing, pending }
}

/** Running balance per transaction id, computed oldest → newest from the opening balance. */
export function runningBalances(transactions: Transaction[]) {
  const map = new Map<string, number>()
  let bal = OPENING_BALANCE
  for (const t of [...transactions].sort((a, b) => a.date.localeCompare(b.date))) {
    if (t.status === "completed") bal = r2(bal + t.amount)
    map.set(t.id, bal)
  }
  return map
}

export function TxnIcon({ t }: { t: Transaction }) {
  const cfg =
    t.status === "failed"
      ? { icon: ArrowUpRight, cls: "bg-danger-soft text-danger" }
      : t.type === "top-up"
        ? { icon: ArrowDownLeft, cls: "bg-success-soft text-success" }
        : t.type === "credit"
          ? { icon: Gift, cls: "bg-icon-gold-bg text-icon-gold" }
          : t.type === "refund"
            ? { icon: RotateCcw, cls: "bg-info-soft text-info" }
            : t.type === "adjustment"
              ? { icon: SlidersHorizontal, cls: "bg-icon-navy-bg text-icon-navy" }
              : { icon: ArrowUpRight, cls: "bg-icon-navy-bg text-icon-navy" }
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", cfg.cls)} aria-hidden>
      <cfg.icon className="size-3.5" strokeWidth={ICON_STROKE} />
    </span>
  )
}

export function Amount({ t, className }: { t: Transaction; className?: string }) {
  return (
    <span className={cn("font-medium tabular", t.amount >= 0 && t.status !== "failed" && "text-success", t.status === "failed" && "text-muted-foreground line-through", className)}>
      {t.amount >= 0 ? "+" : "−"}
      {usd(Math.abs(t.amount))}
    </span>
  )
}

export function TransactionSheet({ txn, orgName, balanceAfter, onClose }: { txn: Transaction | null; orgName: string; balanceAfter?: number; onClose: () => void }) {
  return (
    <Sheet open={!!txn} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {txn && (
          <>
            <SheetHeader>
              <SheetTitle>Transaction details</SheetTitle>
              <SheetDescription>{txn.description}</SheetDescription>
            </SheetHeader>
            <div className="space-y-6 px-4 pb-6">
              <div className="rounded-2xl bg-surface p-5 text-center">
                <p className="text-3xl font-semibold tracking-tight">
                  <Amount t={txn} />
                </p>
                <div className="mt-2 flex justify-center">
                  <StatusBadge status={txn.status} />
                </div>
              </div>
              <dl className="divide-y text-sm">
                {(
                  [
                    ["Transaction ID", <span key="id" className="flex items-center gap-1 font-mono text-xs">{txn.id}<CopyButton value={txn.id} size="icon-xs" label="Transaction ID copied" /></span>],
                    ["Type", typeLabel[txn.type]],
                    ["Date", `${dateTimeFmt(txn.date)} UTC`],
                    ["Method", txn.method ?? (txn.type === "usage" ? "Wallet balance (automatic)" : "—")],
                    ["Organization", orgName],
                    ...(balanceAfter !== undefined ? [["Balance after", usd(balanceAfter)]] : []),
                  ] as [string, React.ReactNode][]
                ).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              {txn.type === "usage" && (
                <p className="rounded-xl bg-icon-navy-bg p-3 text-[13px] text-muted-foreground">
                  Usage settlements equal the day’s metered spend in Usage Analytics. Settlement runs nightly at 23:30 UTC.
                </p>
              )}
              {txn.status === "failed" && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">The payment was declined by the issuer and did not change the balance.</p>}
              {txn.status === "pending" && <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">Bank transfers usually settle within 1–2 business days. Pending funds aren’t in the balance yet.</p>}
              <Button variant="outline" className="w-full" onClick={() => toast("Receipt download started", { description: "Demo — no file is generated." })}>
                Download receipt
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
