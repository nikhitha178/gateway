"use client"

import * as React from "react"
import { CircleCheck, Clock, Play, Scale, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { DetailRow, FilterSelect } from "@/components/admin/admin-utils"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { providers, reconciliation as seed, type ReconRow } from "@/lib/mock-data"
import { dateFmt, num, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "matched", label: "Matched" },
  { value: "mismatch", label: "Mismatch" },
  { value: "resolved", label: "Resolved" },
  { value: "pending", label: "Pending" },
]

const dayKey = (iso: string) => iso.slice(0, 10)

export default function ReconciliationPage() {
  const [rows, setRows] = React.useState<ReconRow[]>(seed)
  const [day, setDay] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [provider, setProvider] = React.useState("all")
  const [investigating, setInvestigating] = React.useState<string | null>(null)
  const [progress, setProgress] = React.useState<number | null>(null)

  const days = Array.from(new Set(seed.map((r) => dayKey(r.date))))
  const scoped = rows.filter((r) => day === "all" || dayKey(r.date) === day)
  const filtered = scoped.filter((r) => (status === "all" || r.status === status) && (provider === "all" || r.provider === provider))
  const page = usePagination(filtered, 10)
  const mismatches = scoped.filter((r) => r.status === "mismatch")
  const settled = scoped.filter((r) => r.status !== "pending")
  const matchedPct = settled.length ? (settled.filter((r) => r.status === "matched" || r.status === "resolved").length / settled.length) * 100 : 0
  const variance = scoped.reduce((s, r) => s + Math.abs(r.ledgerAmount - r.providerAmount), 0)
  const counts = (s: ReconRow["status"]) => scoped.filter((r) => r.status === s).length
  const selected = rows.find((r) => r.id === investigating) ?? null

  const run = () => {
    setProgress(0)
    let p = 0
    const t = setInterval(() => {
      p += 20
      setProgress(p)
      if (p >= 100) {
        clearInterval(t)
        setRows((rs) => rs.map((r) => (r.status === "pending" ? { ...r, status: "matched" } : r)))
        setTimeout(() => setProgress(null), 400)
        toast.success("Reconciliation complete", { description: "Pending entries for yesterday were matched against provider invoices (simulated)." })
      }
    }, 350)
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Reconciliation"
        description="Daily comparison of provider invoices against the Peafox usage ledger."
        actions={
          <>
            <FilterSelect
              value={day}
              onChange={(v) => {
                setDay(v)
                page.setPage(1)
              }}
              label="Reconciliation date"
              options={[{ value: "all", label: "Last 14 days" }, ...days.map((d) => ({ value: d, label: dateFmt(d) }))]}
            />
            <Button onClick={run} disabled={progress !== null}>
              <Play /> {progress !== null ? "Running…" : "Run reconciliation"}
            </Button>
          </>
        }
      />

      {progress !== null && (
        <div role="status" className="space-y-2 rounded-2xl border bg-card p-5 shadow-soft">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Matching ledger entries with provider invoices…</span>
            <span className="text-muted-foreground tabular">{progress}%</span>
          </div>
          <Progress value={progress} aria-label="Reconciliation progress" />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Matched" value={pct(matchedPct)} icon={CircleCheck} tone="success" hint="of settled entries" />
        <StatCard label="Open mismatches" value={mismatches.length} icon={TriangleAlert} tone="danger" hint="Need investigation" />
        <StatCard label="Total variance" value={usd(variance)} icon={Scale} hint="Absolute provider vs ledger" />
        <StatCard label="Pending" value={counts("pending")} icon={Clock} tone="warning" hint="Awaiting provider invoice" />
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Status summary">
        {(["matched", "mismatch", "resolved", "pending"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(status === s ? "all" : s)}
            aria-pressed={status === s}
            className={cn("rounded-full border px-1 py-1 transition-colors hover:bg-surface", status === s && "border-ring bg-surface")}
          >
            <StatusBadge status={s} className="bg-transparent">{s.charAt(0).toUpperCase() + s.slice(1)} · {counts(s)}</StatusBadge>
          </button>
        ))}
      </div>

      {mismatches.length > 0 && (
        <SectionCard title="Flagged mismatches" icon={TriangleAlert} tone="danger" description="Entries where the ledger and provider invoice disagree">
          <ul className="grid gap-3 md:grid-cols-2">
            {mismatches.slice(0, 6).map((r) => {
              const d = r.ledgerAmount - r.providerAmount
              return (
                <li key={r.id} className="flex min-w-0 items-start gap-3 rounded-xl border border-danger/30 bg-danger-soft/50 p-4">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
                      {r.provider} <span className="font-normal text-muted-foreground">· {dateFmt(r.date)}</span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{r.note}</p>
                    <p className={cn("mt-1 text-sm font-semibold tabular", d < 0 ? "text-danger" : "text-warning")}>{d > 0 ? "+" : ""}{usd(d)}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setInvestigating(r.id)}>Investigate</Button>
                </li>
              )
            })}
          </ul>
        </SectionCard>
      )}

      <SectionCard
        title="Daily reconciliation"
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <FilterSelect value={status} onChange={(v) => { setStatus(v); page.setPage(1) }} label="Status" options={statusOptions} />
            <FilterSelect value={provider} onChange={(v) => { setProvider(v); page.setPage(1) }} label="Provider" options={[{ value: "all", label: "All providers" }, ...providers.slice(0, 5).map((p) => ({ value: p.name, label: p.name }))]} />
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState icon={Scale} title="No entries" description="No reconciliation entries match these filters." />
        ) : (
          <>
            <DataTable minWidth={820}>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Provider</Th>
                  <Th align="right">Provider invoice</Th>
                  <Th align="right">Ledger</Th>
                  <Th align="right">Variance</Th>
                  <Th align="right">Requests</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {page.slice.map((r) => {
                  const d = r.ledgerAmount - r.providerAmount
                  return (
                    <Tr key={r.id} onClick={() => setInvestigating(r.id)} label={`Details for ${r.provider} on ${dateFmt(r.date)}`} className={cn(r.status === "mismatch" && "bg-danger-soft/40")}>
                      <Td className="text-muted-foreground">{dateFmt(r.date)}</Td>
                      <Td className="font-medium">{r.provider}</Td>
                      <Td align="right">{usd(r.providerAmount)}</Td>
                      <Td align="right">{usd(r.ledgerAmount)}</Td>
                      <Td align="right" className={cn("font-medium", d === 0 ? "text-muted-foreground" : r.status === "resolved" ? "text-info" : "text-danger")}>{d === 0 ? "—" : `${d > 0 ? "+" : ""}${usd(d)}`}</Td>
                      <Td align="right" className="text-muted-foreground">{num(r.requests)}</Td>
                      <Td><StatusBadge status={r.status} /></Td>
                    </Tr>
                  )
                })}
              </tbody>
            </DataTable>
            <Pagination {...page} />
          </>
        )}
      </SectionCard>

      <InvestigateSheet
        row={selected}
        onClose={() => setInvestigating(null)}
        onResolve={(note) => {
          if (!selected) return
          setRows((rs) => rs.map((r) => (r.id === selected.id ? { ...r, status: "resolved", note: note || "Resolved by admin", ledgerAmount: r.providerAmount } : r)))
          toast.success("Marked as resolved", { description: `${selected.provider} · ${dateFmt(selected.date)} — adjusting journal entry recorded (demo).` })
          setInvestigating(null)
        }}
      />
    </div>
  )
}

