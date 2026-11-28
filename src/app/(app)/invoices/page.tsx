"use client"

import * as React from "react"
import { AlertCircle, Building2, CalendarDays, CheckCircle2, Download, FileText, Loader2, Pencil } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { FormField } from "@/components/shared/form-field"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { downloadInvoice, InvoiceView, type BillingDetails, type InvoiceRecord } from "@/components/billing/invoice-view"
import { useAppState } from "@/providers/app-state"
import { invoices as seedInvoices, NOW } from "@/lib/mock-data"
import { downloadCsv, filterFacts, groupBy, totals } from "@/lib/analytics"
import { compact, dateFmt, usd } from "@/lib/format"

const r2 = (n: number) => Math.round(n * 100) / 100

/** The current period is a draft whose amount is the month-to-date metered spend. */
function draftInvoice(): InvoiceRecord {
  const facts = filterFacts({ range: "mtd" })
  const mtd = totals(facts)
  const byModel = groupBy(facts, "model")
  const top = byModel.slice(0, 4)
  const rest = byModel.slice(4)
  const other = r2(mtd.cost - top.reduce((s, g) => s + g.cost, 0))
  const base = seedInvoices[0]
  const periodStart = new Date(Date.UTC(new Date(NOW).getUTCFullYear(), new Date(NOW).getUTCMonth(), 1)).toISOString()
  const issueOn = new Date(Date.UTC(new Date(NOW).getUTCFullYear(), new Date(NOW).getUTCMonth() + 1, 1)).toISOString()
  const due = new Date(new Date(issueOn).getTime() + 14 * 86_400_000).toISOString()
  return {
    ...base,
    period: `${base.period} · month to date`,
    issued: issueOn,
    due,
    periodStart,
    amount: mtd.cost,
    tax: r2(mtd.cost * 0.08),
    status: "draft",
    items: [
      ...top.map((g) => ({ description: `${g.name} — usage`, quantity: `${compact(g.tokens)} tokens`, amount: g.cost })),
      ...(rest.length ? [{ description: `Other models (${rest.length})`, quantity: `${compact(rest.reduce((s, g) => s + g.tokens, 0))} tokens`, amount: other }] : []),
    ],
  }
}
const initialInvoices: InvoiceRecord[] = [draftInvoice(), ...seedInvoices.slice(1)]

type StatusFilter = "all" | InvoiceRecord["status"]

