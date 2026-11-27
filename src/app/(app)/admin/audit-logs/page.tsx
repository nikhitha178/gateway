"use client"

import * as React from "react"
import { CheckCircle2, Download, History, SearchX, ShieldAlert, Users, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { AdminPageHeader } from "@/components/admin/admin-banner"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { CopyButton } from "@/components/shared/copy-button"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { useAppState } from "@/providers/app-state"
import { auditLog as adminHistory, NOW } from "@/lib/mock-data"
import { downloadCsv } from "@/lib/analytics"
import { type AuditCategory, type GatewayAuditEvent } from "@/lib/gateway-data"
import { dateTimeFmt } from "@/lib/format"

const categoryMeta: Record<AuditCategory, { label: string; tone: Tone }> = {
  "api-key": { label: "API key", tone: "navy" },
  team: { label: "Team", tone: "navy" },
  member: { label: "Member", tone: "navy" },
  organization: { label: "Organization", tone: "navy" },
  budget: { label: "Budget", tone: "warning" },
  billing: { label: "Billing", tone: "gold" },
  pricing: { label: "Pricing", tone: "gold" },
  provider: { label: "Provider", tone: "info" },
  routing: { label: "Routing", tone: "gold" },
  deployment: { label: "Deployment", tone: "gold" },
  guardrail: { label: "Guardrail", tone: "success" },
  security: { label: "Security", tone: "danger" },
}

type Row = GatewayAuditEvent & { source: "gateway" | "admin"; ip?: string; role?: string }

/** Older admin-console history, mapped to the gateway audit shape (ids prefixed so they never collide). */
const historic: Row[] = adminHistory.map((e) => ({
  id: `adm_${e.id}`,
  time: e.time,
  actor: e.actor,
  action: e.action,
  resource: e.target,
  description: `${e.actorRole} · ${e.severity === "info" ? "routine change" : e.severity === "warning" ? "needs attention" : "critical action"}`,
  category: e.category as AuditCategory,
  status: /failed/i.test(e.action) ? "failed" : "success",
  source: "admin",
  ip: e.ip,
  role: e.actorRole,
}))

const DAY = 86_400_000

export default function AuditLogsPage() {
  const { auditLog } = useAppState()
  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState<"all" | AuditCategory>("all")
  const [status, setStatus] = React.useState<"all" | "success" | "failed">("all")
  const [actor, setActor] = React.useState("all")
  const [range, setRange] = React.useState<"1" | "7" | "30" | "all">("all")
  const [open, setOpen] = React.useState<Row | null>(null)

  const all: Row[] = React.useMemo(() => {
    const ids = new Set<string>()
    return [...auditLog.map<Row>((e) => ({ ...e, source: "gateway" })), ...historic].filter((e) => (ids.has(e.id) ? false : (ids.add(e.id), true)))
  }, [auditLog])

  const actors = React.useMemo(() => [...new Set(all.map((e) => e.actor))].sort(), [all])

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const ref = Math.max(NOW, ...all.map((e) => new Date(e.time).getTime()))
    return all.filter(
      (e) =>
        (category === "all" || e.category === category) &&
        (status === "all" || e.status === status) &&
        (actor === "all" || e.actor === actor) &&
        (range === "all" || ref - new Date(e.time).getTime() <= Number(range) * DAY) &&
        (!q || [e.action, e.resource, e.description, e.actor, e.id].join(" ").toLowerCase().includes(q)),
    )
  }, [all, query, category, status, actor, range])

  const sort = useSort(rows, "time")
  const pg = usePagination(sort.sorted, 15)
  const failed = all.filter((e) => e.status === "failed").length
  const security = all.filter((e) => e.category === "security").length
  // Only offer categories that actually occur in the log
  const presentCategories = (Object.keys(categoryMeta) as AuditCategory[]).filter((c) => all.some((e) => e.category === c))
  const sessionEvents = auditLog.length // gateway events in app state (seed + this session)

  const resetPage = () => pg.setPage(1)
  const reset = () => {
    setQuery("")
    setCategory("all")
    setStatus("all")
    setActor("all")
    setRange("all")
    resetPage()
  }

  const exportCsv = () => {
    downloadCsv(
      "peafox-audit-log.csv",
      sort.sorted.map((e) => ({ id: e.id, timestamp_utc: e.time, actor: e.actor, action: e.action, resource: e.resource, description: e.description, category: e.category, status: e.status })),
    )
    toast.success("Audit log exported", { description: `${sort.sorted.length} events.` })
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Audit Logs"
        description="Administrative activity — API keys, members, organizations, providers, pricing and billing. Actions you take in this demo are added here as you go."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
            <Download /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Events" value={all.length} hint="Workspace + admin history" icon={History} />
        <StatCard label="Workspace events" value={sessionEvents} hint="Including this session’s actions" icon={CheckCircle2} />
        <StatCard label="Failed actions" value={failed} hint="Declined or rejected" icon={XCircle} tone={failed ? "danger" : "success"} />
        <StatCard label="Security events" value={security} hint={`${actors.length} distinct actors`} icon={ShieldAlert} tone="warning" />
      </div>

      <SectionCard title="Event history" icon={Users} tone="navy" description={`${rows.length} of ${all.length} events · newest first`}>
        <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v)
              resetPage()
            }}
            placeholder="Search action, resource, actor…"
            label="Search audit log"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Select value={category} onValueChange={(v) => { setCategory(v as typeof category); resetPage() }}>
              <SelectTrigger className="w-full sm:w-40" aria-label="Filter by category"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {presentCategories.map((c) => (
                  <SelectItem key={c} value={c}>{categoryMeta[c].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => { setStatus(v as typeof status); resetPage() }}>
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={actor} onValueChange={(v) => { setActor(v); resetPage() }}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Filter by actor"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actors</SelectItem>
                {actors.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={range} onValueChange={(v) => { setRange(v as typeof range); resetPage() }}>
              <SelectTrigger className="w-full sm:w-36" aria-label="Date range"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Last 24 hours</SelectItem>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="all">All time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title="No events match" description="Adjust the filters or search term." action={<Button size="sm" variant="outline" onClick={reset}>Reset filters</Button>} />
        ) : (
          <>
            <DataTable minWidth={980}>
              <thead>
                <tr>
                  <Th><SortHeader label="Timestamp (UTC)" {...sort.headerProps("time")} /></Th>
                  <Th><SortHeader label="Actor" {...sort.headerProps("actor")} /></Th>
                  <Th>Action</Th>
                  <Th>Resource</Th>
                  <Th>Description</Th>
                  <Th>Category</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {pg.slice.map((e) => (
                  <Tr key={e.id} onClick={() => setOpen(e)} label={`${e.action} on ${e.resource}`}>
                    <Td className="whitespace-nowrap text-muted-foreground tabular">{dateTimeFmt(e.time)}</Td>
                    <Td className="whitespace-nowrap font-medium">{e.actor}</Td>
                    <Td className="whitespace-nowrap">{e.action}</Td>
                    <Td className="max-w-44 truncate font-mono text-[12px]">{e.resource}</Td>
                    <Td className="max-w-72 truncate text-muted-foreground">{e.description}</Td>
                    <Td><StatusBadge tone={categoryMeta[e.category]?.tone ?? "neutral"} dot={false}>{categoryMeta[e.category]?.label ?? e.category}</StatusBadge></Td>
                    <Td><StatusBadge tone={e.status === "success" ? "success" : "danger"}>{e.status === "success" ? "Success" : "Failed"}</StatusBadge></Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...pg} />
          </>
        )}
      </SectionCard>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {open && (
            <>
              <SheetHeader>
                <SheetTitle>{open.action}</SheetTitle>
                <SheetDescription>{open.resource}</SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-4 pb-6">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge tone={open.status === "success" ? "success" : "danger"}>{open.status === "success" ? "Success" : "Failed"}</StatusBadge>
                  <StatusBadge tone={categoryMeta[open.category]?.tone ?? "neutral"} dot={false}>{categoryMeta[open.category]?.label ?? open.category}</StatusBadge>
                  <StatusBadge tone="neutral" dot={false}>{open.source === "gateway" ? "Workspace" : "Admin console"}</StatusBadge>
                </div>
                <p className="rounded-xl bg-surface p-3 text-sm">{open.description}</p>
                <dl className="divide-y text-sm">
                  {(
                    [
                      ["Event ID", <span key="id" className="flex items-center gap-1 font-mono text-xs">{open.id}<CopyButton value={open.id} size="icon-xs" label="Event ID copied" /></span>],
                      ["Timestamp", `${dateTimeFmt(open.time)} UTC`],
                      ["Actor", open.role ? `${open.actor} (${open.role})` : open.actor],
                      ["Resource", open.resource],
                      ...(open.ip ? [["IP address", <span key="ip" className="font-mono text-xs">{open.ip}</span>]] : []),
                    ] as [string, React.ReactNode][]
                  ).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-muted-foreground">Audit entries are immutable. This demo keeps them in memory only.</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