function InvestigateSheet({ row, onClose, onResolve }: { row: ReconRow | null; onClose: () => void; onResolve: (note: string) => void }) {
  const [note, setNote] = React.useState("")
  const d = row ? row.ledgerAmount - row.providerAmount : 0
  return (
    <Sheet open={!!row} onOpenChange={(o) => { if (!o) { onClose(); setNote("") } }}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        {row && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-2">
                <SheetTitle>{row.provider}</SheetTitle>
                <StatusBadge status={row.status} />
              </div>
              <SheetDescription>Reconciliation for {dateFmt(row.date)}</SheetDescription>
            </SheetHeader>
            <div className="space-y-6 p-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-surface p-4">
                  <div className="text-xs text-muted-foreground">Provider invoice</div>
                  <div className="mt-1 text-xl font-semibold tracking-tight tabular">{usd(row.providerAmount)}</div>
                </div>
                <div className="rounded-2xl bg-surface p-4">
                  <div className="text-xs text-muted-foreground">Peafox ledger</div>
                  <div className="mt-1 text-xl font-semibold tracking-tight tabular">{usd(row.ledgerAmount)}</div>
                </div>
              </div>
              <dl className="divide-y">
                <DetailRow label="Variance"><span className={cn(d !== 0 && "text-danger")}>{d === 0 ? "None" : `${d > 0 ? "+" : ""}${usd(d)} (${pct((d / row.providerAmount) * 100, 2)})`}</span></DetailRow>
                <DetailRow label="Requests">{num(row.requests)}</DetailRow>
                <DetailRow label="Avg. per request">{usd(row.providerAmount / row.requests, 5)}</DetailRow>
                <DetailRow label="Entry ID"><span className="font-mono text-xs">{row.id}</span></DetailRow>
              </dl>
              {row.note && (
                <div className={cn("rounded-xl border p-4 text-sm", row.status === "mismatch" && "border-danger/30 bg-danger-soft/50")}>
                  <div className="mb-1 text-xs font-medium text-muted-foreground">{row.status === "mismatch" ? "Detected cause" : "Note"}</div>
                  {row.note}
                </div>
              )}
              {row.status === "mismatch" && (
                <div className="space-y-2">
                  <Label htmlFor="resolve-note" className="text-[13px]">Resolution note</Label>
                  <Textarea id="resolve-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe the adjustment made…" className="min-h-20 rounded-xl" />
                </div>
              )}
            </div>
            {row.status === "mismatch" && (
              <SheetFooter className="mt-auto border-t p-6">
                <Button onClick={() => { onResolve(note.trim()); setNote("") }}><CircleCheck /> Mark resolved</Button>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