export default function InvoicesPage() {
  const { org } = useAppState()
  const [list, setList] = React.useState<InvoiceRecord[]>(initialInvoices)
  const [query, setQuery] = React.useState("")
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [paying, setPaying] = React.useState(false)
  const [billing, setBilling] = React.useState<BillingDetails>({
    company: org.name,
    email: "billing@northwind.ai",
    address: "500 Howard Street, Suite 300",
    city: "San Francisco, CA 94105",
    country: org.country,
    taxId: "US-84-2210937",
  })
  const [editOpen, setEditOpen] = React.useState(false)

  const withTotal = list.map((i) => ({ ...i, total: +(i.amount + i.tax).toFixed(2) }))
  const filtered = withTotal.filter((i) => {
    const q = query.trim().toLowerCase()
    return (status === "all" || i.status === status) && (!q || i.number.toLowerCase().includes(q) || i.period.toLowerCase().includes(q))
  })
  const sort = useSort(filtered, "issued")
  const pg = usePagination(sort.sorted, 8)

  const outstanding = withTotal.filter((i) => i.status === "open" || i.status === "overdue")
  const outstandingSum = outstanding.reduce((s, i) => s + i.total, 0)
  const paidYtd = withTotal.filter((i) => i.status === "paid" && i.period.endsWith("2026")).reduce((s, i) => s + i.total, 0)
  const draft = withTotal.find((i) => i.status === "draft")

  const current = withTotal.find((i) => i.id === openId) ?? null

  const pay = () => {
    if (!current) return
    setPaying(true)
    setTimeout(() => {
      setList((l) => l.map((i) => (i.id === current.id ? { ...i, status: "paid" } : i)))
      setPaying(false)
      toast.success(`Invoice ${current.number} paid`, { description: "Simulated payment — no charge was made." })
    }, 900)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Invoices"
        description="Monthly statements for metered usage. The current month is a draft that grows with usage and is issued on the 1st."
        actions={
          <Button
            variant="outline"
            onClick={() => {
              downloadCsv("peafox-invoices.csv", sort.sorted.map((i) => ({ number: i.number, period: i.period, issued: i.issued, due: i.due, status: i.status, subtotal_usd: i.amount.toFixed(2), tax_usd: i.tax.toFixed(2), total_usd: i.total.toFixed(2) })))
              toast.success("CSV exported", { description: `${sort.sorted.length} invoices.` })
            }}
          >
            <Download /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Outstanding" value={usd(outstandingSum)} hint={`${outstanding.length} invoice${outstanding.length === 1 ? "" : "s"} unpaid`} icon={AlertCircle} tone="warning" />
        <StatCard label="Paid this year" value={usd(paidYtd)} hint="Including tax" icon={CheckCircle2} tone="success" />
        <StatCard label="Next invoice" value={draft ? dateFmt(draft.issued) : "—"} hint={draft ? `Draft so far ${usd(draft.total)} incl. tax` : "Issued automatically"} icon={CalendarDays} tone="gold" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard className="xl:col-span-2" bodyClassName="pt-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput value={query} onChange={(v) => { setQuery(v); pg.setPage(1) }} placeholder="Search by number or period…" label="Search invoices" />
            <Select value={status} onValueChange={(v) => { setStatus(v as StatusFilter); pg.setPage(1) }}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="void">Void</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={FileText} title="No invoices found" description="Try adjusting your search or status filter." action={<Button size="sm" variant="outline" onClick={() => { setQuery(""); setStatus("all") }}>Reset filters</Button>} />
          ) : (
            <>
              <DataTable minWidth={620}>
                <thead>
                  <tr>
                    <Th><SortHeader label="Invoice" {...sort.headerProps("number")} /></Th>
                    <Th>Period</Th>
                    <Th><SortHeader label="Issued" {...sort.headerProps("issued")} /></Th>
                    <Th>Due</Th>
                    <Th>Status</Th>
                    <Th align="right"><SortHeader label="Total" align="right" {...sort.headerProps("total")} /></Th>
                  </tr>
                </thead>
                <tbody>
                  {pg.slice.map((i) => (
                    <Tr key={i.id} onClick={() => setOpenId(i.id)} label={`Open invoice ${i.number}`}>
                      <Td className="font-mono text-[13px] font-medium">{i.number}</Td>
                      <Td>{i.period}</Td>
                      <Td className="text-muted-foreground">{i.status === "draft" ? <span title="Issue date">Issues {dateFmt(i.issued)}</span> : dateFmt(i.issued)}</Td>
                      <Td className="text-muted-foreground">{dateFmt(i.due)}</Td>
                      <Td><StatusBadge status={i.status} /></Td>
                      <Td align="right" className="font-medium">{usd(i.total)}</Td>
                    </Tr>
                  ))}
                </tbody>
              </DataTable>
              <Pagination {...pg} />
            </>
          )}
        </SectionCard>

        <SectionCard
          title="Billing details"
          icon={Building2}
          description="Shown on every invoice."
          action={<Button size="sm" variant="outline" onClick={() => setEditOpen(true)}><Pencil /> Edit</Button>}
          className="h-fit"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-soft text-navy"><Building2 className="size-4" /></span>
            <dl className="min-w-0 space-y-3 text-sm">
              <div><dt className="text-xs text-muted-foreground">Company</dt><dd className="font-medium">{billing.company}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Billing email</dt><dd className="break-all">{billing.email}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Address</dt><dd>{billing.address}<br />{billing.city}<br />{billing.country}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Tax ID</dt><dd className="font-mono text-[13px]">{billing.taxId || "—"}</dd></div>
            </dl>
          </div>
        </SectionCard>
      </div>

      <Sheet open={!!current} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {current && (
            <>
              <SheetHeader>
                <SheetTitle>Invoice {current.number}</SheetTitle>
                <SheetDescription>{current.period} statement</SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <InvoiceView invoice={current} billing={billing} />
                {current.status === "draft" && (
                  <p className="mt-4 flex items-start gap-2 rounded-xl bg-icon-gold-bg p-3 text-sm text-muted-foreground">
                    <FileText className="mt-0.5 size-4 shrink-0 text-icon-gold" /> Draft — amounts equal month-to-date metered spend and update daily. The final invoice is issued on {dateFmt(current.issued)}.
                  </p>
                )}
                {current.status === "overdue" && (
                  <p className="mt-4 flex items-start gap-2 rounded-xl bg-danger-soft p-3 text-sm text-danger">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" /> This invoice is past due. Pay now to avoid service interruption.
                  </p>
                )}
              </div>
              <SheetFooter className="flex-row flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    downloadInvoice(current, billing)
                    toast.success(`Downloaded ${current.number}.html`, { description: "Open it and use Print → Save as PDF for a PDF copy." })
                  }}
                >
                  <Download /> Download
                </Button>
                {(current.status === "open" || current.status === "overdue") && (
                  <Button onClick={pay} disabled={paying}>
                    {paying && <Loader2 className="animate-spin" />}
                    {paying ? "Processing…" : `Pay ${usd(current.total)}`}
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <BillingDialog open={editOpen} onOpenChange={setEditOpen} value={billing} onSave={(v) => { setBilling(v); toast.success("Billing details updated") }} />
    </div>
  )
}

function BillingDialog({ open, onOpenChange, value, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; value: BillingDetails; onSave: (v: BillingDetails) => void }) {
  const [form, setForm] = React.useState(value)
  const [errors, setErrors] = React.useState<Partial<Record<keyof BillingDetails, string>>>({})

  React.useEffect(() => {
    if (open) {
      setForm(value)
      setErrors({})
    }
  }, [open, value])

  const set = (k: keyof BillingDetails) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Partial<Record<keyof BillingDetails, string>> = {}
    if (form.company.trim().length < 2) er.company = "Company name is required."
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) er.email = "Enter a valid email address."
    if (form.address.trim().length < 5) er.address = "Street address is required."
    if (form.city.trim().length < 2) er.city = "City is required."
    if (form.country.trim().length < 2) er.country = "Country is required."
    if (form.taxId && !/^[A-Z0-9-]{5,20}$/i.test(form.taxId.trim())) er.taxId = "Tax ID should be 5–20 letters, numbers or dashes."
    setErrors(er)
    if (Object.keys(er).length) return
    onSave(form)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>Edit billing details</DialogTitle>
            <DialogDescription>Changes apply to future invoices.</DialogDescription>
          </DialogHeader>
          <FormField id="b-company" label="Company name" value={form.company} onChange={set("company")} error={errors.company} />
          <FormField id="b-email" label="Billing email" type="email" value={form.email} onChange={set("email")} error={errors.email} />
          <FormField id="b-address" label="Street address" value={form.address} onChange={set("address")} error={errors.address} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="b-city" label="City / postcode" value={form.city} onChange={set("city")} error={errors.city} />
            <FormField id="b-country" label="Country" value={form.country} onChange={set("country")} error={errors.country} />
          </div>
          <FormField id="b-tax" label="Tax ID (optional)" value={form.taxId} onChange={set("taxId")} error={errors.taxId} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save details</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
