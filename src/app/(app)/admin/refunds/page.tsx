"use client"

import * as React from "react"
import { Check, CircleCheck, CircleX, Clock, Gift, HandCoins, Plus, Undo2, X } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { DetailRow } from "@/components/admin/admin-utils"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { SearchInput } from "@/components/shared/search-input"
import { EmptyState } from "@/components/shared/empty-state"
import { CopyButton } from "@/components/shared/copy-button"
import { FormField } from "@/components/shared/form-field"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { creditHistory as seedCredits, orgs, refundRequests as seedRefunds, type RefundRequest } from "@/lib/mock-data"
import { dateFmt, dateTimeFmt, usd } from "@/lib/format"
import { useAppState } from "@/providers/app-state"

type Refund = RefundRequest & { approvedAmount?: number; decidedAt?: string; decisionNote?: string }
type Credit = (typeof seedCredits)[number]

export default function RefundsPage() {
  const [refunds, setRefunds] = React.useState<Refund[]>(seedRefunds)
  const [credits, setCredits] = React.useState<Credit[]>(seedCredits)
  const [status, setStatus] = React.useState("pending")
  const [q, setQ] = React.useState("")
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [issuing, setIssuing] = React.useState(false)
  const { audit } = useAppState()

  const filtered = refunds.filter(
    (r) => (status === "all" || r.status === status) && `${r.org} ${r.reason} ${r.id} ${r.requester}`.toLowerCase().includes(q.toLowerCase()),
  )
  const pending = refunds.filter((r) => r.status === "pending")
  const approved = refunds.filter((r) => r.status === "approved")
  const counts = { pending: pending.length, approved: approved.length, rejected: refunds.filter((r) => r.status === "rejected").length, all: refunds.length }
  const selected = refunds.find((r) => r.id === openId) ?? null

  const decide = (id: string, patch: Partial<Refund>) => setRefunds((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch, decidedAt: new Date().toISOString() } : r)))

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Refunds & Credits"
        description="Review refund requests, approve or reject with an audit trail, and issue account credits."
        actions={<Button onClick={() => setIssuing(true)}><Plus /> Issue credit</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending requests" value={pending.length} icon={Clock} tone="warning" hint="Awaiting review" />
        <StatCard label="Pending amount" value={usd(pending.reduce((s, r) => s + r.amount, 0))} icon={HandCoins} hint="If fully approved" />
        <StatCard label="Approved this month" value={usd(approved.reduce((s, r) => s + (r.approvedAmount ?? r.amount), 0))} icon={CircleCheck} hint={`${approved.length} requests`} />
        <StatCard label="Credits issued" value={usd(credits.reduce((s, c) => s + c.amount, 0))} icon={Gift} hint={`${credits.length} credits · last 30 days`} />
      </div>

      <SectionCard
        title="Refund requests" icon={Undo2} tone="navy"
        action={<SearchInput value={q} onChange={setQ} placeholder="Search org, reason, ID…" />}
      >
        <Tabs value={status} onValueChange={setStatus} className="relative mb-4 max-w-full overflow-x-auto">
          <TabsList>
            {(["pending", "approved", "rejected", "all"] as const).map((s) => (
              <TabsTrigger key={s} value={s} className="gap-1.5 capitalize">
                {s} <span className="rounded-full bg-surface px-1.5 text-[11px] tabular">{counts[s]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {filtered.length === 0 ? (
          <EmptyState icon={Undo2} title="No refund requests" description={status === "pending" ? "You’re all caught up — nothing is waiting for review." : "No requests match these filters."} />
        ) : (
          <DataTable minWidth={760}>
            <thead>
              <tr>
                <Th>Request</Th>
                <Th>Organization</Th>
                <Th>Reason</Th>
                <Th align="right">Amount</Th>
                <Th>Requested</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <Tr key={r.id} onClick={() => setOpenId(r.id)} label={`Open refund ${r.id}`}>
                  <Td className="font-mono text-xs">{r.id}</Td>
                  <Td><div className="font-medium">{r.org}</div><div className="text-xs text-muted-foreground">{r.requester}</div></Td>
                  <Td className="max-w-xs"><span className="line-clamp-1 text-muted-foreground">{r.reason}</span></Td>
                  <Td align="right" className="font-medium">{usd(r.approvedAmount ?? r.amount)}</Td>
                  <Td className="text-muted-foreground">{dateFmt(r.requested)}</Td>
                  <Td><StatusBadge status={r.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </SectionCard>

      <CreditTable credits={credits} />

      <RefundSheet
        refund={selected}
        onClose={() => setOpenId(null)}
        onApprove={(amount) => {
          if (!selected) return
          decide(selected.id, { status: "approved", approvedAmount: amount })
          toast.success(`Refund ${selected.id} approved`, { description: `${usd(amount)} credited to ${selected.org}’s wallet (demo).` })
          audit({ action: "Refund approved", resource: `${selected.id} · ${selected.org}`, description: `${usd(amount)} of ${usd(selected.amount)} requested — ${selected.reason}`, category: "billing" })
        }}
        onReject={(note) => {
          if (!selected) return
          decide(selected.id, { status: "rejected", decisionNote: note })
          toast(`Refund ${selected.id} rejected`, { description: "The requester will be notified with your reason." })
          audit({ action: "Refund rejected", resource: `${selected.id} · ${selected.org}`, description: note, category: "billing" })
        }}
      />

      <Dialog open={issuing} onOpenChange={setIssuing}>
        {issuing && (
          <IssueCreditDialog
            onCancel={() => setIssuing(false)}
            onIssue={(c) => {
              setCredits((cs) => [c, ...cs])
              setIssuing(false)
              toast.success(`${usd(c.amount)} credit issued`, { description: c.org })
              audit({ action: "Credit issued", resource: c.org, description: `${usd(c.amount)} — ${c.reason}`, category: "billing" })
            }}
          />
        )}
      </Dialog>
    </div>
  )
}

function CreditTable({ credits }: { credits: Credit[] }) {
  const p = usePagination(credits, 6)
  return (
    <SectionCard title="Credit history" icon={Gift} tone="gold" description="Promotional, goodwill and SLA credits applied to customer wallets">
      <DataTable minWidth={640}>
        <thead>
          <tr>
            <Th>Credit</Th>
            <Th>Organization</Th>
            <Th>Reason</Th>
            <Th>Issued by</Th>
            <Th>Date</Th>
            <Th align="right">Amount</Th>
          </tr>
        </thead>
        <tbody>
          {p.slice.map((c) => (
            <Tr key={c.id}>
              <Td className="font-mono text-xs">{c.id}</Td>
              <Td className="font-medium">{c.org}</Td>
              <Td className="text-muted-foreground">{c.reason}</Td>
              <Td>{c.issuedBy}</Td>
              <Td className="text-muted-foreground">{dateFmt(c.date)}</Td>
              <Td align="right" className="font-medium text-success">+{usd(c.amount)}</Td>
            </Tr>
          ))}
        </tbody>
      </DataTable>
      {p.pageCount > 1 && <Pagination {...p} />}
    </SectionCard>
  )
}

function RefundSheet({ refund, onClose, onApprove, onReject }: { refund: Refund | null; onClose: () => void; onApprove: (amount: number) => void; onReject: (note: string) => void }) {
  const [approveOpen, setApproveOpen] = React.useState(false)
  const [rejecting, setRejecting] = React.useState(false)
  const [amount, setAmount] = React.useState("")
  const [note, setNote] = React.useState("")
  const [noteError, setNoteError] = React.useState("")

  React.useEffect(() => {
    setRejecting(false)
    setNote("")
    setNoteError("")
    setAmount(refund ? String(refund.amount) : "")
  }, [refund?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const amt = Number(amount)
  const amountError = !refund ? "" : amount.trim() === "" || Number.isNaN(amt) || amt <= 0 ? "Enter an amount greater than 0." : amt > refund.amount ? `Cannot exceed the requested ${usd(refund.amount)}.` : ""

  const timeline = refund
    ? [
        { label: "Original charge", detail: refund.transactionId, time: refund.requested, icon: HandCoins },
        { label: "Refund requested", detail: `by ${refund.requester}`, time: refund.requested, icon: Undo2 },
        ...(refund.status !== "pending"
          ? [{ label: refund.status === "approved" ? "Approved" : "Rejected", detail: refund.decisionNote ?? (refund.status === "approved" ? "Credited to wallet" : refund.notes ?? ""), time: refund.decidedAt ?? refund.requested, icon: refund.status === "approved" ? CircleCheck : CircleX }]
          : []),
      ]
    : []

  return (
    <Sheet open={!!refund} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        {refund && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-2">
                <SheetTitle>Refund {refund.id}</SheetTitle>
                <StatusBadge status={refund.status} />
              </div>
              <SheetDescription>{refund.reason}</SheetDescription>
            </SheetHeader>
            <div className="space-y-6 p-6">
              <div className="rounded-2xl bg-surface p-5">
                <div className="text-xs text-muted-foreground">Requested amount</div>
                <div className="mt-1 text-3xl font-semibold tracking-tight tabular">{usd(refund.amount)}</div>
                {refund.approvedAmount !== undefined && refund.approvedAmount !== refund.amount && (
                  <div className="mt-1 text-sm text-success">Partially approved: {usd(refund.approvedAmount)}</div>
                )}
              </div>
              <dl className="divide-y">
                <DetailRow label="Organization">{refund.org}</DetailRow>
                <DetailRow label="Requester">{refund.requester}</DetailRow>
                <DetailRow label="Requested">{dateTimeFmt(refund.requested)} UTC</DetailRow>
                <DetailRow label="Transaction">
                  <span className="inline-flex items-center gap-1 font-mono text-xs">
                    {refund.transactionId}
                    <CopyButton value={refund.transactionId} size="icon-xs" label="Transaction ID copied" />
                  </span>
                </DetailRow>
                {refund.model && <DetailRow label="Model">{refund.model}</DetailRow>}
              </dl>
              {refund.notes && (
                <div className="rounded-xl border p-4 text-sm">
                  <div className="mb-1 text-xs font-medium text-muted-foreground">Internal notes</div>
                  {refund.notes}
                </div>
              )}
              <div>
                <h3 className="mb-3 text-sm font-semibold">Timeline</h3>
                <ol className="space-y-4">
                  {timeline.map((t, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy-soft text-navy"><t.icon className="size-3.5" /></span>
                      <div className="min-w-0 text-sm">
                        <div className="font-medium">{t.label}</div>
                        <div className="text-xs text-muted-foreground">{t.detail} · {dateTimeFmt(t.time)}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {refund.status === "pending" && rejecting && (
                <div className="space-y-2">
                  <Label htmlFor="reject-note" className="text-[13px]">Reason for rejection</Label>
                  <Textarea id="reject-note" value={note} onChange={(e) => { setNote(e.target.value); setNoteError("") }} placeholder="Explain why this refund can’t be approved…" aria-invalid={!!noteError} aria-describedby={noteError ? "reject-note-error" : undefined} className="min-h-24 rounded-xl" autoFocus />
                  {noteError && <p id="reject-note-error" role="alert" className="text-[13px] text-danger">{noteError}</p>}
                </div>
              )}
            </div>
            {refund.status === "pending" && (
              <SheetFooter className="mt-auto flex-row border-t p-6">
                {rejecting ? (
                  <>
                    <Button variant="ghost" className="flex-1" onClick={() => setRejecting(false)}>Cancel</Button>
                    <Button
                      className="flex-1 bg-danger text-white hover:bg-danger/90"
                      onClick={() => {
                        if (note.trim().length < 10) return setNoteError("Please give a reason of at least 10 characters.")
                        onReject(note.trim())
                        setRejecting(false)
                      }}
                    >
                      Confirm rejection
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="flex-1" onClick={() => setRejecting(true)}><X /> Reject</Button>
                    <Button className="flex-1" onClick={() => setApproveOpen(true)}><Check /> Approve</Button>
                  </>
                )}
              </SheetFooter>
            )}

            <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Approve refund for {refund.org}?</AlertDialogTitle>
                  <AlertDialogDescription>The amount is credited to the organization’s wallet. You can approve a partial amount.</AlertDialogDescription>
                </AlertDialogHeader>
                <FormField id="approve-amount" label="Refund amount (USD)" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} error={amountError} hint={`Requested: ${usd(refund.amount)}`} />
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={!!amountError}
                    onClick={(e) => {
                      if (amountError) return e.preventDefault()
                      onApprove(+amt.toFixed(2))
                    }}
                  >
                    Approve {amountError ? "" : usd(amt)}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function IssueCreditDialog({ onIssue, onCancel }: { onIssue: (c: Credit) => void; onCancel: () => void }) {
  const [org, setOrg] = React.useState("")
  const [amount, setAmount] = React.useState("")
  const [reason, setReason] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)
  const n = Number(amount)
  const errors = {
    org: !org ? "Choose an organization." : "",
    amount: amount.trim() === "" || Number.isNaN(n) || n <= 0 ? "Enter an amount greater than 0." : n > 10000 ? "Credits above $10,000 require finance approval." : "",
    reason: reason.trim().length < 3 ? "Add a short reason." : "",
  }
  const valid = !errors.org && !errors.amount && !errors.reason
  return (
    <DialogContent className="sm:max-w-md">
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault()
          setSubmitted(true)
          if (!valid) return
          onIssue({ id: `cr_${Date.now().toString().slice(-4)}`, org, amount: +n.toFixed(2), reason: reason.trim(), issuedBy: "You (admin)", date: new Date().toISOString() })
        }}
      >
        <DialogHeader>
          <DialogTitle>Issue credit</DialogTitle>
          <DialogDescription>Credits are added to the organization’s wallet immediately.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="credit-org" className="text-[13px]">Organization</Label>
            <Select value={org} onValueChange={setOrg}>
              <SelectTrigger id="credit-org" aria-invalid={submitted && !!errors.org} className="h-11 w-full rounded-xl"><SelectValue placeholder="Select organization…" /></SelectTrigger>
              <SelectContent>
                {orgs.map((o) => (
                  <SelectItem key={o.id} value={o.name}>{o.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {submitted && errors.org && <p role="alert" className="text-[13px] text-danger">{errors.org}</p>}
          </div>
          <FormField id="credit-amount" label="Amount (USD)" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} error={submitted ? errors.amount : undefined} />
          <FormField id="credit-reason" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. SLA credit for latency breach" error={submitted ? errors.reason : undefined} />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit">Issue credit</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
