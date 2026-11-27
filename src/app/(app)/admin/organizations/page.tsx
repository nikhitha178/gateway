"use client"

import * as React from "react"
import { Ban, Building2, Download, Gift, History, LogIn, RotateCcw, Users } from "lucide-react"
import { toast } from "sonner"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { DetailRow, downloadCsv, FilterSelect } from "@/components/admin/admin-utils"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { auditLog as seedAudit, orgs as seedOrgs, type AuditEvent, type Org } from "@/lib/mock-data"
import { dateFmt, dateTimeFmt, initials, num, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const planTone: Record<Org["plan"], Tone> = { Enterprise: "navy", Growth: "gold", Starter: "neutral" }
const categoryTone: Record<AuditEvent["category"], Tone> = { billing: "gold", security: "danger", pricing: "navy", provider: "info", organization: "neutral", "api-key": "success" }
const categoryLabel = (c: string) => (c === "api-key" ? "API key" : c.charAt(0).toUpperCase() + c.slice(1))

export default function OrganizationsPage() {
  const [orgs, setOrgs] = React.useState<Org[]>(seedOrgs)
  const [audit, setAudit] = React.useState<AuditEvent[]>(seedAudit)
  const [openId, setOpenId] = React.useState<string | null>(null)

  const log = (action: string, target: string, category: AuditEvent["category"], severity: AuditEvent["severity"] = "info") =>
    setAudit((a) => [{ id: `ev_${5001 + a.length}`, time: new Date().toISOString(), actor: "You (admin)", actorRole: "Super admin", action, target, category, ip: "10.0.0.1", severity }, ...a])

  const updateOrg = (id: string, patch: Partial<Org>) => setOrgs((os) => os.map((o) => (o.id === id ? { ...o, ...patch } : o)))
  const selected = orgs.find((o) => o.id === openId) ?? null

  return (
    <div className="space-y-8">
      <AdminPageHeader title="Organizations & audit log" description="Manage customer organizations and review every administrative action." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Organizations" value={orgs.length} icon={Building2} hint={`${orgs.filter((o) => o.status === "active").length} active`} />
        <StatCard label="Total members" value={num(orgs.reduce((s, o) => s + o.members, 0))} icon={Users} hint="Across all orgs" />
        <StatCard label="Monthly spend" value={usd(orgs.reduce((s, o) => s + o.monthlySpend, 0), 0)} delta={8.4} deltaLabel="vs last month" />
        <StatCard label="Audit events" value={audit.length} icon={History} hint="Last 7 days" />
      </div>

      <Tabs defaultValue="orgs" className="gap-4">
        <TabsList>
          <TabsTrigger value="orgs">Organizations</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>
        <TabsContent value="orgs">
          <OrgTable orgs={orgs} onOpen={setOpenId} />
        </TabsContent>
        <TabsContent value="audit">
          <AuditTable events={audit} />
        </TabsContent>
      </Tabs>

      <OrgSheet
        org={selected}
        audit={audit}
        onClose={() => setOpenId(null)}
        onPlan={(plan) => {
          if (!selected) return
          updateOrg(selected.id, { plan })
          log("Changed plan", `${selected.name} → ${plan}`, "organization")
          toast.success(`${selected.name} moved to ${plan}`)
        }}
        onStatus={(status) => {
          if (!selected) return
          updateOrg(selected.id, { status })
          log(status === "suspended" ? "Suspended organization" : "Reactivated organization", selected.name, "organization", status === "suspended" ? "warning" : "info")
          if (status === "suspended") toast.warning(`${selected.name} suspended`, { description: "API keys are blocked until reactivated." })
          else toast.success(`${selected.name} reactivated`)
        }}
        onCredit={(amount, reason) => {
          if (!selected) return
          updateOrg(selected.id, { balance: +(selected.balance + amount).toFixed(2) })
          log("Issued credit", `${selected.name} · ${usd(amount)}`, "billing")
          toast.success(`${usd(amount)} credited to ${selected.name}`, { description: reason })
        }}
      />
    </div>
  )
}

function OrgTable({ orgs, onOpen }: { orgs: Org[]; onOpen: (id: string) => void }) {
  const [q, setQ] = React.useState("")
  const [plan, setPlan] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const filtered = orgs.filter((o) => (plan === "all" || o.plan === plan) && (status === "all" || o.status === status) && `${o.name} ${o.owner} ${o.country}`.toLowerCase().includes(q.toLowerCase()))
  const { sorted, headerProps } = useSort(filtered, "monthlySpend")
  const page = usePagination(sorted, 8)
  const reset = () => page.setPage(1)

  return (
    <SectionCard
      title="All organizations"
      action={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <SearchInput value={q} onChange={(v) => { setQ(v); reset() }} placeholder="Search name, owner, country…" className="sm:w-60" />
          <FilterSelect value={plan} onChange={(v) => { setPlan(v); reset() }} label="Plan" options={[{ value: "all", label: "All plans" }, { value: "Enterprise", label: "Enterprise" }, { value: "Growth", label: "Growth" }, { value: "Starter", label: "Starter" }]} className="sm:w-36" />
          <FilterSelect value={status} onChange={(v) => { setStatus(v); reset() }} label="Status" options={[{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "trial", label: "Trial" }, { value: "suspended", label: "Suspended" }]} className="sm:w-36" />
        </div>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState icon={Building2} title="No organizations found" description="Try adjusting your search or filters." />
      ) : (
        <>
          <DataTable minWidth={860}>
            <thead>
              <tr>
                <Th><SortHeader label="Organization" {...headerProps("name")} /></Th>
                <Th>Plan</Th>
                <Th align="right"><SortHeader label="Members" align="right" {...headerProps("members")} /></Th>
                <Th align="right"><SortHeader label="Balance" align="right" {...headerProps("balance")} /></Th>
                <Th align="right"><SortHeader label="Monthly spend" align="right" {...headerProps("monthlySpend")} /></Th>
                <Th>Status</Th>
                <Th><SortHeader label="Created" {...headerProps("created")} /></Th>
              </tr>
            </thead>
            <tbody>
              {page.slice.map((o) => (
                <Tr key={o.id} onClick={() => onOpen(o.id)} label={`Open ${o.name}`}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-[11px] font-semibold">{initials(o.name)}</span>
                      <div className="min-w-0">
                        <div className="font-medium">{o.name}</div>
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
                </Tr>
              ))}
            </tbody>
          </DataTable>
          <Pagination {...page} />
        </>
      )}
    </SectionCard>
  )
}

