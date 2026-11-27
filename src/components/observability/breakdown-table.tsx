"use client"

import { Crown } from "lucide-react"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { SortHeader, useSort } from "@/components/shared/sortable"
import { EmptyState } from "@/components/shared/empty-state"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { ShareBar } from "@/components/observability/metrics"
import { modelById } from "@/lib/mock-data"
import type { Dimension, GroupRow } from "@/lib/analytics"
import { compact, num, pct, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

export type BreakdownColumn = "requests" | "tokens" | "cost" | "share" | "latency" | "errorRate" | "costPerRequest" | "inputCost" | "outputCost"

const colLabels: Record<BreakdownColumn, string> = {
  requests: "Requests",
  tokens: "Tokens",
  cost: "Spend",
  share: "Share of spend",
  latency: "Avg latency",
  errorRate: "Error rate",
  costPerRequest: "Cost / request",
  inputCost: "Input cost",
  outputCost: "Output cost",
}

const dimLabels: Record<Dimension, string> = { model: "Model", provider: "Provider", team: "Team", key: "API key", org: "Organization" }

function cell(c: BreakdownColumn, r: GroupRow) {
  switch (c) {
    case "requests": return num(r.requests)
    case "tokens": return compact(r.tokens)
    case "cost": return usd(r.cost)
    case "latency": return `${num(r.latency)} ms`
    case "errorRate": return pct(r.errorRate, 2)
    case "costPerRequest": return usd(r.costPerRequest, 5)
    case "inputCost": return usd(r.inputCost)
    case "outputCost": return usd(r.outputCost)
    case "share": return null
  }
}

/** Sortable totals-by-dimension table. The top spender is marked with a gold crown. */
export function BreakdownTable({ rows, dim, columns, highlightTop = true }: { rows: GroupRow[]; dim: Dimension; columns: BreakdownColumn[]; highlightTop?: boolean }) {
  const { sorted, headerProps } = useSort(rows, "cost")
  if (!rows.length) return <EmptyState title="No usage for these filters" description="Try a wider date range or remove a filter." />
  const topId = rows[0]?.id
  return (
    <DataTable minWidth={columns.length * 110 + 220}>
      <thead>
        <tr>
          <Th>
            <SortHeader label={dimLabels[dim]} {...headerProps("name")} />
          </Th>
          {columns.map((c) => (
            <Th key={c} align="right">
              {c === "share" ? colLabels[c] : <SortHeader label={colLabels[c]} align="right" {...headerProps(c === "costPerRequest" ? "costPerRequest" : c)} />}
            </Th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((r) => {
          const top = highlightTop && r.id === topId
          return (
            <Tr key={r.id} className={cn(top && "bg-icon-gold-bg/40")}>
              <Td className="font-medium">
                <span className="flex min-w-0 items-center gap-2">
                  {dim === "provider" && <ProviderAvatar providerId={r.id} size="sm" />}
                  {dim === "model" && modelById(r.id) && <ProviderAvatar providerId={modelById(r.id)!.providerId} size="sm" />}
                  <span className="truncate">{r.name}</span>
                  {top && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-icon-gold-bg px-1.5 py-0.5 text-[10px] font-semibold text-icon-gold ring-1 ring-gold/25">
                      <Crown className="size-3" strokeWidth={1.75} aria-hidden /> Top spend
                    </span>
                  )}
                </span>
              </Td>
              {columns.map((c) => (
                <Td key={c} align="right" className={cn(c === "cost" && "font-semibold", c === "errorRate" && r.errorRate > 1 && "text-danger")}>
                  {c === "share" ? (
                    <span className="flex justify-end">
                      <ShareBar value={r.share} color={top ? "var(--gold)" : "var(--chart-1)"} />
                    </span>
                  ) : (
                    cell(c, r)
                  )}
                </Td>
              ))}
            </Tr>
          )
        })}
      </tbody>
    </DataTable>
  )
}

/** Rows ready for CSV export. */
export function breakdownCsv(rows: GroupRow[], dim: Dimension, columns: BreakdownColumn[], filterLabel: string) {
  return rows.map((r) => {
    const out: Record<string, string | number> = { [dimLabels[dim]]: r.name }
    for (const c of columns) {
      if (c === "share") out["Share of spend (%)"] = +r.share.toFixed(2)
      else if (c === "latency") out["Avg latency (ms)"] = r.latency
      else if (c === "errorRate") out["Error rate (%)"] = +r.errorRate.toFixed(3)
      else if (c === "costPerRequest") out["Cost per request (USD)"] = +r.costPerRequest.toFixed(6)
      else out[`${colLabels[c]}${["cost", "inputCost", "outputCost"].includes(c) ? " (USD)" : ""}`] = r[c]
    }
    out["Filters"] = filterLabel
    return out
  })
}
