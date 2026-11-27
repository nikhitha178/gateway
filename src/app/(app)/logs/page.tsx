"use client"

import * as React from "react"
import { RefreshCw, SearchX } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { SearchInput } from "@/components/shared/search-input"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { CopyButton } from "@/components/shared/copy-button"
import { EmptyState } from "@/components/shared/empty-state"
import { TableSkeleton } from "@/components/shared/skeletons"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { Pagination, usePagination } from "@/components/shared/pagination"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { modelById, providerById, requestLogs, type RequestLog } from "@/lib/mock-data"
import { dateTimeFmt, num } from "@/lib/format"

type StatusFilter = "all" | "success" | "client" | "server" | "rate"
const statusMatch: Record<StatusFilter, (s: number) => boolean> = {
  all: () => true,
  success: (s) => s === 200,
  client: (s) => s >= 400 && s < 500 && s !== 429,
  server: (s) => s >= 500,
  rate: (s) => s === 429,
}
const statusText: Record<number, string> = { 200: "OK", 400: "Bad request", 401: "Unauthorized", 429: "Rate limited", 500: "Server error", 503: "Unavailable" }

const rows = requestLogs.map((r) => ({ ...r, tokens: r.tokensIn + r.tokensOut }))
type Row = (typeof rows)[number]
const logModels = Array.from(new Set(requestLogs.map((r) => r.model)))
const logKeys = Array.from(new Set(requestLogs.map((r) => r.keyName)))

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  )
}

function payloads(r: RequestLog) {
  const request = {
    model: r.model,
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: "Summarise the latest support ticket." },
    ],
    max_tokens: 1024,
  }
  const response =
    r.status === 200
      ? { id: r.id, object: "chat.completion", model: r.model, choices: [{ index: 0, message: { role: "assistant", content: "The customer reports intermittent timeouts…" }, finish_reason: "stop" }], usage: { prompt_tokens: r.tokensIn, completion_tokens: r.tokensOut, total_tokens: r.tokensIn + r.tokensOut } }
      : { error: { type: statusText[r.status]?.toLowerCase().replace(/\s/g, "_"), code: r.status, message: r.status === 429 ? "Rate limit exceeded for key. Retry after 2s." : `Upstream returned ${r.status}.` } }
  return { request: JSON.stringify(request, null, 2), response: JSON.stringify(response, null, 2) }
}

