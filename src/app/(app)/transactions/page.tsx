"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeftRight, Download, SearchX, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { Amount, TransactionSheet, TxnIcon, ledgerSummary, runningBalances, typeLabel } from "@/components/billing/ledger"
import { useAppState } from "@/providers/app-state"
import { downloadCsv } from "@/lib/analytics"
import { type Transaction } from "@/lib/gateway-data"
import { NOW } from "@/lib/mock-data"
import { dateTimeFmt, usd } from "@/lib/format"

type TypeFilter = "all" | "top-up" | "usage" | "credits" | "adjustment"
type StatusFilter = "all" | Transaction["status"]
type RangeFilter = "7" | "14" | "30" | "all"

const DAY = 86_400_000

export default function TransactionsPage() {
  const { transactions, org } = useAppState()
  const [type, setType] = React.useState<TypeFilter>("all")
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [range, setRange] = React.useState<RangeFilter>("all")
  const [query, setQuery] = React.useState("")
  const [selected, setSelected] = React.useState<Transaction | null>(null)

  const balances = React.useMemo(() => runningBalances(transactions), [transactions])
  const summary = ledgerSummary(transactions)

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    // Demo clock is fixed, but demo top-ups use the real clock — compare against whichever is later.
    const ref = Math.max(NOW, ...transactions.map((t) => new Date(t.date).getTime()))
    return transactions
      .filter((t) => (type === "all" ? true : type === "credits" ? t.type === "credit" || t.type === "refund" : t.type === type))
      .filter((t) => status === "all" || t.status === status)
      .filter((t) => range === "all" || ref - new Date(t.date).getTime() <= Number(range) * DAY)
      .filter((t) => !q || [t.id, t.description, t.method ?? "", typeLabel[t.type]].join(" ").toLowerCase().includes(q))
      .map((t) => ({ ...t, balance: balances.get(t.id) ?? 0 }))
  }, [transactions, type, status, range, query, balances])

  const sort = useSort(rows, "date")
  const pg = usePagination(sort.sorted, 12)
  const reset = () => {
    setType("all")
    setStatus("all")
    setRange("all")
    setQuery("")
    pg.setPage(1)
  }

  const exportCsv = () => {
    downloadCsv(
      "peafox-transactions.csv",
      sort.sorted.map((t) => ({ id: t.id, date_utc: t.date, type: typeLabel[t.type], description: t.description, method: t.method ?? "", status: t.status, amount_usd: t.amount.toFixed(2), balance_after_usd: t.balance.toFixed(2) })),
    )
    toast.success("CSV exported", { description: `${sort.sorted.length} transactions.` })
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Transactions"
        description={`The full wallet ledger for ${org.name}: top-ups, nightly usage settlements, credits, refunds and adjustments. Only completed entries move the balance.`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/wallet">
                <Wallet /> Wallet
              </Link>
            </Button>
            <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
              <Download /> Export CSV
            </Button>
          </>
        }
      />

      <dl className="grid grid-cols-2 gap-3 rounded-2xl border bg-card p-4 shadow-soft sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Opening (30d ago)", usd(summary.opening), ""],
          ["Top-ups", `+${usd(summary.topUps)}`, "text-success"],
          ["Credits & refunds", `+${usd(summary.credits + summary.refunds)}`, "text-success"],
          ["Adjustments", usd(summary.adjustments), ""],
          ["Usage", `−${usd(summary.usage)}`, ""],
          ["Settled balance", usd(summary.closing), "text-foreground font-semibold"],
        ].map(([k, v, cls]) => (
          <div key={k} className="min-w-0 rounded-xl bg-surface/60 px-3 py-2.5">
            <dt className="truncate text-xs text-muted-foreground">{k}</dt>
            <dd className={`mt-0.5 text-[15px] font-medium tabular ${cls}`}>{v}</dd>
          </div>
        ))}
      </dl>

      <SectionCard title="Ledger" icon={ArrowLeftRight} tone="navy" description={`${rows.length} of ${transactions.length} entries`}>
        <div className="mb-4 flex flex-col gap-3">
          <div className="relative max-w-full overflow-x-auto">
            <Tabs
              value={type}
              onValueChange={(v) => {
                setType(v as TypeFilter)
                pg.setPage(1)
              }}
            >
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="top-up">Top-ups</TabsTrigger>
                <TabsTrigger value="usage">Usage</TabsTrigger>
                <TabsTrigger value="credits">Credits & refunds</TabsTrigger>
                <TabsTrigger value="adjustment">Adjustments</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
              value={query}
              onChange={(v) => {
                setQuery(v)
                pg.setPage(1)
              }}
              placeholder="Search ID, description, method…"
              label="Search transactions"
            />
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v as StatusFilter)
                pg.setPage(1)
              }}
            >
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={range}
              onValueChange={(v) => {
                setRange(v as RangeFilter)
                pg.setPage(1)
              }}
            >
              <SelectTrigger className="w-full sm:w-40" aria-label="Date range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="14">Last 14 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title="No transactions match" description="Try a different type, status or date range." action={<Button size="sm" variant="outline" onClick={reset}>Reset filters</Button>} />
        ) : (
          <>
            <DataTable minWidth={760}>
              <thead>
                <tr>
                  <Th>
                    <SortHeader label="Date (UTC)" {...sort.headerProps("date")} />
                  </Th>
                  <Th>Description</Th>
                  <Th>Type</Th>
                  <Th>Status</Th>
                  <Th align="right">
                    <SortHeader label="Amount" align="right" {...sort.headerProps("amount")} />
                  </Th>
                  <Th align="right">Balance after</Th>
                </tr>
              </thead>
              <tbody>
                {pg.slice.map((t) => (
                  <Tr key={t.id} onClick={() => setSelected(t)} label={`${t.description}, ${usd(t.amount)}`}>
                    <Td className="whitespace-nowrap text-muted-foreground tabular">{dateTimeFmt(t.date)}</Td>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <TxnIcon t={t} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{t.description}</span>
                          <span className="block font-mono text-[11px] text-muted-foreground">
                            {t.id}
                            {t.method ? ` · ${t.method}` : ""}
                          </span>
                        </span>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{typeLabel[t.type]}</Td>
                    <Td>
                      <StatusBadge status={t.status} />
                    </Td>
                    <Td align="right">
                      <Amount t={t} />
                    </Td>
                    <Td align="right" className="text-muted-foreground">
                      {usd(t.balance)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...pg} />
          </>
        )}
      </SectionCard>

      <TransactionSheet txn={selected} orgName={org.name} balanceAfter={selected ? balances.get(selected.id) : undefined} onClose={() => setSelected(null)} />
    </div>
  )
}
