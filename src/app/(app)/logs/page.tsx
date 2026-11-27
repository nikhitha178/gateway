"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CircleCheck, Coins, Download, ListTree, RefreshCw, RotateCcw, SearchX, Timer } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { SearchInput } from "@/components/shared/search-input"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { TableSkeleton } from "@/components/shared/skeletons"
import { CompactMetric } from "@/components/observability/metrics"
import { LogDetail } from "@/components/observability/log-detail"
import { downloadCsv } from "@/lib/analytics"
import { requestLogs, type RequestLog } from "@/lib/gateway-data"
import { modelById, providerById } from "@/lib/mock-data"
import { dateTimeFmt, num, pct, usd } from "@/lib/format"

type StatusClass = "all" | "success" | "4xx" | "429" | "5xx" | "timeout"
const statusClasses: { value: StatusClass; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "success", label: "Success (2xx)" },
  { value: "4xx", label: "Client error (400/401)" },
  { value: "429", label: "Rate limited (429)" },
  { value: "5xx", label: "Server error (5xx)" },
  { value: "timeout", label: "Timeout (408)" },
]
const matchesStatus = (s: number, c: StatusClass) =>
  c === "all" || (c === "success" && s === 200) || (c === "4xx" && (s === 400 || s === 401)) || (c === "429" && s === 429) || (c === "5xx" && s >= 500) || (c === "timeout" && s === 408)

type Row = RequestLog & { tokens: number; modelName: string }
const rows: Row[] = requestLogs.map((l) => ({ ...l, tokens: l.tokensIn + l.tokensOut, modelName: modelById(l.model)?.name ?? l.model }))
const uniq = <T,>(xs: T[]) => [...new Set(xs)]
const modelOpts = uniq(rows.map((r) => r.model)).map((id) => ({ value: id, label: modelById(id)?.name ?? id })).sort((a, b) => a.label.localeCompare(b.label))
const providerOpts = uniq(rows.map((r) => r.providerId)).map((id) => ({ value: id, label: providerById(id).name }))
const keyOpts = uniq(rows.map((r) => r.keyId)).map((id) => ({ value: id, label: rows.find((r) => r.keyId === id)!.keyName }))