export default function LogsPage() {
  const [query, setQuery] = React.useState("")
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [model, setModel] = React.useState("all")
  const [key, setKey] = React.useState("all")
  const [loading, setLoading] = React.useState(false)
  const [selected, setSelected] = React.useState<Row | null>(null)

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(
      (r) =>
        statusMatch[status](r.status) &&
        (model === "all" || r.model === model) &&
        (key === "all" || r.keyName === key) &&
        (!q || r.id.includes(q) || r.model.includes(q) || (modelById(r.model)?.name.toLowerCase().includes(q) ?? false) || r.keyName.includes(q)),
    )
  }, [query, status, model, key])

  const { sorted, headerProps } = useSort<Row>(filtered, "time")
  const pager = usePagination(sorted, 15)
  const { setPage } = pager
  React.useEffect(() => setPage(1), [query, status, model, key, setPage])

  const refresh = () => {
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      toast.success("Logs refreshed")
    }, 700)
  }
  const reset = () => {
    setQuery("")
    setStatus("all")
    setModel("all")
    setKey("all")
  }

  const detail = selected ? payloads(selected) : null

  return (
    <div className="space-y-8">
      <PageHeader
        title="Request logs"
        description="Inspect individual API requests, latencies, token counts and errors."
        actions={<Button variant="outline" onClick={refresh} disabled={loading}><RefreshCw className={loading ? "animate-spin" : undefined} /> Refresh</Button>}
      />

      <SectionCard bodyClassName="pt-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search request ID, model or key…" label="Search logs" className="lg:w-80" />
          <div className="flex flex-wrap gap-2 lg:ml-auto">
            <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
              <SelectTrigger size="sm" className="w-40" aria-label="Status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="success">Success (2xx)</SelectItem>
                <SelectItem value="client">Client error (4xx)</SelectItem>
                <SelectItem value="server">Server error (5xx)</SelectItem>
                <SelectItem value="rate">Rate limited (429)</SelectItem>
              </SelectContent>
            </Select>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger size="sm" className="w-44" aria-label="Model"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All models</SelectItem>
                {logModels.map((m) => (
                  <SelectItem key={m} value={m}>{modelById(m)?.name ?? m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={key} onValueChange={setKey}>
              <SelectTrigger size="sm" className="w-44" aria-label="API key"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All API keys</SelectItem>
                {logKeys.map((k) => (
                  <SelectItem key={k} value={k}>{k}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={8} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="No requests found" description="No requests match these filters. Try widening your search." action={<Button variant="outline" onClick={reset}>Reset filters</Button>} />
        ) : (
          <>
            <DataTable minWidth={900}>
              <thead>
                <tr>
                  <Th><SortHeader label="Time" {...headerProps("time")} /></Th>
                  <Th>Request ID</Th>
                  <Th>Model</Th>
                  <Th>Status</Th>
                  <Th align="right"><SortHeader label="Latency" align="right" {...headerProps("latency")} /></Th>
                  <Th align="right"><SortHeader label="Tokens" align="right" {...headerProps("tokens")} /></Th>
                  <Th align="right"><SortHeader label="Cost" align="right" {...headerProps("cost")} /></Th>
                  <Th>Key</Th>
                </tr>
              </thead>
              <tbody>
                {pager.slice.map((r) => (
                  <Tr key={r.id} onClick={() => setSelected(r)} label={`View request ${r.id}`}>
                    <Td className="whitespace-nowrap text-muted-foreground tabular">{dateTimeFmt(r.time)}</Td>
                    <Td className="font-mono text-xs">{r.id}</Td>
                    <Td>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <ProviderAvatar providerId={r.providerId} size="sm" />
                        {modelById(r.model)?.name}
                      </div>
                    </Td>
                    <Td><StatusBadge status={String(r.status)}>{r.status} {statusText[r.status]}</StatusBadge></Td>
                    <Td align="right">{num(r.latency)} ms</Td>
                    <Td align="right">{num(r.tokens)}</Td>
                    <Td align="right">${r.cost.toFixed(4)}</Td>
                    <Td className="text-muted-foreground">{r.keyName}</Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination {...pager} />
          </>
        )}
      </SectionCard>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-lg">
          {selected && detail && (
            <>
              <SheetHeader className="border-b p-6">
                <div className="flex items-center gap-2">
                  <StatusBadge status={String(selected.status)}>{selected.status} {statusText[selected.status]}</StatusBadge>
                  <span className="text-xs text-muted-foreground">{dateTimeFmt(selected.time)} UTC</span>
                </div>
                <SheetTitle className="font-mono text-base">{selected.id}</SheetTitle>
                <SheetDescription>{selected.endpoint}</SheetDescription>
              </SheetHeader>
              <div className="space-y-6 p-6">
                <dl className="divide-y">
                  <Detail label="Request ID">
                    <span className="inline-flex items-center gap-1 font-mono text-xs">{selected.id}<CopyButton value={selected.id} size="icon-xs" label="Request ID copied" /></span>
                  </Detail>
                  <Detail label="Model">
                    <span className="inline-flex items-center gap-1 font-mono text-xs">{selected.model}<CopyButton value={selected.model} size="icon-xs" label="Model ID copied" /></span>
                  </Detail>
                  <Detail label="Provider">
                    <span className="inline-flex items-center gap-2"><ProviderAvatar providerId={selected.providerId} size="sm" />{providerById(selected.providerId).name}</span>
                  </Detail>
                  <Detail label="Latency">{num(selected.latency)} ms</Detail>
                  <Detail label="Input tokens">{num(selected.tokensIn)}</Detail>
                  <Detail label="Output tokens">{num(selected.tokensOut)}</Detail>
                  <Detail label="Cost">${selected.cost.toFixed(5)}</Detail>
                  <Detail label="API key">{selected.keyName}</Detail>
                </dl>
                {(["request", "response"] as const).map((k) => (
                  <div key={k} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold capitalize">{k}</h3>
                      <CopyButton value={detail[k]} label={`${k === "request" ? "Request" : "Response"} copied`} />
                    </div>
                    <pre className="max-h-64 overflow-auto rounded-xl bg-surface p-4 font-mono text-xs leading-relaxed">{detail[k]}</pre>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">Payloads are illustrative mock data.</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