function AuditTable({ events }: { events: AuditEvent[] }) {
  const [q, setQ] = React.useState("")
  const [category, setCategory] = React.useState("all")
  const [severity, setSeverity] = React.useState("all")
  const filtered = events.filter((e) => (category === "all" || e.category === category) && (severity === "all" || e.severity === severity) && `${e.actor} ${e.action} ${e.target} ${e.ip}`.toLowerCase().includes(q.toLowerCase()))
  const page = usePagination(filtered, 12)
  const reset = () => page.setPage(1)

  return (
    <SectionCard
      title="Audit log"
      description="Immutable record of administrative and security events"
      action={
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <SearchInput value={q} onChange={(v) => { setQ(v); reset() }} placeholder="Search actor, action, IP…" className="sm:w-56" />
          <FilterSelect value={category} onChange={(v) => { setCategory(v); reset() }} label="Category" options={[{ value: "all", label: "All categories" }, ...(["billing", "security", "pricing", "provider", "organization", "api-key"] as const).map((c) => ({ value: c, label: categoryLabel(c) }))]} className="sm:w-40" />
          <FilterSelect value={severity} onChange={(v) => { setSeverity(v); reset() }} label="Severity" options={[{ value: "all", label: "All severities" }, { value: "info", label: "Info" }, { value: "warning", label: "Warning" }, { value: "critical", label: "Critical" }]} className="sm:w-36" />
          <Button
            variant="outline"
            onClick={() => {
              downloadCsv("peafox-audit-log.csv", filtered.map((e) => ({ id: e.id, time: e.time, actor: e.actor, role: e.actorRole, action: e.action, target: e.target, category: e.category, severity: e.severity, ip: e.ip })))
              toast.success("Audit log exported", { description: `${filtered.length} events` })
            }}
          >
            <Download /> Export
          </Button>
        </div>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState icon={History} title="No events found" description="No audit events match these filters." />
      ) : (
        <>
          <DataTable minWidth={900}>
            <thead>
              <tr>
                <Th>Time (UTC)</Th>
                <Th>Actor</Th>
                <Th>Action</Th>
                <Th>Target</Th>
                <Th>Category</Th>
                <Th>Severity</Th>
                <Th>IP address</Th>
              </tr>
            </thead>
            <tbody>
              {page.slice.map((e) => (
                <Tr key={e.id}>
                  <Td className="whitespace-nowrap text-muted-foreground tabular">{dateTimeFmt(e.time)}</Td>
                  <Td><div className="font-medium">{e.actor}</div><div className="text-xs text-muted-foreground">{e.actorRole}</div></Td>
                  <Td>{e.action}</Td>
                  <Td className="text-muted-foreground">{e.target}</Td>
                  <Td><StatusBadge tone={categoryTone[e.category]} dot={false}>{categoryLabel(e.category)}</StatusBadge></Td>
                  <Td><StatusBadge status={e.severity} /></Td>
                  <Td className="font-mono text-xs text-muted-foreground">{e.ip}</Td>
                </Tr>
              ))}
            </tbody>
          </DataTable>
          <Pagination {...page} />
        </>
      )}
    </SectionCard>
  )
}