function Pick({ label, value, onChange, options, all, width = "w-40" }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; all: string; width?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger size="sm" className={`${width} bg-background`} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{all}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function LogsView() {
  const params = useSearchParams()
  const router = useRouter()
  const [q, setQ] = React.useState("")
  const [status, setStatus] = React.useState<StatusClass>("all")
  const [model, setModel] = React.useState("all")
  const [provider, setProvider] = React.useState("all")
  const [key, setKey] = React.useState("all")
  const [refreshing, setRefreshing] = React.useState(false)
  const [selectedId, setSelectedId] = React.useState<string | null>(params.get("request"))

  const filtered = React.useMemo(() => {
    const s = q.trim().toLowerCase()
    return rows.filter(
      (r) =>
        matchesStatus(r.status, status) &&
        (model === "all" || r.model === model) &&
        (provider === "all" || r.providerId === provider) &&
        (key === "all" || r.keyId === key) &&
        (!s || [r.id, r.modelName, r.model, r.keyName].some((x) => x.toLowerCase().includes(s))),
    )
  }, [q, status, model, provider, key])

  const { sorted, headerProps } = useSort(filtered, "time")
  const pg = usePagination(sorted, 20)
  const selected = rows.find((r) => r.id === selectedId) ?? null
  const active = (q ? 1 : 0) + [status, model, provider, key].filter((v) => v !== "all").length

  const ok = filtered.filter((r) => r.status === 200).length
  const avgLatency = filtered.length ? Math.round(filtered.reduce((s, r) => s + r.latency, 0) / filtered.length) : 0
  const cost = filtered.reduce((s, r) => s + r.cost, 0)

  const resetFilters = () => {
    setQ("")
    setStatus("all")
    setModel("all")
    setProvider("all")
    setKey("all")
    pg.setPage(1)
  }
  const refresh = () => {
    setRefreshing(true)
    setTimeout(() => {
      setRefreshing(false)
      toast("Logs refreshed", { description: "Demo sample — no new requests arrive in this frontend." })
    }, 700)
  }
  const exportCsv = () => {
    if (!sorted.length) return toast.error("Nothing to export")
    downloadCsv(
      "peafox-request-logs-sample.csv",
      sorted.map((r) => ({ timestamp: r.time, request_id: r.id, model: r.modelName, provider: providerById(r.providerId).name, api_key: r.keyName, status: r.status, latency_ms: r.latency, input_tokens: r.tokensIn, output_tokens: r.tokensOut, total_tokens: r.tokens, cost_usd: r.cost, fallback_from: r.fallbackFrom ? modelById(r.fallbackFrom)?.name ?? r.fallbackFrom : "", retries: r.retries })),
    )
    toast.success("CSV exported", { description: `${sorted.length} requests` })
  }
  const openRow = (id: string) => setSelectedId(id)
  const closeRow = (open: boolean) => {
    if (open) return
    setSelectedId(null)
    if (params.get("request")) router.replace("/logs", { scroll: false })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Request Logs"
        description="Per-request metadata: model, status, latency, tokens and cost. Prompt and response content is not logged."
        actions={
          <>
            <Button variant="outline" onClick={refresh} disabled={refreshing}>
              <RefreshCw className={refreshing ? "animate-spin" : undefined} /> Refresh
            </Button>
            <Button variant="outline" onClick={exportCsv}>
              <Download /> Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CompactMetric label="Requests shown" value={num(filtered.length)} icon={ListTree} hint={`of ${rows.length} in the sample`} />
        <CompactMetric label="Success rate" value={pct(filtered.length ? (ok / filtered.length) * 100 : 0, 1)} icon={CircleCheck} tone="success" hint="Failures are over-represented in the sample" />
        <CompactMetric label="Avg latency" value={`${num(avgLatency)} ms`} icon={Timer} hint="Across shown requests" />
        <CompactMetric label="Cost" value={usd(cost, 4)} icon={Coins} tone="gold" hint="Across shown requests" />
      </div>

      <SectionCard
        icon={ListTree}
        title="Recent request sample · last 24h"
        description="A representative sample of demo traffic. Aggregate totals live in Usage."
      >
        <div className="mb-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <SearchInput value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Search request ID, model or key…" label="Search logs" className="lg:w-80" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pick label="Status" value={status} onChange={(v) => { setStatus(v as StatusClass); pg.setPage(1) }} options={statusClasses.slice(1)} all="All statuses" width="w-48" />
            <Pick label="Model" value={model} onChange={(v) => { setModel(v); pg.setPage(1) }} options={modelOpts} all="All models" width="w-44" />
            <Pick label="Provider" value={provider} onChange={(v) => { setProvider(v); pg.setPage(1) }} options={providerOpts} all="All providers" />
            <Pick label="API key" value={key} onChange={(v) => { setKey(v); pg.setPage(1) }} options={keyOpts} all="All API keys" width="w-44" />
            {active > 0 && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw /> Clear ({active})
              </Button>
            )}
          </div>
        </div>

        {refreshing ? (
          <TableSkeleton rows={8} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="No requests match" description="Try a different search or clear some filters." action={<Button variant="outline" onClick={resetFilters}>Clear filters</Button>} />
        ) : (
          <>
            <DataTable minWidth={1000}>
              <thead>
                <tr>
                  <Th><SortHeader label="Timestamp" {...headerProps("time")} /></Th>
                  <Th>Request ID</Th>
                  <Th><SortHeader label="Model" {...headerProps("modelName")} /></Th>
                  <Th>Provider</Th>
                  <Th><SortHeader label="API key" {...headerProps("keyName")} /></Th>
                  <Th><SortHeader label="Status" {...headerProps("status")} /></Th>
                  <Th align="right"><SortHeader label="Latency" align="right" {...headerProps("latency")} /></Th>
                  <Th align="right"><SortHeader label="Tokens" align="right" {...headerProps("tokens")} /></Th>
                  <Th align="right"><SortHeader label="Cost" align="right" {...headerProps("cost")} /></Th>
                </tr>
              </thead>
              <tbody>
                {pg.slice.map((r) => (
                  <Tr key={r.id} onClick={() => openRow(r.id)} label={`Open request ${r.id}`}>
                    <Td className="whitespace-nowrap text-muted-foreground tabular">{dateTimeFmt(r.time)}</Td>
                    <Td className="font-mono text-xs">{r.id}</Td>
                    <Td className="font-medium whitespace-nowrap">{r.modelName}</Td>
                    <Td>
                      <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <ProviderAvatar providerId={r.providerId} size="sm" /> {providerById(r.providerId).name}
                      </span>
                    </Td>
                    <Td className="font-mono text-xs whitespace-nowrap">{r.keyName}</Td>
                    <Td>
                      <StatusBadge status={String(r.status)}>{r.status}</StatusBadge>
                    </Td>
                    <Td align="right">{num(r.latency)} ms</Td>
                    <Td align="right">
                      <div className="font-medium">{num(r.tokens)}</div>
                      <div className="text-[11px] text-muted-foreground">{num(r.tokensIn)} in · {num(r.tokensOut)} out</div>
                    </Td>
                    <Td align="right">{usd(r.cost, 5)}</Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...pg} />
          </>
        )}
      </SectionCard>

      <LogDetail log={selected} onOpenChange={closeRow} />
    </div>
  )
}

export default function LogsPage() {
  return (
    <React.Suspense fallback={<TableSkeleton rows={10} />}>
      <LogsView />
    </React.Suspense>
  )
}
