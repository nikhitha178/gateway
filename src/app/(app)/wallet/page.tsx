"use client"

import * as React from "react"
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, BellRing, CalendarClock, Flame, Gift, Plus, RefreshCcw, Wallet, TrendingUp, ArrowLeftRight } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { CopyButton } from "@/components/shared/copy-button"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { AreaTrend } from "@/components/charts/charts"
import { TopUpDialog, type PaymentMethodOption } from "@/components/billing/top-up-dialog"
import { PaymentMethods, type Card } from "@/components/billing/payment-methods"
import { useAppState } from "@/providers/app-state"
import { paymentMethods, usageDaily, type Transaction } from "@/lib/mock-data"
import { dateTimeFmt, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type Filter = "all" | "top-up" | "usage" | "credits"

const typeLabel: Record<Transaction["type"], string> = {
  "top-up": "Top-up",
  usage: "Usage",
  refund: "Refund",
  credit: "Credit",
  adjustment: "Adjustment",
}

export default function WalletPage() {
  const { balance, transactions, org } = useAppState()
  const [topUpOpen, setTopUpOpen] = React.useState(false)
  const [cards, setCards] = React.useState<Card[]>(paymentMethods)
  const [filter, setFilter] = React.useState<Filter>("all")
  const [selected, setSelected] = React.useState<Transaction | null>(null)

  const [auto, setAuto] = React.useState({ enabled: true, threshold: "500", amount: "1000" })
  const [autoErr, setAutoErr] = React.useState<Record<string, string>>({})
  const [alerts, setAlerts] = React.useState({ enabled: true, threshold: "250" })
  const [alertErr, setAlertErr] = React.useState("")

  const spentMonth = usageDaily.reduce((s, d) => s + d.cost, 0)
  const last7 = usageDaily.slice(-7)
  const avgBurn = last7.reduce((s, d) => s + d.cost, 0) / last7.length
  const runway = balance > 0 ? Math.floor(balance / avgBurn) : 0
  const credits = transactions.filter((t) => (t.type === "credit" || t.type === "refund") && t.status === "completed").reduce((s, t) => s + t.amount, 0)

  const tone = balance < 0 ? "danger" : balance < 500 ? "warning" : "ok"

  const methodOptions: PaymentMethodOption[] = [
    ...[...cards].sort((a, b) => Number(b.default) - Number(a.default)).map((c) => ({ id: c.id, label: c.brand, detail: `•••• ${c.last4}`, kind: "card" as const })),
    { id: "bank", label: "Bank transfer", detail: "Settles in 1–2 business days", kind: "bank" },
  ]

  const filtered = transactions.filter((t) =>
    filter === "all" ? true : filter === "credits" ? t.type === "credit" || t.type === "refund" : filter === "usage" ? t.type === "usage" || t.type === "adjustment" : t.type === filter,
  )
  const pg = usePagination(filtered, 8)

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
      description: auto.enabled ? `We’ll add ${usd(a)} when balance drops below ${usd(t)} (simulated).` : undefined,
    })
  }

  const saveAlerts = (e: React.FormEvent) => {
    e.preventDefault()
    const t = Number(alerts.threshold)
    if (alerts.enabled && (!alerts.threshold || !Number.isFinite(t) || t < 1)) return setAlertErr("Enter a threshold of at least $1.")
    setAlertErr("")
    toast.success("Alert preferences saved")
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Wallet"
        description={`Prepaid balance for ${org.name}. Usage is settled daily against this balance.`}
        actions={
          <Button onClick={() => setTopUpOpen(true)}>
            <Plus /> Top up
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-label="Current balance"
          className={cn(
            "relative min-w-0 overflow-hidden rounded-2xl border p-6 shadow-soft lg:col-span-1",
            tone === "danger" ? "bg-danger-soft" : tone === "warning" ? "bg-warning-soft" : "bg-navy-soft",
          )}
        >
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Wallet className="size-4" /> Available balance
          </div>
          <p className={cn("mt-3 text-4xl font-semibold tracking-tight tabular sm:text-5xl", tone === "danger" && "text-danger", tone === "warning" && "text-warning", tone === "ok" && "text-navy")}>
            {usd(balance)}
          </p>
          {tone !== "ok" && (
            <p className={cn("mt-3 flex items-center gap-1.5 text-sm", tone === "danger" ? "text-danger" : "text-warning")}>
              <AlertTriangle className="size-4" />
              {tone === "danger" ? "Balance is negative — API requests may be paused." : "Balance is low. Top up to avoid interruptions."}
            </p>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            {balance > 0 ? <>About <span className="font-medium text-foreground tabular">{runway} days</span> of runway at current usage.</> : "Add funds to resume usage."}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => setTopUpOpen(true)}>
              <Plus /> Top up
            </Button>
            <Button variant="outline" onClick={() => document.getElementById("auto-recharge")?.scrollIntoView({ behavior: "smooth" })}>
              <RefreshCcw /> Auto-recharge
            </Button>
          </div>
          <Wallet className="pointer-events-none absolute -right-6 -bottom-6 size-36 text-foreground/[0.04]" aria-hidden />
        </section>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:col-span-2">
          <StatCard label="Spent this month" value={usd(spentMonth)} delta={8.4} icon={Flame} invertDelta deltaLabel="vs last month" />
          <StatCard label="Avg. daily burn" value={usd(avgBurn)} hint="Last 7 days" icon={ArrowUpRight} />
          <StatCard label="Projected runway" value={balance > 0 ? `${runway} days` : "—"} hint={balance > 0 ? "At current burn rate" : "No balance remaining"} icon={CalendarClock} />
          <StatCard label="Credits & refunds" value={usd(credits)} hint="Applied this period" icon={Gift} tone="gold" />
        </div>
      </div>

      <SectionCard title="Spend trend" icon={TrendingUp} tone="navy" description="Daily usage cost, last 30 days">
        <AreaTrend data={usageDaily} xKey="date" series={[{ key: "cost", label: "Cost" }]} format={(v) => usd(v, 0)} label="Daily spend over the last 30 days" />
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard title="Transactions" icon={ArrowLeftRight} tone="navy" description="Top-ups, usage settlements, refunds and credits." className="lg:col-span-2">
          <Tabs value={filter} onValueChange={(v) => { setFilter(v as Filter); pg.setPage(1) }} className="mb-4">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="top-up">Top-ups</TabsTrigger>
              <TabsTrigger value="usage">Usage</TabsTrigger>
              <TabsTrigger value="credits">Refunds & credits</TabsTrigger>
            </TabsList>
          </Tabs>
          {filtered.length === 0 ? (
            <EmptyState title="No transactions" description="Nothing matches this filter yet." />
          ) : (
            <>
              <DataTable minWidth={560}>
                <thead>
                  <tr>
                    <Th>Date</Th>
                    <Th>Description</Th>
                    <Th>Type</Th>
                    <Th>Status</Th>
                    <Th align="right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {pg.slice.map((t) => (
                    <Tr key={t.id} onClick={() => setSelected(t)} label={`${t.description}, ${usd(t.amount)}`}>
                      <Td className="whitespace-nowrap text-muted-foreground tabular">{dateTimeFmt(t.date)}</Td>
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", t.amount >= 0 ? "bg-success-soft text-success" : "bg-surface text-muted-foreground")}>
                            {t.amount >= 0 ? <ArrowDownLeft className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{t.description}</span>
                            {t.method && <span className="block text-xs text-muted-foreground">{t.method}</span>}
                          </span>
                        </div>
                      </Td>
                      <Td className="text-muted-foreground">{typeLabel[t.type]}</Td>
                      <Td><StatusBadge status={t.status} /></Td>
                      <Td align="right" className={cn("font-medium", t.amount >= 0 && "text-success")}>
                        {t.amount >= 0 ? "+" : "−"}
                        {usd(Math.abs(t.amount))}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
              <Pagination {...pg} />
            </>
          )}
        </SectionCard>

        <div className="min-w-0 space-y-6">
          <PaymentMethods cards={cards} setCards={setCards} />

          <SectionCard
            title={<span id="auto-recharge" className="scroll-mt-24">Auto-recharge</span>}
            description="Top up automatically when your balance runs low."
            action={<Switch checked={auto.enabled} onCheckedChange={(v) => setAuto((a) => ({ ...a, enabled: v }))} aria-label="Enable auto-recharge" />}
          >
            <form onSubmit={saveAuto} className="space-y-4" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <MoneyInput id="auto-threshold" label="When below" value={auto.threshold} onChange={(v) => setAuto((a) => ({ ...a, threshold: v }))} error={autoErr.threshold} disabled={!auto.enabled} />
                <MoneyInput id="auto-amount" label="Add" value={auto.amount} onChange={(v) => setAuto((a) => ({ ...a, amount: v }))} error={autoErr.amount} disabled={!auto.enabled} />
              </div>
              <Button type="submit" size="sm" variant="outline" className="w-full">Save auto-recharge</Button>
            </form>
          </SectionCard>

          <SectionCard
            title="Low-balance alerts"
            description="Email owners and billing admins."
            action={<Switch checked={alerts.enabled} onCheckedChange={(v) => setAlerts((a) => ({ ...a, enabled: v }))} aria-label="Enable low-balance alerts" />}
          >
            <form onSubmit={saveAlerts} className="space-y-4" noValidate>
              <MoneyInput id="alert-threshold" label="Alert when balance is below" value={alerts.threshold} onChange={(v) => { setAlerts((a) => ({ ...a, threshold: v })); setAlertErr("") }} error={alertErr} disabled={!alerts.enabled} />
              <Button type="submit" size="sm" variant="outline" className="w-full">
                <BellRing /> Save alerts
              </Button>
            </form>
          </SectionCard>
        </div>
      </div>

      <TopUpDialog open={topUpOpen} onOpenChange={setTopUpOpen} methods={methodOptions} />

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-md">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>Transaction details</SheetTitle>
                <SheetDescription>{selected.description}</SheetDescription>
              </SheetHeader>
              <div className="space-y-6 px-4">
                <div className="rounded-2xl bg-surface p-5 text-center">
                  <p className={cn("text-3xl font-semibold tracking-tight tabular", selected.amount >= 0 && "text-success")}>
                    {selected.amount >= 0 ? "+" : "−"}
                    {usd(Math.abs(selected.amount))}
                  </p>
                  <div className="mt-2 flex justify-center"><StatusBadge status={selected.status} /></div>
                </div>
                <dl className="divide-y text-sm">
                  {[
                    ["Transaction ID", <span key="id" className="flex items-center gap-1 font-mono text-xs">{selected.id}<CopyButton value={selected.id} size="icon-xs" label="Transaction ID copied" /></span>],
                    ["Type", typeLabel[selected.type]],
                    ["Date", dateTimeFmt(selected.date) + " UTC"],
                    ["Method", selected.method ?? "Wallet balance"],
                    ["Organization", org.name],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                {selected.status === "failed" && (
                  <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">The payment was declined by the issuer. Try another method.</p>
                )}
                {selected.status === "pending" && (
                  <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">Bank transfers usually settle within 1–2 business days.</p>
                )}
                <Button variant="outline" className="w-full" onClick={() => toast("Receipt download started", { description: "Demo — no file is generated." })}>
                  Download receipt
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function MoneyInput({ id, label, value, onChange, error, disabled }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[13px] text-muted-foreground">{label}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">$</span>
        <Input id={id} inputMode="decimal" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className="h-10 rounded-xl pl-6 tabular" />
      </div>
      {error && <p id={`${id}-err`} role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  )
}