function OrgSheet({ org, audit, onClose, onPlan, onStatus, onCredit }: { org: Org | null; audit: AuditEvent[]; onClose: () => void; onPlan: (p: Org["plan"]) => void; onStatus: (s: Org["status"]) => void; onCredit: (amount: number, reason: string) => void }) {
  const [confirm, setConfirm] = React.useState(false)
  const [creditOpen, setCreditOpen] = React.useState(false)
  const [amount, setAmount] = React.useState("")
  const [reason, setReason] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)

  const activity = org ? (() => {
    const own = audit.filter((e) => e.target.includes(org.name))
    return (own.length ? own : audit).slice(0, 5)
  })() : []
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
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold-soft text-sm font-semibold text-warning">{initials(org.name)}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <SheetTitle>{org.name}</SheetTitle>
                    <StatusBadge status={org.status} />
                  </div>
                  <SheetDescription>{org.slug}.peafox.ai · {org.id}</SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <div className="space-y-8 p-6">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Balance", value: usd(org.balance), danger: org.balance < 0 },
                  { label: "Monthly spend", value: usd(org.monthlySpend, 0) },
                  { label: "Members", value: String(org.members) },
                ].map((s) => (
                  <div key={s.label} className="min-w-0 rounded-2xl bg-surface p-3">
                    <div className="text-xs text-muted-foreground">{s.label}</div>
                    <div className={cn("mt-1 truncate font-semibold tracking-tight tabular", s.danger && "text-danger")}>{s.value}</div>
                  </div>
                ))}
              </div>

              <dl className="divide-y">
                <DetailRow label="Owner">{org.owner}</DetailRow>
                <DetailRow label="Country">{org.country}</DetailRow>
                <DetailRow label="Created">{dateFmt(org.created)}</DetailRow>
              </dl>

              <div className="space-y-2">
                <Label htmlFor="org-plan" className="text-[13px]">Plan</Label>
                <Select value={org.plan} onValueChange={(v) => onPlan(v as Org["plan"])}>
                  <SelectTrigger id="org-plan" className="h-10 w-full rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["Starter", "Growth", "Enterprise"] as const).map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Administrative actions</h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Button variant="outline" onClick={() => { setAmount(""); setReason(""); setSubmitted(false); setCreditOpen(true) }}><Gift /> Issue credit</Button>
                  <Button variant="outline" onClick={() => toast(`Impersonating ${org.owner}`, { description: "Demo only — read-only session would open in a new tab." })}><LogIn /> Impersonate</Button>
                  <Button variant={suspended ? "default" : "destructive"} onClick={() => setConfirm(true)}>
                    {suspended ? <><RotateCcw /> Reactivate</> : <><Ban /> Suspend</>}
                  </Button>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Recent activity</h3>
                <ol className="space-y-3">
                  {activity.map((e) => (
                    <li key={e.id} className="flex gap-3">
                      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.severity === "critical" ? "bg-danger" : e.severity === "warning" ? "bg-warning" : "bg-navy")} />
                      <div className="min-w-0 text-sm">
                        <div><span className="font-medium">{e.actor}</span> <span className="text-muted-foreground">{e.action.toLowerCase()}</span> {e.target}</div>
                        <div className="text-xs text-muted-foreground">{dateTimeFmt(e.time)} UTC</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <AlertDialog open={confirm} onOpenChange={setConfirm}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{suspended ? `Reactivate ${org.name}?` : `Suspend ${org.name}?`}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {suspended ? "API keys will start accepting requests again immediately." : "All API keys for this organization will be blocked and members will lose access until it is reactivated."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction className={cn(!suspended && "bg-danger text-white hover:bg-danger/90")} onClick={() => onStatus(suspended ? "active" : "suspended")}>
                    {suspended ? "Reactivate" : "Suspend organization"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Dialog open={creditOpen} onOpenChange={setCreditOpen}>
              <DialogContent className="sm:max-w-md">
                <form
                  className="space-y-6"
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
                    <DialogDescription>Added to the wallet balance immediately.</DialogDescription>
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
