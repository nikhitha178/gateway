/**
 * Aggregation helpers over `usageFacts`. Every page computes its numbers with these,
 * so the same filter + range always yields the same totals everywhere.
 */
import { DAYS, MTD_DAYS, keyById, teamById, usageFacts, type UsageFact } from "@/lib/gateway-data"
import { dayLabel, modelById, orgs, providerById } from "@/lib/mock-data"

// ---------- date ranges ----------
export type RangeKey = "today" | "7d" | "30d" | "mtd"
export const RANGES: Record<RangeKey, { label: string; short: string; days: number }> = {
  today: { label: "Today (so far)", short: "Today", days: 1 },
  "7d": { label: "Last 7 days", short: "7 days", days: 7 },
  "30d": { label: "Last 30 days", short: "30 days", days: 30 },
  mtd: { label: "Month to date", short: "MTD", days: MTD_DAYS },
}
export const RANGE_OPTIONS = (Object.keys(RANGES) as RangeKey[]).map((k) => ({ value: k, label: RANGES[k].label }))

/** Inclusive range of `ago` values covered by a range key. */
export const rangeAgo = (r: RangeKey) => ({ from: RANGES[r].days - 1, to: 0 })
/** Same-length period immediately before `r`, when the dataset covers it. */
export const previousRangeAgo = (r: RangeKey) => {
  const d = RANGES[r].days
  return d * 2 <= DAYS ? { from: d * 2 - 1, to: d } : null
}
export const rangeCaption = (r: RangeKey) => {
  const { from } = rangeAgo(r)
  return from === 0 ? `${dayLabel(0)} (so far)` : `${dayLabel(from)} – ${dayLabel(0)}`
}

// ---------- filtering ----------
export interface FactFilter {
  range?: RangeKey
  /** explicit ago window, overrides range */
  window?: { from: number; to: number } | null
  modelId?: string | null
  providerId?: string | null
  teamId?: string | null
  keyId?: string | null
  orgId?: string | null
}

export function filterFacts(f: FactFilter = {}, facts: UsageFact[] = usageFacts) {
  const w = f.window ?? rangeAgo(f.range ?? "30d")
  return facts.filter(
    (x) =>
      x.ago <= w.from &&
      x.ago >= w.to &&
      (!f.modelId || x.modelId === f.modelId) &&
      (!f.providerId || x.providerId === f.providerId) &&
      (!f.teamId || x.teamId === f.teamId) &&
      (!f.keyId || x.keyId === f.keyId) &&
      (!f.orgId || x.orgId === f.orgId),
  )
}

// ---------- totals ----------
export interface Totals {
  requests: number
  errors: number
  successes: number
  timeouts: number
  fallbacks: number
  tokensIn: number
  tokensOut: number
  tokens: number
  cost: number
  inputCost: number
  outputCost: number
  providerCost: number
  margin: number
  /** request-weighted, ms */
  latency: number
  ttft: number
  successRate: number
  errorRate: number
  costPerRequest: number
}

export function totals(facts: UsageFact[]): Totals {
  let requests = 0, errors = 0, timeouts = 0, fallbacks = 0, tokensIn = 0, tokensOut = 0, cost = 0, inputCost = 0, outputCost = 0, providerCost = 0, latW = 0, ttftW = 0
  for (const f of facts) {
    requests += f.requests
    errors += f.errors
    timeouts += f.timeouts
    fallbacks += f.fallbacks
    tokensIn += f.tokensIn
    tokensOut += f.tokensOut
    cost += f.cost
    inputCost += f.inputCost
    outputCost += f.outputCost
    providerCost += f.providerCost
    latW += f.latency * f.requests
    ttftW += f.ttft * f.requests
  }
  const r2 = (n: number) => Math.round(n * 100) / 100
  return {
    requests,
    errors,
    successes: requests - errors,
    timeouts,
    fallbacks,
    tokensIn,
    tokensOut,
    tokens: tokensIn + tokensOut,
    cost: r2(cost),
    inputCost: r2(inputCost),
    outputCost: r2(outputCost),
    providerCost: r2(providerCost),
    margin: r2(cost - providerCost),
    latency: requests ? Math.round(latW / requests) : 0,
    ttft: requests ? Math.round(ttftW / requests) : 0,
    successRate: requests ? ((requests - errors) / requests) * 100 : 0,
    errorRate: requests ? (errors / requests) * 100 : 0,
    costPerRequest: requests ? cost / requests : 0,
  }
}

