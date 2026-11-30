"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpRight, Ban, Building2, Gift, LogIn, RotateCcw, Users, Wallet } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { SearchInput } from "@/components/shared/search-input"
import { EmptyState } from "@/components/shared/empty-state"
import { FormField } from "@/components/shared/form-field"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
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
import { DetailRow, MiniStat } from "@/components/access/shared"
import { useAppState } from "@/providers/app-state"
import { CURRENT_ORG_ID } from "@/lib/gateway-data"
import { type Org } from "@/lib/mock-data"
import { dateFmt, dateTimeFmt, initials, num, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const planTone: Record<Org["plan"], Tone> = { Enterprise: "navy", Growth: "gold", Starter: "neutral" }

function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-9 w-full rounded-lg sm:w-36"><SelectValue /></SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

export default function OrganizationsPage() {
  // Platform-level demo edits (plan, status, credits) are kept on this page.
  // Organization edits go to shared app state so /admin/organizations/[id] and the org switcher see them.
  const { orgs, updateOrg, audit, auditLog } = useAppState()
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [q, setQ] = React.useState("")
  const [plan, setPlan] = React.useState("all")
  const [status, setStatus] = React.useState("all")

  const selected = orgs.find((o) => o.id === openId) ?? null

  const filtered = orgs.filter((o) => (plan === "all" || o.plan === plan) && (status === "all" || o.status === status) && `${o.name} ${o.owner} ${o.country}`.toLowerCase().includes(q.toLowerCase()))
  const { sorted, headerProps } = useSort(filtered, "monthlySpend")
  const page = usePagination(sorted, 8)
  const reset = () => page.setPage(1)

  return (
    <div className="space-y-8">
      <PageHeader title="Organizations" description="Every customer organization on the platform. Open one for account details, members, spend and API keys." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Organizations" value={orgs.length} icon={Building2} hint={`${orgs.filter((o) => o.status === "active").length} active · ${orgs.filter((o) => o.status === "trial").length} trial`} />
        <StatCard label="Total members" value={num(orgs.reduce((s, o) => s + o.members, 0))} icon={Users} hint="Across all organizations" />
        <StatCard label="Spend · month to date" value={usd(orgs.reduce((s, o) => s + o.monthlySpend, 0), 0)} icon={Wallet} hint="All organizations" />
        <StatCard label="Negative balances" value={orgs.filter((o) => o.balance < 0).length} icon={Ban} tone={orgs.some((o) => o.balance < 0) ? "danger" : "success"} hint="Requests paused until topped up" />
      </div>

      <SectionCard
        title="All organizations" icon={Building2} tone="navy"
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <SearchInput value={q} onChange={(v) => { setQ(v); reset() }} placeholder="Search name, owner, country…" className="sm:w-60" label="Search organizations" />
            <FilterSelect value={plan} onChange={(v) => { setPlan(v); reset() }} label="Filter by plan" options={[{ value: "all", label: "All plans" }, { value: "Enterprise", label: "Enterprise" }, { value: "Growth", label: "Growth" }, { value: "Starter", label: "Starter" }]} />
            <FilterSelect value={status} onChange={(v) => { setStatus(v); reset() }} label="Filter by status" options={[{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "trial", label: "Trial" }, { value: "suspended", label: "Suspended" }]} />
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState icon={Building2} title="No organizations found" description="Try adjusting your search or filters." action={<Button variant="outline" onClick={() => { setQ(""); setPlan("all"); setStatus("all") }}>Clear filters</Button>} />
        ) : (
          <>
            <DataTable minWidth={900}>
              <thead>
                <tr>
                  <Th><SortHeader label="Organization" {...headerProps("name")} /></Th>
                  <Th>Plan</Th>
                  <Th align="right"><SortHeader label="Members" align="right" {...headerProps("members")} /></Th>
                  <Th align="right"><SortHeader label="Balance" align="right" {...headerProps("balance")} /></Th>
                  <Th align="right"><SortHeader label="Spend · MTD" align="right" {...headerProps("monthlySpend")} /></Th>
                  <Th>Status</Th>
                  <Th><SortHeader label="Created" {...headerProps("created")} /></Th>
                  <Th><span className="sr-only">Open</span></Th>
                </tr>
              </thead>
              <tbody>
                {page.slice.map((o) => (
                  <Tr key={o.id} onClick={() => setOpenId(o.id)} label={`Quick view ${o.name}`}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-icon-navy-bg text-[11px] font-semibold text-icon-navy">{initials(o.name)}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-medium">
                            {o.name}
                            {o.id === CURRENT_ORG_ID && <StatusBadge tone="gold" dot={false} className="px-1.5 py-0 text-[10px]">Your org</StatusBadge>}
                          </div>
                          <div className="text-xs text-muted-foreground">{o.owner} · {o.country}</div>
                        </div>
                      </div>
                    </Td>
                    <Td><StatusBadge tone={planTone[o.plan]} dot={false}>{o.plan}</StatusBadge></Td>
                    <Td align="right">{o.members}</Td>
                    <Td align="right" className={cn("font-medium", o.balance < 0 && "text-danger")}>{usd(o.balance)}</Td>
                    <Td align="right">{usd(o.monthlySpend)}</Td>
                    <Td><StatusBadge status={o.status} /></Td>
                    <Td className="text-muted-foreground">{dateFmt(o.created)}</Td>
                    <Td align="right">
                      <Button variant="ghost" size="sm" asChild onClick={(e) => e.stopPropagation()}>
                        <Link href={`/admin/organizations/${o.id}`}>Open <ArrowUpRight /></Link>
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...page} />
          </>
        )}
      </SectionCard>

      <OrgSheet
        org={selected}
        activity={selected ? auditLog.filter((e) => `${e.resource} ${e.description}`.includes(selected.name)).slice(0, 5) : []}
        onClose={() => setOpenId(null)}
        onPlan={(p) => {
          if (!selected) return
          updateOrg(selected.id, { plan: p })
          audit({ action: "Plan changed", resource: selected.name, description: `${selected.plan} → ${p}.`, category: "organization" })
          toast.success(`${selected.name} moved to ${p}`)
        }}
        onStatus={(s) => {
          if (!selected) return
          updateOrg(selected.id, { status: s })
          audit({ action: s === "suspended" ? "Organization suspended" : "Organization reactivated", resource: selected.name, description: s === "suspended" ? "All API keys blocked (simulated)." : "API keys accept requests again.", category: "organization" })
          if (s === "suspended") toast.warning(`${selected.name} suspended`, { description: "API keys are blocked until reactivated (simulated)." })
          else toast.success(`${selected.name} reactivated`)
        }}
        onCredit={(amount, reason) => {
          if (!selected) return
          updateOrg(selected.id, { balance: +(selected.balance + amount).toFixed(2) })
          audit({ action: "Credit issued", resource: selected.name, description: `${usd(amount)} — ${reason}`, category: "billing" })
          toast.success(`${usd(amount)} credited to ${selected.name}`, { description: reason })
        }}
      />
    </div>
  )
}

function OrgSheet({ org, activity, onClose, onPlan, onStatus, onCredit }: { org: Org | null; activity: { id: string; actor: string; action: string; resource: string; time: string; status: string }[]; onClose: () => void; onPlan: (p: Org["plan"]) => void; onStatus: (s: Org["status"]) => void; onCredit: (amount: number, reason: string) => void }) {
  const [confirm, setConfirm] = React.useState(false)
  const [creditOpen, setCreditOpen] = React.useState(false)
  const [amount, setAmount] = React.useState("")
  const [reason, setReason] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)

  const n = Number(amount)
  const amountError = amount.trim() === "" || Number.isNaN(n) || n <= 0 ? "Enter an amount greater than 0." : n > 10000 ? "Credits above $10,000 require finance approval." : ""
  const reasonError = reason.trim().length < 3 ? "Add a short reason." : ""
  const suspended = org?.status === "suspended"

  return (
    <Sheet open={!!org} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {org && (
          <>
            <SheetHeader className="border-b p-6">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-icon-gold-bg text-sm font-semibold text-icon-gold">{initials(org.name)}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <SheetTitle>{org.name}</SheetTitle>
                    <StatusBadge status={org.status} />
                  </div>
                  <SheetDescription>{org.slug}.peafox.ai · {org.id}</SheetDescription>
                </div>
              </div>
              <Button asChild size="sm" variant="outline" className="mt-4 w-fit">
                <Link href={`/admin/organizations/${org.id}`}>Open organization <ArrowUpRight /></Link>
              </Button>
            </SheetHeader>
            <div className="space-y-8 p-6">
              <div className="grid grid-cols-3 gap-3">
                <MiniStat label="Balance" value={<span className={cn(org.balance < 0 && "text-danger")}>{usd(org.balance)}</span>} />
                <MiniStat label="Spend · MTD" value={usd(org.monthlySpend, 0)} />
                <MiniStat label="Members" value={String(org.members)} />
              </div>

              <dl className="divide-y">
                <DetailRow label="Owner">{org.owner}</DetailRow>
                <DetailRow label="Country">{org.country}</DetailRow>
                <DetailRow label="Created">{dateFmt(org.created)}</DetailRow>
              </dl>

              <div className="space-y-2">
                <Label htmlFor="org-plan" className="text-[13px]">Plan</Label>
                <Select value={org.plan} onValueChange={(v) => onPlan(v as Org["plan"])}>
                  <SelectTrigger id="org-plan" className="h-10 w-full rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["Starter", "Growth", "Enterprise"] as const).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Administrative actions</h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Button variant="outline" onClick={() => { setAmount(""); setReason(""); setSubmitted(false); setCreditOpen(true) }}><Gift /> Issue credit</Button>
                  <Button variant="outline" onClick={() => toast(`Impersonating ${org.owner}`, { description: "Demo only — no session is opened." })}><LogIn /> Impersonate</Button>
                  <Button variant={suspended ? "default" : "destructive"} onClick={() => setConfirm(true)}>
                    {suspended ? <><RotateCcw /> Reactivate</> : <><Ban /> Suspend</>}
                  </Button>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Recent activity</h3>
                {activity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No audit events for this organization yet.</p>
                ) : (
                  <ol className="space-y-3">
                    {activity.map((e) => (
                      <li key={e.id} className="flex gap-3">
                        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.status === "failed" ? "bg-danger" : "bg-navy")} />
                        <div className="min-w-0 text-sm">
                          <div><span className="font-medium">{e.actor}</span> <span className="text-muted-foreground">{e.action.toLowerCase()}</span> · {e.resource}</div>
                          <div className="text-xs text-muted-foreground">{dateTimeFmt(e.time)} UTC</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>

            <AlertDialog open={confirm} onOpenChange={setConfirm}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{suspended ? `Reactivate ${org.name}?` : `Suspend ${org.name}?`}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {suspended ? "API keys will start accepting requests again immediately." : "All API keys for this organization will be blocked and members will lose access until it is reactivated."} (Simulated.)
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction variant={suspended ? "default" : "destructive"} onClick={() => onStatus(suspended ? "active" : "suspended")}>
                    {suspended ? "Reactivate" : "Suspend organization"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Dialog open={creditOpen} onOpenChange={setCreditOpen}>
              <DialogContent className="sm:max-w-md">
                <form
                  className="space-y-6"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    setSubmitted(true)
                    if (amountError || reasonError) return
                    onCredit(+n.toFixed(2), reason.trim())
                    setCreditOpen(false)
                  }}
                >
                  <DialogHeader>
                    <DialogTitle>Issue credit to {org.name}</DialogTitle>
                    <DialogDescription>Added to the wallet balance immediately (simulated).</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <FormField id="org-credit-amount" label="Amount (USD)" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} error={submitted ? amountError : undefined} autoFocus />
                    <FormField id="org-credit-reason" label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Goodwill credit" error={submitted ? reasonError : undefined} />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setCreditOpen(false)}>Cancel</Button>
                    <Button type="submit">Issue credit</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
