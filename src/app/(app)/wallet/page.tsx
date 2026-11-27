"use client"

import * as React from "react"
import Link from "next/link"
import { AlertTriangle, ArrowDownLeft, ArrowLeftRight, ArrowRight, BellRing, CalendarClock, CheckCircle2, Clock, Flame, Gift, Plus, RefreshCcw, RotateCcw, Scale, TrendingUp, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { IconTile, ICON_STROKE } from "@/components/shared/icon-tile"
import { AreaTrend } from "@/components/charts/charts"
import { TopUpDialog, type PaymentMethodOption } from "@/components/billing/top-up-dialog"
import { PaymentMethods, type Card } from "@/components/billing/payment-methods"
import { Amount, TransactionSheet, TxnIcon, ledgerSummary, runningBalances, typeLabel } from "@/components/billing/ledger"
import { useAppState } from "@/providers/app-state"
import { paymentMethods } from "@/lib/mock-data"
import { dailySeries, filterFacts, totals } from "@/lib/analytics"
import { CURRENT_ORG_ID, unsettledToday, usageFacts, type Transaction } from "@/lib/gateway-data"
import { dateTimeFmt, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

/** Completed days covered by the ledger: 29 days ago … yesterday (today settles tonight). */
const SETTLED_WINDOW = { from: 29, to: 1 }
const meteredSettled = totals(filterFacts({ window: SETTLED_WINDOW })).cost
const last7Burn = totals(filterFacts({ window: { from: 7, to: 1 } })).cost / 7
const spendSeries = dailySeries(usageFacts, { from: 29, to: 0 }).map((d) => ({ date: d.ago === 0 ? `${d.date} (so far)` : d.date, cost: d.cost }))

export default function WalletPage() {
  const { balance, transactions, org } = useAppState()
  const [topUpOpen, setTopUpOpen] = React.useState(false)
  const [cards, setCards] = React.useState<Card[]>(paymentMethods)
  const [selected, setSelected] = React.useState<Transaction | null>(null)

  const [auto, setAuto] = React.useState({ enabled: true, threshold: "500", amount: "1000" })
  const [autoErr, setAutoErr] = React.useState<Record<string, string>>({})
  const [alerts, setAlerts] = React.useState({ enabled: true, threshold: "250" })
  const [alertErr, setAlertErr] = React.useState("")

  const isDemoOrg = org.id === CURRENT_ORG_ID
  const s = ledgerSummary(transactions)
  const balances = runningBalances(transactions)
  const reconciles = Math.abs(s.closing - balance) < 0.005
  const projected = +(balance - (isDemoOrg ? unsettledToday : 0)).toFixed(2)
  const runway = projected > 0 ? Math.floor(projected / last7Burn) : 0
  const recent = transactions.slice(0, 5)

  const tone = balance < 0 ? "danger" : balance < 500 ? "warning" : "ok"

  const methodOptions: PaymentMethodOption[] = [
    ...[...cards].sort((a, b) => Number(b.default) - Number(a.default)).map((c) => ({ id: c.id, label: c.brand, detail: `•••• ${c.last4}`, kind: "card" as const })),
    { id: "bank", label: "Bank transfer", detail: "Settles in 1–2 business days", kind: "bank" },
  ]

  const saveAuto = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    const t = Number(auto.threshold)
    const a = Number(auto.amount)
    if (auto.enabled) {
      if (!auto.threshold || !Number.isFinite(t) || t < 10) er.threshold = "Threshold must be at least $10."
      if (!auto.amount || !Number.isFinite(a) || a < 10 || a > 50000) er.amount = "Recharge between $10 and $50,000."
    }
    setAutoErr(er)
    if (Object.keys(er).length) return
    toast.success(auto.enabled ? "Auto-recharge saved" : "Auto-recharge turned off", {
      description: auto.enabled ? `We’d add ${usd(a)} when balance drops below ${usd(t)} — simulated, no card is charged.` : undefined,
    })
  }

  const saveAlerts = (e: React.FormEvent) => {
    e.preventDefault()
    const t = Number(alerts.threshold)
    if (alerts.enabled && (!alerts.threshold || !Number.isFinite(t) || t < 1)) return setAlertErr("Enter a threshold of at least $1.")
    setAlertErr("")
    toast.success("Alert preferences saved", { description: "Demo only — no emails are sent." })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Wallet"
        description={`Prepaid balance for ${org.name}. Usage is metered continuously and settled against the wallet nightly. Payments are simulated.`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/transactions">
                <ArrowLeftRight /> All transactions
              </Link>
            </Button>
            <Button onClick={() => setTopUpOpen(true)}>
              <Plus /> Top up
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Balance hero */}
        <section aria-label="Current balance" className="relative min-w-0 overflow-hidden rounded-3xl bg-[#172B4D] p-6 text-white shadow-lift sm:p-7 lg:col-span-3 dark:border dark:bg-surface dark:text-foreground">
          <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-[#D6A94D]/20 blur-3xl" aria-hidden />
          <div className="relative flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 text-sm font-medium text-white/75 dark:text-muted-foreground">
              <span className="grid size-8 place-items-center rounded-lg bg-white/10 ring-1 ring-[#D6A94D]/30 dark:bg-icon-gold-bg">
                <Wallet className="size-4 text-[#D6A94D]" strokeWidth={ICON_STROKE} aria-hidden />
              </span>
              Settled balance
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80 dark:bg-elevated dark:text-muted-foreground">Prepaid · USD · demo</span>
          </div>
          <p className={cn("relative mt-5 text-[44px] leading-none font-semibold tracking-[-0.03em] tabular sm:text-5xl", tone === "danger" && "text-[#ff8a8e] dark:text-danger")}>{usd(balance)}</p>
          {tone !== "ok" && (
            <p className="relative mt-3 flex items-center gap-1.5 text-sm text-[#f3c56d] dark:text-warning">
              <AlertTriangle className="size-4" />
              {tone === "danger" ? "Balance is negative — requests may be paused." : "Balance is low. Top up to avoid interruptions."}
            </p>
          )}

          {isDemoOrg && (
            <dl className="relative mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10 dark:bg-elevated/60 dark:ring-border">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-white/60 uppercase dark:text-muted-foreground">
                  <Clock className="size-3.5" aria-hidden /> Unsettled today
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular">−{usd(unsettledToday)}</dd>
                <dd className="text-[11px] text-white/55 dark:text-muted-foreground">Settles 23:30 UTC</dd>
              </div>
              <div className="rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10 dark:bg-elevated/60 dark:ring-border">
                <dt className="text-[11px] font-medium tracking-wide text-white/60 uppercase dark:text-muted-foreground">After tonight</dt>
                <dd className="mt-1 text-lg font-semibold tabular">{usd(projected)}</dd>
                <dd className="text-[11px] text-white/55 dark:text-muted-foreground">Projected balance</dd>
              </div>
              <div className="rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10 dark:bg-elevated/60 dark:ring-border">
                <dt className="text-[11px] font-medium tracking-wide text-white/60 uppercase dark:text-muted-foreground">Runway</dt>
                <dd className="mt-1 text-lg font-semibold tabular">{projected > 0 ? `${runway} days` : "—"}</dd>
                <dd className="text-[11px] text-white/55 dark:text-muted-foreground">At {usd(last7Burn)}/day (7-day avg)</dd>
              </div>
            </dl>
          )}

          <div className="relative mt-6 flex flex-wrap gap-2">
            <Button onClick={() => setTopUpOpen(true)} className="rounded-xl bg-[#D6A94D] text-[#1D1D1F] hover:bg-[#D6A94D]/90">
              <Plus /> Top up
            </Button>
            <Button variant="ghost" className="rounded-xl text-white hover:bg-white/10 hover:text-white dark:text-foreground dark:hover:bg-elevated" onClick={() => document.getElementById("auto-recharge")?.scrollIntoView({ behavior: "smooth" })}>
              <RefreshCcw /> Auto-recharge
            </Button>
          </div>
        </section>

        {/* Reconciliation */}
        <SectionCard
          className="lg:col-span-2"
          title="Balance reconciliation"
          icon={Scale}
          tone={reconciles ? "success" : "warning"}
          description="Last 30 days of the ledger, completed entries only."
        >
          {isDemoOrg ? (
            <>
              <dl className="space-y-2.5 text-sm">
                {[
                  ["Opening balance (30 days ago)", s.opening, "neutral"],
                  ["+ Top-ups", s.topUps, "plus"],
                  ["+ Credits", s.credits, "plus"],
                  ["+ Refunds", s.refunds, "plus"],
                  ["± Adjustments", s.adjustments, s.adjustments < 0 ? "minus" : "plus"],
                  ["− Usage settlements", -s.usage, "minus"],
                ].map(([k, v, kind]) => (
                  <div key={String(k)} className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className={cn("font-medium tabular", kind === "plus" && Number(v) > 0 && "text-success")}>{Number(v) < 0 ? `−${usd(Math.abs(Number(v)))}` : usd(Number(v))}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3 border-t pt-2.5 text-[15px]">
                  <dt className="font-semibold">= Settled balance</dt>
                  <dd className="font-semibold tabular">{usd(s.closing)}</dd>
                </div>
              </dl>
              <p className={cn("mt-4 flex items-start gap-2 rounded-xl p-3 text-[13px]", reconciles ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
                {reconciles ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
                {reconciles ? "Ledger matches the wallet balance to the cent." : `Ledger differs from the wallet by ${usd(Math.abs(s.closing - balance))}.`}
              </p>
              {s.pending > 0 && <p className="mt-2 text-xs text-muted-foreground">{usd(s.pending)} pending (not yet in the balance).</p>}
            </>
          ) : (
            <EmptyState icon={Scale} title="Ledger not available" description="The demo ledger is modelled for Northwind Labs. Switch organization to see a reconciled wallet." className="py-8" />
          )}
        </SectionCard>
      </div>

      {isDemoOrg && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Top-ups · last 30 days" value={usd(s.topUps)} hint="Completed payments" icon={ArrowDownLeft} tone="success" />
          <StatCard label="Usage spend · last 30 days" value={usd(s.usage)} hint={`Settled days · metered ${usd(meteredSettled)}`} icon={Flame} />
          <StatCard label="Credits · last 30 days" value={usd(s.credits)} hint="Promotional & SLA credits" icon={Gift} tone="gold" />
          <StatCard label="Refunds · last 30 days" value={usd(s.refunds)} hint="Approved refund requests" icon={RotateCcw} tone="info" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <SectionCard title="Daily spend" icon={TrendingUp} tone="navy" description="Metered usage cost per day · last 30 days (today so far)">
            <AreaTrend data={spendSeries} xKey="date" series={[{ key: "cost", label: "Cost" }]} format={(v) => usd(v, 0)} label="Daily spend over the last 30 days" />
          </SectionCard>

          <SectionCard
            title="Recent transactions"
            icon={ArrowLeftRight}
            tone="navy"
            description="The five latest ledger entries."
            action={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/transactions">
                  View all <ArrowRight />
                </Link>
              </Button>
            }
          >
            {recent.length === 0 ? (
              <EmptyState icon={ArrowLeftRight} title="No transactions yet" description="Top up the wallet to get started." />
            ) : (
              <ul className="divide-y">
                {recent.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setSelected(t)} className="flex w-full items-center gap-3 rounded-lg py-3 text-left transition-colors hover:bg-surface/60 focus-visible:bg-surface">
                      <TxnIcon t={t} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{t.description}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {typeLabel[t.type]} · {dateTimeFmt(t.date)}
                          {t.method ? ` · ${t.method}` : ""}
                        </span>
                      </span>
                      {t.status !== "completed" && <StatusBadge status={t.status} className="hidden sm:inline-flex" />}
                      <Amount t={t} className="text-sm" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="min-w-0 space-y-6">
          <PaymentMethods cards={cards} setCards={setCards} />

          <SectionCard
            title={<span id="auto-recharge" className="scroll-mt-24">Auto-recharge</span>}
            description="Top up automatically when your balance runs low (simulated)."
            action={<Switch checked={auto.enabled} onCheckedChange={(v) => setAuto((a) => ({ ...a, enabled: v }))} aria-label="Enable auto-recharge" />}
          >
            <form onSubmit={saveAuto} className="space-y-4" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <MoneyInput id="auto-threshold" label="When below" value={auto.threshold} onChange={(v) => setAuto((a) => ({ ...a, threshold: v }))} error={autoErr.threshold} disabled={!auto.enabled} />
                <MoneyInput id="auto-amount" label="Add" value={auto.amount} onChange={(v) => setAuto((a) => ({ ...a, amount: v }))} error={autoErr.amount} disabled={!auto.enabled} />
              </div>
              <Button type="submit" size="sm" variant="outline" className="w-full">
                Save auto-recharge
              </Button>
            </form>
          </SectionCard>

          <SectionCard
            title="Low-balance alerts"
            description="Email owners and billing admins."
            action={<Switch checked={alerts.enabled} onCheckedChange={(v) => setAlerts((a) => ({ ...a, enabled: v }))} aria-label="Enable low-balance alerts" />}
          >
            <form onSubmit={saveAlerts} className="space-y-4" noValidate>
              <MoneyInput
                id="alert-threshold"
                label="Alert when balance is below"
                value={alerts.threshold}
                onChange={(v) => {
                  setAlerts((a) => ({ ...a, threshold: v }))
                  setAlertErr("")
                }}
                error={alertErr}
                disabled={!alerts.enabled}
              />
              <Button type="submit" size="sm" variant="outline" className="w-full">
                <BellRing /> Save alerts
              </Button>
            </form>
          </SectionCard>

          <div className="flex items-start gap-3 rounded-2xl border border-dashed p-4 text-[13px] text-muted-foreground">
            <IconTile icon={CalendarClock} tone="neutral" />
            <p>Nothing here moves real money. Top-ups, auto-recharge and payment methods are simulated for this demo.</p>
          </div>
        </div>
      </div>

      <TopUpDialog open={topUpOpen} onOpenChange={setTopUpOpen} methods={methodOptions} />
      <TransactionSheet txn={selected} orgName={org.name} balanceAfter={selected ? balances.get(selected.id) : undefined} onClose={() => setSelected(null)} />
    </div>
  )
}

function MoneyInput({ id, label, value, onChange, error, disabled }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">$</span>
        <Input id={id} inputMode="decimal" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className="h-10 rounded-xl pl-6 tabular" />
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