/** % change vs the previous period, or undefined if the dataset doesn't cover it. */
export function periodDelta(range: RangeKey, pick: (t: Totals) => number, filter: Omit<FactFilter, "range" | "window"> = {}) {
  const prev = previousRangeAgo(range)
  if (!prev) return undefined
  const a = pick(totals(filterFacts({ ...filter, range })))
  const b = pick(totals(filterFacts({ ...filter, window: prev })))
  return b ? ((a - b) / b) * 100 : undefined
}

// ---------- series & grouping ----------
export type DailyPoint = Totals & { ago: number; date: string }

/** One point per day across the window (oldest → newest), zero-filled. */
export function dailySeries(facts: UsageFact[], window: { from: number; to: number }): DailyPoint[] {
  const out: DailyPoint[] = []
  for (let ago = window.from; ago >= window.to; ago--) {
    out.push({ ago, date: dayLabel(ago), ...totals(facts.filter((f) => f.ago === ago)) })
  }
  return out
}

export type Dimension = "model" | "provider" | "team" | "key" | "org"
const dimKey: Record<Dimension, (f: UsageFact) => string> = {
  model: (f) => f.modelId,
  provider: (f) => f.providerId,
  team: (f) => f.teamId,
  key: (f) => f.keyId,
  org: (f) => f.orgId,
}
export function dimensionLabel(dim: Dimension, id: string) {
  switch (dim) {
    case "model": return modelById(id)?.name ?? id
    case "provider": return providerById(id)?.name ?? id
    case "team": return teamById(id)?.name ?? id
    case "key": return keyById(id)?.name ?? id
    case "org": return orgs.find((o) => o.id === id)?.name ?? id
  }
}
export type GroupRow = Totals & { id: string; name: string; share: number }

/** Totals grouped by a dimension, sorted by cost desc, with share of total cost (%). */
export function groupBy(facts: UsageFact[], dim: Dimension): GroupRow[] {
  const buckets = new Map<string, UsageFact[]>()
  for (const f of facts) {
    const k = dimKey[dim](f)
    const b = buckets.get(k)
    if (b) b.push(f)
    else buckets.set(k, [f])
  }
  const all = totals(facts).cost || 1
  return [...buckets.entries()]
    .map(([id, fs]) => {
      const t = totals(fs)
      return { id, name: dimensionLabel(dim, id), ...t, share: (t.cost / all) * 100 }
    })
    .sort((a, b) => b.cost - a.cost)
}

// ---------- convenience for common lookups ----------
export const spendFor = (filter: FactFilter) => totals(filterFacts(filter)).cost

/** Spend for a budget/limit target over its period. */
export function periodSpend(scope: "organization" | "team" | "key" | "model", targetId: string, period: "daily" | "weekly" | "monthly") {
  const range: RangeKey = period === "daily" ? "today" : period === "weekly" ? "7d" : "mtd"
  const filter: FactFilter = { range }
  if (scope === "team") filter.teamId = targetId
  if (scope === "key") filter.keyId = targetId
  if (scope === "model") filter.modelId = targetId
  if (scope === "organization") filter.orgId = targetId
  return spendFor(filter)
}

/** Current per-minute load for a limit target, from today's traffic (10h so far), with a 2.2× peak factor. */
export function currentLoad(scope: "organization" | "team" | "key" | "model", targetId: string) {
  const filter: FactFilter = { range: "today" }
  if (scope === "team") filter.teamId = targetId
  if (scope === "key") filter.keyId = targetId
  if (scope === "model") filter.modelId = targetId
  if (scope === "organization") filter.orgId = targetId
  const t = totals(filterFacts(filter))
  const minutes = 10 * 60
  const peak = 2.2
  return {
    rpm: Math.round((t.requests / minutes) * peak),
    tpm: Math.round((t.tokens / minutes) * peak),
    rpd: t.requests,
    concurrent: Math.round(((t.requests / minutes) * peak * t.latency) / 60_000),
  }
}

/** CSV download in the browser (no network). */
export function downloadCsv(filename: string, rows: Record<string, string | number | null | undefined>[]) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ---------- legacy shapes (kept so existing screens read derived data) ----------
/** Last 30 days, one point per day, all keys. */
export const usageDaily = dailySeries(usageFacts, rangeAgo("30d")).map((d) => ({
  date: d.date,
  requests: d.requests,
  tokensIn: d.tokensIn,
  tokensOut: d.tokensOut,
  cost: d.cost,
  errors: d.errors,
  latency: d.latency,
}))
/** Month to date, by model. */
export const usageByModel = groupBy(filterFacts({ range: "mtd" }), "model").map((g) => ({ id: g.id, model: g.name, requests: g.requests, tokens: g.tokens, cost: g.cost }))
/** Month to date, by provider. */
export const usageByProvider = groupBy(filterFacts({ range: "mtd" }), "provider").map((g) => ({ id: g.id, name: g.name, value: g.cost }))
