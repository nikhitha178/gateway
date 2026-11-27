/**
 * Peafox AI Gateway — single source of truth for all demo usage & gateway entities.
 *
 * Everything that reports a number (dashboard, usage, cost analytics, keys, teams,
 * budgets, wallet, invoices, provider pages) is DERIVED from `usageFacts`: one
 * deterministic row per (day × API key × model). Aggregate with helpers in
 * `src/lib/analytics.ts` — never hard-code a total on a page.
 *
 * All values are simulated demo data. Nothing here represents live traffic.
 */
import { NOW, dayLabel, modelById, models, orgs, providerById, providers, type Model } from "@/lib/mock-data"

// ---------- deterministic helpers ----------
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(42_2026)
const between = (a: number, b: number) => a + rand() * (b - a)
const int = (a: number, b: number) => Math.floor(between(a, b + 1))
const pickW = <T,>(items: T[], weights: number[]) => {
  const total = weights.reduce((s, w) => s + w, 0)
  let r = rand() * total
  for (let i = 0; i < items.length; i++) if ((r -= weights[i]) <= 0) return items[i]
  return items[items.length - 1]
}
const DAY = 86_400_000
const HOUR = 3_600_000
export const isoAgo = (days: number, hours = 0) => new Date(NOW - days * DAY - hours * HOUR).toISOString()
const round2 = (n: number) => Math.round(n * 100) / 100

/** Days covered by the demo dataset (index `ago`: 0 = today … 29 = 29 days ago). */
export const DAYS = 30
/** Today is a partial day: the demo clock reads 10:00 UTC. */
export const TODAY_FRACTION = 10 / 24
/** Day-of-month for the demo date (Nov 27) → month-to-date covers ago 0…26. */
export const MTD_DAYS = new Date(NOW).getUTCDate()

// =====================================================================
// Organization, teams, members
// =====================================================================

export const CURRENT_ORG_ID = "org_northwind"

export type Role = "Owner" | "Admin" | "Developer" | "Viewer" | "Billing"

export interface Team {
  id: string
  name: string
  orgId: string
  description: string
  models: string[]
  monthlyBudget: number
  status: "active" | "disabled"
  created: string
  color: string
}

export const teams: Team[] = [
  { id: "team_platform", name: "Platform", orgId: CURRENT_ORG_ID, description: "Core product APIs and production traffic", models: ["claude-sonnet", "gpt-4o", "gemini-flash", "gpt-4o-mini", "claude-haiku", "llama-70b"], monthlyBudget: 4000, status: "active", created: isoAgo(400), color: "var(--chart-1)" },
  { id: "team_support", name: "Support AI", orgId: CURRENT_ORG_ID, description: "Customer support assistant and ticket triage", models: ["claude-haiku", "gpt-4o-mini", "mistral-large"], monthlyBudget: 900, status: "active", created: isoAgo(220), color: "var(--chart-2)" },
  { id: "team_data", name: "Data Science", orgId: CURRENT_ORG_ID, description: "Embeddings, retrieval and offline analytics", models: ["text-embedding-3-large", "embed-v3", "gemini-flash"], monthlyBudget: 400, status: "active", created: isoAgo(300), color: "var(--chart-3)" },
  { id: "team_growth", name: "Growth", orgId: CURRENT_ORG_ID, description: "Experiments, code assistants and prototypes", models: ["gpt-4o", "codestral", "llama-70b"], monthlyBudget: 300, status: "active", created: isoAgo(60), color: "var(--chart-4)" },
]
export const teamById = (id: string | null | undefined) => teams.find((t) => t.id === id)

export interface Member {
  id: string
  name: string
  email: string
  role: Role
  teamIds: string[]
  lastActive: string
  status: "active" | "invited"
}
export const members: Member[] = [
  { id: "usr_ava", name: "Ava Mitchell", email: "ava@northwind.ai", role: "Owner", teamIds: ["team_platform"], lastActive: isoAgo(0, 1), status: "active" },
  { id: "usr_daniel", name: "Daniel Brooks", email: "daniel@northwind.ai", role: "Admin", teamIds: ["team_platform", "team_support"], lastActive: isoAgo(0, 5), status: "active" },
  { id: "usr_priya", name: "Priya Shah", email: "priya@northwind.ai", role: "Developer", teamIds: ["team_data"], lastActive: isoAgo(1), status: "active" },
  { id: "usr_leo", name: "Leo Martins", email: "leo@northwind.ai", role: "Developer", teamIds: ["team_platform", "team_growth"], lastActive: isoAgo(2), status: "active" },
  { id: "usr_hana", name: "Hana Kim", email: "hana@northwind.ai", role: "Billing", teamIds: [], lastActive: isoAgo(6), status: "active" },
  { id: "usr_omar", name: "Omar Haddad", email: "omar@northwind.ai", role: "Viewer", teamIds: ["team_support"], lastActive: isoAgo(14), status: "active" },
  { id: "usr_sara", name: "Sara Lind", email: "sara@northwind.ai", role: "Developer", teamIds: ["team_support"], lastActive: isoAgo(3), status: "active" },
  { id: "usr_kenji", name: "Kenji Watanabe", email: "kenji@northwind.ai", role: "Developer", teamIds: ["team_growth"], lastActive: isoAgo(0, 7), status: "active" },
  { id: "usr_mia", name: "Mia Torres", email: "mia@northwind.ai", role: "Viewer", teamIds: [], lastActive: isoAgo(30), status: "invited" },
]

export const permissions = [
  { id: "keys.manage", label: "Create & revoke API keys", group: "Access" },
  { id: "teams.manage", label: "Manage teams", group: "Access" },
  { id: "members.manage", label: "Invite & manage members", group: "Access" },
  { id: "routing.manage", label: "Configure routing & deployments", group: "Gateway" },
  { id: "guardrails.manage", label: "Manage guardrails & policies", group: "Gateway" },
  { id: "budgets.manage", label: "Set budgets & rate limits", group: "Controls" },
  { id: "logs.view", label: "View request logs", group: "Observability" },
  { id: "analytics.view", label: "View usage & cost analytics", group: "Observability" },
  { id: "billing.manage", label: "Manage wallet & invoices", group: "Billing" },
] as const
export type PermissionId = (typeof permissions)[number]["id"]

export const rolePermissions: Record<Role, PermissionId[]> = {
  Owner: permissions.map((p) => p.id),
  Admin: ["keys.manage", "teams.manage", "members.manage", "routing.manage", "guardrails.manage", "budgets.manage", "logs.view", "analytics.view"],
  Developer: ["keys.manage", "logs.view", "analytics.view"],
  Billing: ["billing.manage", "analytics.view"],
  Viewer: ["analytics.view"],
}

// =====================================================================
// Virtual API keys
// =====================================================================

export type KeyPermission = "chat" | "embeddings" | "images" | "audio"

export interface VirtualKey {
  id: string
  name: string
  prefix: string
  owner: string
  teamId: string | null
  orgId: string
  models: string[]
  permissions: KeyPermission[]
  /** Monthly budget in USD, null = no limit */
  budget: number | null
  rpm: number | null
  tpm: number | null
  environment: "production" | "staging" | "development"
  created: string
  expires: string | null
  lastUsed: string | null
  status: "active" | "revoked" | "expired"
}

export const virtualKeys: VirtualKey[] = [
  { id: "key_1", name: "production-api", prefix: "pfx_live_8Hq2", owner: "Ava Mitchell", teamId: "team_platform", orgId: CURRENT_ORG_ID, models: ["claude-sonnet", "gpt-4o", "gemini-flash", "gpt-4o-mini"], permissions: ["chat", "embeddings"], budget: 4000, rpm: 120, tpm: 180_000, environment: "production", created: isoAgo(180), expires: null, lastUsed: isoAgo(0, 0), status: "active" },
  { id: "key_2", name: "staging", prefix: "pfx_test_Lm9x", owner: "Leo Martins", teamId: "team_platform", orgId: CURRENT_ORG_ID, models: ["gpt-4o-mini", "claude-haiku", "llama-70b"], permissions: ["chat"], budget: 150, rpm: 10, tpm: 12_000, environment: "staging", created: isoAgo(120), expires: isoAgo(-64), lastUsed: isoAgo(0, 3), status: "active" },
  { id: "key_3", name: "analytics-worker", prefix: "pfx_live_Tz4c", owner: "Priya Shah", teamId: "team_data", orgId: CURRENT_ORG_ID, models: ["text-embedding-3-large", "embed-v3", "gemini-flash"], permissions: ["embeddings", "chat"], budget: null, rpm: 40, tpm: 60_000, environment: "production", created: isoAgo(64), expires: null, lastUsed: isoAgo(0, 1), status: "active" },
  { id: "key_4", name: "support-bot", prefix: "pfx_live_Qa7r", owner: "Daniel Brooks", teamId: "team_support", orgId: CURRENT_ORG_ID, models: ["claude-haiku", "gpt-4o-mini", "mistral-large"], permissions: ["chat"], budget: 750, rpm: 25, tpm: 40_000, environment: "production", created: isoAgo(40), expires: isoAgo(-325), lastUsed: isoAgo(0, 1), status: "active" },
  { id: "key_6", name: "growth-experiments", prefix: "pfx_live_Rk3w", owner: "Kenji Watanabe", teamId: "team_growth", orgId: CURRENT_ORG_ID, models: ["gpt-4o", "codestral", "llama-70b"], permissions: ["chat"], budget: 250, rpm: 12, tpm: 20_000, environment: "production", created: isoAgo(20), expires: isoAgo(-70), lastUsed: isoAgo(0, 2), status: "active" },
  { id: "key_5", name: "hackathon-2025", prefix: "pfx_test_Vb1n", owner: "Leo Martins", teamId: "team_growth", orgId: CURRENT_ORG_ID, models: ["gpt-4o-mini"], permissions: ["chat", "images"], budget: 50, rpm: 60, tpm: 50_000, environment: "development", created: isoAgo(300), expires: isoAgo(200), lastUsed: isoAgo(210), status: "expired" },
]
export const keyById = (id: string | null | undefined) => virtualKeys.find((k) => k.id === id)

// =====================================================================
// Usage facts — the one dataset every metric is computed from
// =====================================================================

export interface UsageFact {
  /** days ago: 0 = today (partial), 29 = oldest */
  ago: number
  date: string // "Nov 27"
  keyId: string
  teamId: string
  orgId: string
  modelId: string
  providerId: string
  requests: number
  errors: number
  timeouts: number
  fallbacks: number
  tokensIn: number
  tokensOut: number
  /** customer-facing cost (what the org pays) */
  cost: number
  inputCost: number
  outputCost: number
  /** provider cost (what Peafox pays upstream) */
  providerCost: number
  /** request-weighted average latency, ms */
  latency: number
  /** average time to first token, ms */
  ttft: number
}

/** Base daily request volume per key × model on a weekday. */
const traffic: Record<string, Record<string, number>> = {
  key_1: { "claude-sonnet": 9000, "gpt-4o": 6500, "gemini-flash": 7000, "gpt-4o-mini": 5000 },
  key_2: { "gpt-4o-mini": 1200, "claude-haiku": 900, "llama-70b": 700 },
  key_3: { "text-embedding-3-large": 4000, "embed-v3": 2500, "gemini-flash": 1500 },
  key_4: { "claude-haiku": 5000, "gpt-4o-mini": 2500, "mistral-large": 1200 },
  key_6: { "gpt-4o": 800, codestral: 2200, "llama-70b": 1500 },
}

const tokenShape = (m: Model) => {
  if (m.category === "Embeddings") return { inp: between(700, 1500), out: 0 }
  if (m.category === "Code") return { inp: between(1300, 1900), out: between(320, 480) }
  if (m.category === "Reasoning") return { inp: between(1100, 1600), out: between(700, 1100) }
  return { inp: between(850, 1250), out: between(230, 380) }
}

export const usageFacts: UsageFact[] = []
for (let ago = DAYS - 1; ago >= 0; ago--) {
  const date = new Date(NOW - ago * DAY)
  const weekday = date.getUTCDay()
  const weekend = weekday === 0 || weekday === 6 ? 0.6 : 1
  const trend = 1 + (DAYS - 1 - ago) * 0.012
  const partial = ago === 0 ? TODAY_FRACTION : 1
  for (const key of virtualKeys) {
    const mix = traffic[key.id]
    if (!mix) continue
    const keyAge = (NOW - new Date(key.created).getTime()) / DAY
    if (ago > keyAge) continue
    for (const [modelId, base] of Object.entries(mix)) {
      const m = modelById(modelId)!
      const p = providerById(m.providerId)
      const requests = Math.round(base * weekend * trend * partial * between(0.88, 1.12))
      const shape = tokenShape(m)
      const tokensIn = Math.round(requests * shape.inp)
      const tokensOut = Math.round(requests * shape.out)
      // Google is degraded over the last 4 days in the demo story
      const degraded = p.id === "google" && ago <= 3
      const errRate = (p.errorRate / 100) * between(0.7, 1.3) * (degraded ? 2.4 : 1)
      const errors = Math.round(requests * errRate)
      const fallbacks = Math.round(errors * between(0.55, 0.75) + (degraded ? requests * 0.012 : 0))
      const inputCost = (tokensIn * m.inputPrice) / 1e6
      const outputCost = (tokensOut * m.outputPrice) / 1e6
      const providerCost = (tokensIn * m.baseInput + tokensOut * m.baseOutput) / 1e6
      usageFacts.push({
        ago,
        date: dayLabel(ago),
        keyId: key.id,
        teamId: key.teamId!,
        orgId: key.orgId,
        modelId,
        providerId: m.providerId,
        requests,
        errors,
        timeouts: Math.round(errors * between(0.1, 0.22)),
        fallbacks,
        tokensIn,
        tokensOut,
        inputCost: round2(inputCost),
        outputCost: round2(outputCost),
        cost: round2(inputCost + outputCost),
        providerCost: round2(providerCost),
        latency: Math.round(m.latency * between(0.88, 1.15) * (degraded ? 1.45 : 1)),
        ttft: Math.round(Math.min(m.latency * 0.45, 900) * between(0.85, 1.15)),
      })
    }
  }
}

// =====================================================================
// Model deployments (configured in the gateway — distinct from the marketplace catalogue)
// =====================================================================

export type DeploymentType = "chat" | "reasoning" | "embedding" | "image" | "audio" | "multimodal"
export interface Deployment {
  id: string
  name: string
  publicName: string
  modelId: string
  providerId: string
  providerModel: string
  type: DeploymentType
  region: string
  status: "enabled" | "disabled"
  health: "healthy" | "degraded" | "down"
  rpm: number | null
  updated: string
  updatedBy: string
}

const typeOf = (m: Model): DeploymentType =>
  m.category === "Embeddings" ? "embedding" : m.category === "Image" ? "image" : m.category === "Reasoning" ? "reasoning" : m.categories.includes("Vision") && m.categories.includes("Audio") ? "multimodal" : m.category === "Audio" ? "audio" : "chat"

const providerModelIds: Record<string, string> = {
  "gpt-4o": "openai/gpt-4o-2024-11-20",
  "gpt-4o-mini": "openai/gpt-4o-mini-2024-07-18",
  "o3-mini": "openai/o3-mini-2025-01-31",
  "text-embedding-3-large": "openai/text-embedding-3-large",
  "claude-sonnet": "anthropic/claude-sonnet-latest",
  "claude-haiku": "anthropic/claude-haiku-latest",
  "claude-opus": "anthropic/claude-opus-latest",
  "gemini-pro": "vertex_ai/gemini-pro-latest",
  "gemini-flash": "vertex_ai/gemini-flash-latest",
  "mistral-large": "mistral/mistral-large-latest",
  codestral: "mistral/codestral-latest",
  "llama-70b": "together_ai/meta-llama-70b-instruct",
  "embed-v3": "cohere/embed-english-v3.0",
  "deepseek-r1": "deepseek/deepseek-reasoner",
  "deepseek-coder": "deepseek/deepseek-coder",
}

const deploy = (modelId: string, suffix: string, region: string, extra: Partial<Deployment> = {}): Deployment => {
  const m = modelById(modelId)!
  const p = providerById(m.providerId)
  const health: Deployment["health"] = p.status === "outage" ? "down" : p.status === "degraded" ? "degraded" : "healthy"
  return {
    id: `dep_${modelId}_${suffix}`.replace(/[^a-z0-9_]/gi, "_"),
    name: `${modelId}-${suffix}`,
    publicName: modelId,
    modelId,
    providerId: m.providerId,
    providerModel: providerModelIds[modelId] ?? `${m.providerId}/${modelId}`,
    type: typeOf(m),
    region,
    status: "enabled",
    health,
    rpm: null,
    updated: isoAgo(int(1, 40)),
    updatedBy: pickW(["Ava Mitchell", "Daniel Brooks", "Leo Martins"], [1, 2, 1]),
    ...extra,
  }
}

export const deployments: Deployment[] = [
  deploy("claude-sonnet", "prod", "us-west-2", { rpm: 4000 }),
  deploy("gpt-4o", "prod", "us-east-1", { rpm: 5000 }),
  deploy("gpt-4o", "eu", "eu-west-1", { rpm: 1500 }),
  deploy("gpt-4o-mini", "prod", "us-east-1"),
  deploy("claude-haiku", "prod", "us-west-2"),
  deploy("gemini-flash", "prod", "global"),
  deploy("gemini-pro", "fallback", "global", { rpm: 600 }),
  deploy("mistral-large", "eu", "eu-west-1"),
  deploy("codestral", "prod", "eu-west-1"),
  deploy("llama-70b", "prod", "us-east-1"),
  deploy("text-embedding-3-large", "prod", "us-east-1"),
  deploy("embed-v3", "prod", "ca-central-1"),
  deploy("claude-opus", "research", "us-west-2", { status: "disabled", rpm: 100 }),
  deploy("deepseek-coder", "prod", "ap-southeast-1", { status: "disabled" }),
]

// =====================================================================
// Routing & fallbacks
// =====================================================================

export type RoutingStrategy = "simple" | "priority" | "lowest-cost" | "latency" | "load-balance" | "fallback"
export const strategyMeta: Record<RoutingStrategy, { label: string; description: string }> = {
  simple: { label: "Simple", description: "Send every request to the primary model." },
  priority: { label: "Priority", description: "Try models in priority order until one succeeds." },
  "lowest-cost": { label: "Lowest cost", description: "Pick the cheapest healthy model for each request." },
  latency: { label: "Latency-based", description: "Pick the model with the lowest recent latency." },
  "load-balance": { label: "Load balancing", description: "Spread traffic across models by weight." },
  fallback: { label: "Fallback", description: "Use the primary model; fail over on error or timeout." },
}

export interface RouteTarget {
  modelId: string
  /** 1 = primary; higher = later fallback (priority/fallback) */
  priority: number
  /** % of traffic for load-balancing */
  weight: number
}
export interface RoutingConfig {
  id: string
  name: string
  /** the model name clients call, e.g. "chat-default" */
  alias: string
  strategy: RoutingStrategy
  targets: RouteTarget[]
  retries: number
  timeoutMs: number
  fallbackOn: ("error" | "timeout" | "rate-limit" | "budget")[]
  enabled: boolean
  updated: string
  teamIds: string[]
}

export const routingConfigs: RoutingConfig[] = [
  { id: "route_chat", name: "Production chat", alias: "chat-default", strategy: "fallback", targets: [{ modelId: "claude-sonnet", priority: 1, weight: 100 }, { modelId: "gpt-4o", priority: 2, weight: 0 }, { modelId: "gemini-pro", priority: 3, weight: 0 }], retries: 2, timeoutMs: 30000, fallbackOn: ["error", "timeout", "rate-limit"], enabled: true, updated: isoAgo(3), teamIds: ["team_platform"] },
  { id: "route_support", name: "Support assistant", alias: "support-fast", strategy: "latency", targets: [{ modelId: "claude-haiku", priority: 1, weight: 0 }, { modelId: "gpt-4o-mini", priority: 2, weight: 0 }, { modelId: "mistral-large", priority: 3, weight: 0 }], retries: 1, timeoutMs: 12000, fallbackOn: ["error", "timeout"], enabled: true, updated: isoAgo(9), teamIds: ["team_support"] },
  { id: "route_embed", name: "Embeddings", alias: "embed-default", strategy: "lowest-cost", targets: [{ modelId: "embed-v3", priority: 1, weight: 0 }, { modelId: "text-embedding-3-large", priority: 2, weight: 0 }], retries: 2, timeoutMs: 8000, fallbackOn: ["error"], enabled: true, updated: isoAgo(21), teamIds: ["team_data"] },
  { id: "route_bulk", name: "Bulk summarisation", alias: "bulk-cheap", strategy: "load-balance", targets: [{ modelId: "gemini-flash", priority: 1, weight: 60 }, { modelId: "gpt-4o-mini", priority: 2, weight: 40 }], retries: 1, timeoutMs: 20000, fallbackOn: ["error", "rate-limit"], enabled: true, updated: isoAgo(6), teamIds: ["team_platform", "team_data"] },
  { id: "route_code", name: "Code assistant", alias: "code-assist", strategy: "priority", targets: [{ modelId: "codestral", priority: 1, weight: 0 }, { modelId: "deepseek-coder", priority: 2, weight: 0 }, { modelId: "gpt-4o", priority: 3, weight: 0 }], retries: 2, timeoutMs: 25000, fallbackOn: ["error", "timeout"], enabled: true, updated: isoAgo(1), teamIds: ["team_growth"] },
  { id: "route_research", name: "Deep research (paused)", alias: "research", strategy: "simple", targets: [{ modelId: "claude-opus", priority: 1, weight: 100 }], retries: 0, timeoutMs: 60000, fallbackOn: [], enabled: false, updated: isoAgo(14), teamIds: ["team_platform"] },
]

/** Which route serves a key/model pair in the demo traffic. */
const routeFor = (keyId: string, modelId: string) => {
  if (keyId === "key_4") return routingConfigs[1]
  if (keyId === "key_3" && modelId !== "gemini-flash") return routingConfigs[2]
  if (keyId === "key_6") return routingConfigs[4]
  if (modelId === "gemini-flash" || modelId === "gpt-4o-mini") return routingConfigs[3]
  return routingConfigs[0]
}

// =====================================================================
// Request logs — a recent SAMPLE drawn from the same traffic mix
// =====================================================================

export type LogStatus = 200 | 400 | 401 | 408 | 429 | 500 | 503
export interface RequestLog {
  id: string
  time: string
  model: string
  providerId: string
  status: LogStatus
  latency: number
  ttft: number
  tokensIn: number
  tokensOut: number
  cost: number
  keyId: string
  keyName: string
  teamId: string
  endpoint: string
  routeId: string
  strategy: RoutingStrategy
  /** model originally attempted when a fallback served the request */
  fallbackFrom: string | null
  retries: number
}

const recent = usageFacts.filter((f) => f.ago <= 1)
const sampleWeights = recent.map((f) => f.requests)
export const requestLogs: RequestLog[] = Array.from({ length: 240 }, (_, i) => {
  const f = pickW(recent, sampleWeights)
  const m = modelById(f.modelId)!
  const p = providerById(m.providerId)
  const route = routeFor(f.keyId, f.modelId)
  const failRoll = rand()
  const errP = Math.max((p.errorRate / 100) * 12, 0.035) // over-represent failures so the sample is informative
  const status: LogStatus = failRoll < errP ? pickW<LogStatus>([429, 500, 503, 408, 400, 401], [4, 3, 3, 2, 1, 1]) : 200
  const ok = status === 200
  const fallbackFrom = ok && route.targets.length > 1 && rand() < 0.06 ? route.targets[0].modelId : null
  // A fallback goes to the next target in priority order that is actually servable
  // (provider not in outage, deployment enabled) — e.g. code-assist skips DeepSeek.
  const servable = (id: string) => {
    const pm = modelById(id)
    const dep = deployments.find((d) => d.modelId === id)
    return !!pm && providerById(pm.providerId).status !== "outage" && (!dep || dep.status === "enabled")
  }
  const served = fallbackFrom ? (route.targets.filter((t) => t.modelId !== fallbackFrom && servable(t.modelId)).sort((a, b) => a.priority - b.priority)[0]?.modelId ?? f.modelId) : f.modelId
  const sm = modelById(served)!
  const shape = tokenShape(sm)
  const tokensIn = ok ? Math.round(shape.inp * between(0.3, 2.4)) : int(0, 300)
  const tokensOut = ok ? Math.round(shape.out * between(0.3, 2.2)) : 0
  const key = keyById(f.keyId)!
  return {
    id: `req_${(0x7a1f20 + i * 7919).toString(16)}${int(100, 999)}`,
    time: new Date(NOW - i * int(20, 260) * 1000 - i * 30_000).toISOString(),
    model: served,
    providerId: sm.providerId,
    status,
    latency: ok ? int(Math.round(sm.latency * 0.6), Math.round(sm.latency * 2.1)) + (fallbackFrom ? int(800, 2400) : 0) : status === 408 ? route.timeoutMs : int(40, 2200),
    ttft: ok ? int(Math.round(sm.latency * 0.2), Math.round(sm.latency * 0.6)) : 0,
    tokensIn,
    tokensOut,
    cost: +((tokensIn * sm.inputPrice + tokensOut * sm.outputPrice) / 1e6).toFixed(5),
    keyId: key.id,
    keyName: key.name,
    teamId: key.teamId!,
    endpoint: sm.category === "Embeddings" ? "/v1/embeddings" : "/v1/chat/completions",
    routeId: route.id,
    strategy: route.strategy,
    fallbackFrom,
    retries: fallbackFrom ? int(1, route.retries || 1) : ok ? 0 : int(0, route.retries),
  }
})

// =====================================================================
// Budgets & rate limits
// =====================================================================

export type BudgetScope = "organization" | "team" | "key" | "model"
export type BudgetPeriod = "daily" | "weekly" | "monthly"
export type LimitAction = "warn" | "block" | "throttle" | "fallback"
export interface Budget {
  id: string
  scope: BudgetScope
  targetId: string
  amount: number
  period: BudgetPeriod
  /** warn at this % of the amount */
  warnAt: number
  /** soft = notify only; hard = apply `action` at 100% */
  enforcement: "soft" | "hard"
  action: LimitAction
  fallbackModel: string | null
  enabled: boolean
}

export const budgets: Budget[] = [
  { id: "bud_org", scope: "organization", targetId: CURRENT_ORG_ID, amount: 6000, period: "monthly", warnAt: 80, enforcement: "hard", action: "block", fallbackModel: null, enabled: true },
  { id: "bud_t_platform", scope: "team", targetId: "team_platform", amount: 4000, period: "monthly", warnAt: 80, enforcement: "hard", action: "fallback", fallbackModel: "gpt-4o-mini", enabled: true },
  { id: "bud_t_support", scope: "team", targetId: "team_support", amount: 900, period: "monthly", warnAt: 75, enforcement: "hard", action: "throttle", fallbackModel: null, enabled: true },
  { id: "bud_t_data", scope: "team", targetId: "team_data", amount: 400, period: "monthly", warnAt: 80, enforcement: "soft", action: "warn", fallbackModel: null, enabled: true },
  { id: "bud_t_growth", scope: "team", targetId: "team_growth", amount: 300, period: "monthly", warnAt: 70, enforcement: "hard", action: "block", fallbackModel: null, enabled: true },
  { id: "bud_k_staging", scope: "key", targetId: "key_2", amount: 10, period: "daily", warnAt: 80, enforcement: "hard", action: "block", fallbackModel: null, enabled: true },
  { id: "bud_k_support", scope: "key", targetId: "key_4", amount: 180, period: "weekly", warnAt: 85, enforcement: "soft", action: "warn", fallbackModel: null, enabled: true },
  { id: "bud_m_sonnet", scope: "model", targetId: "claude-sonnet", amount: 2600, period: "monthly", warnAt: 80, enforcement: "hard", action: "fallback", fallbackModel: "claude-haiku", enabled: true },
  { id: "bud_m_gpt4o", scope: "model", targetId: "gpt-4o", amount: 120, period: "daily", warnAt: 90, enforcement: "soft", action: "warn", fallbackModel: null, enabled: true },
]

export type LimitScope = "organization" | "team" | "key" | "model"
export interface RateLimit {
  id: string
  scope: LimitScope
  targetId: string
  rpm: number
  tpm: number
  rpd: number | null
  concurrent: number
  action: "reject" | "queue"
  enabled: boolean
}
export const rateLimits: RateLimit[] = [
  { id: "rl_org", scope: "organization", targetId: CURRENT_ORG_ID, rpm: 250, tpm: 400_000, rpd: null, concurrent: 40, action: "queue", enabled: true },
  { id: "rl_t_platform", scope: "team", targetId: "team_platform", rpm: 150, tpm: 220_000, rpd: 40_000, concurrent: 25, action: "queue", enabled: true },
  { id: "rl_t_support", scope: "team", targetId: "team_support", rpm: 30, tpm: 40_000, rpd: 12_000, concurrent: 8, action: "reject", enabled: true },
  { id: "rl_t_data", scope: "team", targetId: "team_data", rpm: 60, tpm: 90_000, rpd: null, concurrent: 10, action: "queue", enabled: true },
  ...virtualKeys
    .filter((k) => k.status === "active" && k.rpm && k.tpm)
    .map<RateLimit>((k) => ({ id: `rl_${k.id}`, scope: "key", targetId: k.id, rpm: k.rpm!, tpm: k.tpm!, rpd: k.environment === "production" ? null : 5_000, concurrent: Math.max(2, Math.round(k.rpm! / 10)), action: "reject", enabled: true })),
  { id: "rl_m_opus", scope: "model", targetId: "claude-opus", rpm: 10, tpm: 50_000, rpd: 500, concurrent: 2, action: "reject", enabled: true },
]

// =====================================================================
// Guardrails & policies
// =====================================================================

export type GuardrailType = "pii" | "masking" | "prompt-injection" | "secrets" | "moderation" | "toxicity" | "model-access"
export interface Guardrail {
  id: string
  name: string
  type: GuardrailType
  description: string
  /** where it runs */
  stage: "input" | "output" | "both"
  scope: { kind: "organization" | "team" | "key"; ids: string[] }
  mode: "block" | "mask" | "flag" | "log"
  threshold: number
  enabled: boolean
  updated: string
}
export const guardrailTypeMeta: Record<GuardrailType, string> = {
  pii: "PII detection",
  masking: "Sensitive data masking",
  "prompt-injection": "Prompt injection detection",
  secrets: "Secret detection",
  moderation: "Content moderation",
  toxicity: "Toxicity filtering",
  "model-access": "Model access policy",
}
export const guardrails: Guardrail[] = [
  { id: "gr_pii", name: "Customer PII detection", type: "pii", description: "Detects emails, phone numbers and card numbers in prompts.", stage: "input", scope: { kind: "organization", ids: [CURRENT_ORG_ID] }, mode: "flag", threshold: 0.7, enabled: true, updated: isoAgo(5) },
  { id: "gr_mask", name: "Mask card & national IDs", type: "masking", description: "Replaces matched sensitive values with placeholders before they reach the provider.", stage: "input", scope: { kind: "team", ids: ["team_support"] }, mode: "mask", threshold: 0.8, enabled: true, updated: isoAgo(12) },
  { id: "gr_inject", name: "Prompt injection shield", type: "prompt-injection", description: "Scores user input for instruction-override attempts.", stage: "input", scope: { kind: "organization", ids: [CURRENT_ORG_ID] }, mode: "block", threshold: 0.85, enabled: true, updated: isoAgo(2) },
  { id: "gr_secrets", name: "Secret leak prevention", type: "secrets", description: "Blocks requests that contain API keys, tokens or private keys.", stage: "both", scope: { kind: "organization", ids: [CURRENT_ORG_ID] }, mode: "block", threshold: 0.9, enabled: true, updated: isoAgo(20) },
  { id: "gr_mod", name: "Content moderation", type: "moderation", description: "Flags responses in restricted content categories.", stage: "output", scope: { kind: "team", ids: ["team_support", "team_growth"] }, mode: "flag", threshold: 0.6, enabled: true, updated: isoAgo(8) },
  { id: "gr_tox", name: "Toxicity filter", type: "toxicity", description: "Blocks abusive or harassing model output in customer-facing apps.", stage: "output", scope: { kind: "key", ids: ["key_4"] }, mode: "block", threshold: 0.75, enabled: false, updated: isoAgo(30) },
  { id: "gr_access", name: "Restrict premium models", type: "model-access", description: "Only Platform may call Claude Opus and o3-mini.", stage: "input", scope: { kind: "organization", ids: [CURRENT_ORG_ID] }, mode: "block", threshold: 1, enabled: true, updated: isoAgo(15) },
]

export interface GuardrailEvaluation {
  id: string
  guardrailId: string
  time: string
  requestId: string
  keyName: string
  result: "passed" | "blocked" | "masked" | "flagged"
  score: number
  detail: string
}
const evalDetails: Record<GuardrailType, string[]> = {
  pii: ["Email address detected", "Phone number detected", "No PII found"],
  masking: ["2 card numbers masked", "National ID masked", "Nothing to mask"],
  "prompt-injection": ["Instruction override attempt", "Role-play jailbreak pattern", "Input looks benign"],
  secrets: ["AWS access key pattern", "Bearer token detected", "No secrets found"],
  moderation: ["Violence category score high", "Self-harm category flagged", "Within policy"],
  toxicity: ["Harassment score above threshold", "Within policy"],
  "model-access": ["Team not allowed to call claude-opus", "Allowed"],
}
export const guardrailEvaluations: GuardrailEvaluation[] = Array.from({ length: 160 }, (_, i) => {
  const g = pickW(guardrails.filter((x) => x.enabled), [5, 3, 4, 3, 3, 1])
  const log = requestLogs[i % requestLogs.length]
  const hit = rand() < (g.type === "prompt-injection" ? 0.05 : g.type === "secrets" ? 0.02 : 0.09)
  const result: GuardrailEvaluation["result"] = !hit ? "passed" : g.mode === "block" ? "blocked" : g.mode === "mask" ? "masked" : "flagged"
  const details = evalDetails[g.type]
  return {
    id: `ev_${9000 - i}`,
    guardrailId: g.id,
    time: log.time,
    requestId: log.id,
    keyName: log.keyName,
    result,
    score: +(hit ? between(g.threshold, 1) : between(0, g.threshold * 0.8)).toFixed(2),
    detail: hit ? details[int(0, details.length - 2)] : details[details.length - 1],
  }
})
/** 30-day evaluation volume per guardrail (derived from request volume × coverage). */
export const guardrailStats = guardrails.map((g) => {
  const scoped = usageFacts.filter((f) => (g.scope.kind === "organization" ? true : g.scope.kind === "team" ? g.scope.ids.includes(f.teamId) : g.scope.ids.includes(f.keyId)))
  const evaluations = g.enabled ? scoped.reduce((s, f) => s + f.requests, 0) : 0
  const hitRate = g.type === "prompt-injection" ? 0.0021 : g.type === "secrets" ? 0.0004 : g.type === "model-access" ? 0.0002 : 0.006
  const hits = Math.round(evaluations * hitRate)
  return { id: g.id, evaluations, hits, blocked: g.mode === "block" ? hits : 0 }
})

// =====================================================================
// BYOK — bring your own provider credentials (placeholders only)
// =====================================================================

export interface ByokCredential {
  id: string
  providerId: string
  label: string
  /** placeholder masked value — never a real secret */
  masked: string
  orgId: string
  status: "active" | "disabled" | "invalid"
  updated: string
  updatedBy: string
}
export const byokCredentials: ByokCredential[] = [
  { id: "byok_1", providerId: "openai", label: "Northwind OpenAI (prod)", masked: "sk-…demo-4f2a", orgId: CURRENT_ORG_ID, status: "active", updated: isoAgo(34), updatedBy: "Ava Mitchell" },
  { id: "byok_2", providerId: "anthropic", label: "Anthropic enterprise", masked: "sk-ant-…demo-91bc", orgId: CURRENT_ORG_ID, status: "active", updated: isoAgo(12), updatedBy: "Daniel Brooks" },
  { id: "byok_3", providerId: "google", label: "Vertex AI service account", masked: "svc-…demo-7d10", orgId: CURRENT_ORG_ID, status: "invalid", updated: isoAgo(2), updatedBy: "Daniel Brooks" },
  { id: "byok_4", providerId: "mistral", label: "Mistral EU workspace", masked: "ms-…demo-0e55", orgId: CURRENT_ORG_ID, status: "disabled", updated: isoAgo(60), updatedBy: "Leo Martins" },
]

// =====================================================================
// Wallet — settlements are the real daily usage cost, so balance reconciles
// =====================================================================

export interface Transaction {
  id: string
  date: string
  type: "top-up" | "usage" | "refund" | "credit" | "adjustment"
  description: string
  amount: number
  status: "completed" | "pending" | "failed"
  method?: string
}

const dailyCost = (ago: number) => round2(usageFacts.filter((f) => f.ago === ago).reduce((s, f) => s + f.cost, 0))

/** Wallet balance 30 days ago, before the period shown. */
export const OPENING_BALANCE = 1850

const txnSeed: Omit<Transaction, "id">[] = [
  { date: isoAgo(28, 4), type: "top-up", description: "Wallet top-up", amount: 2000, status: "completed", method: "Bank transfer" },
  { date: isoAgo(21, 2), type: "top-up", description: "Wallet top-up", amount: 1000, status: "completed", method: "Visa •••• 4242" },
  { date: isoAgo(18, 6), type: "credit", description: "Promotional credit — Growth plan", amount: 100, status: "completed" },
  { date: isoAgo(14, 3), type: "top-up", description: "Wallet top-up", amount: 500, status: "failed", method: "Mastercard •••• 8812" },
  { date: isoAgo(14, 2), type: "top-up", description: "Wallet top-up", amount: 1500, status: "completed", method: "Visa •••• 4242" },
  { date: isoAgo(9, 5), type: "refund", description: "Refund — DeepSeek outage retries", amount: 24.6, status: "completed" },
  { date: isoAgo(8, 1), type: "adjustment", description: "FX rounding adjustment", amount: -0.42, status: "completed" },
  { date: isoAgo(7, 4), type: "top-up", description: "Wallet top-up", amount: 2000, status: "completed", method: "Bank transfer" },
  { date: isoAgo(2, 4), type: "top-up", description: "Wallet top-up", amount: 1000, status: "completed", method: "Visa •••• 4242" },
  { date: isoAgo(0, 1), type: "top-up", description: "Wallet top-up", amount: 250, status: "pending", method: "Bank transfer" },
]
// One usage settlement per completed day (today settles tonight, so it's not in the ledger yet)
for (let ago = DAYS - 1; ago >= 1; ago--) {
  txnSeed.push({ date: isoAgo(ago - 1, 23.5), type: "usage", description: `Usage settlement · ${dayLabel(ago)}`, amount: -dailyCost(ago), status: "completed" })
}
export const transactions: Transaction[] = txnSeed
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((t, i, arr) => ({ ...t, id: `txn_${9100 + arr.length - i}` }))

/** Settled balance = opening + all completed ledger entries. Today's usage is "unsettled". */
export const settledBalance = round2(OPENING_BALANCE + transactions.filter((t) => t.status === "completed").reduce((s, t) => s + t.amount, 0))
export const unsettledToday = dailyCost(0)

// Keep the organization catalogue in sync with the derived ledger and usage.
const currentOrg = orgs.find((o) => o.id === CURRENT_ORG_ID)
if (currentOrg) {
  currentOrg.balance = settledBalance
  currentOrg.monthlySpend = round2(usageFacts.filter((f) => f.ago < MTD_DAYS).reduce((s, f) => s + f.cost, 0))
  currentOrg.members = members.filter((m) => m.status === "active").length
}

// =====================================================================
// Gateway audit trail (seed — new actions are appended in app state)
// =====================================================================

export type AuditCategory = "api-key" | "team" | "budget" | "provider" | "routing" | "guardrail" | "deployment" | "billing" | "security" | "organization" | "pricing" | "member"
export interface GatewayAuditEvent {
  id: string
  time: string
  actor: string
  action: string
  resource: string
  description: string
  category: AuditCategory
  status: "success" | "failed"
}
export const gatewayAudit: GatewayAuditEvent[] = [
  { time: isoAgo(0, 2), actor: "Ava Mitchell", action: "API key rotated", resource: "production-api", description: "Rotated secret; previous secret valid for 24h grace period.", category: "api-key", status: "success" },
  { time: isoAgo(0, 6), actor: "System", action: "Circuit breaker opened", resource: "DeepSeek", description: "Error rate 9.6% exceeded the 5% threshold.", category: "provider", status: "success" },
  { time: isoAgo(1, 1), actor: "Leo Martins", action: "API key updated", resource: "growth-experiments", description: "Allowed models: added gpt-4o.", category: "api-key", status: "success" },
  { time: isoAgo(1, 4), actor: "Daniel Brooks", action: "API key budget changed", resource: "support-bot", description: "Monthly budget $600 → $750.", category: "api-key", status: "success" },
  { time: isoAgo(2, 3), actor: "Maria Garcia", action: "Refund approved", resource: "rf_298 · Atlas Legal", description: "$96.10 SLA credit for Gemini Pro latency.", category: "billing", status: "success" },
  { time: isoAgo(2, 9), actor: "Unknown", action: "Sign-in failed", resource: "admin console", description: "3 failed attempts from 185.22.4.17.", category: "security", status: "failed" },
  { time: isoAgo(3, 2), actor: "Maria Garcia", action: "Provider settings updated", resource: "Anthropic", description: "Timeout raised to 30s (simulated).", category: "provider", status: "success" },
  { time: isoAgo(4, 5), actor: "Maria Garcia", action: "Provider disabled", resource: "DeepSeek", description: "Kill switch enabled during outage.", category: "provider", status: "success" },
  { time: isoAgo(6, 1), actor: "Hana Kim", action: "Wallet top-up", resource: "Northwind Labs", description: "$2,000.00 via bank transfer.", category: "billing", status: "success" },
  { time: isoAgo(9, 2), actor: "Maria Garcia", action: "Organization plan changed", resource: "Helix Health", description: "Growth → Enterprise.", category: "organization", status: "success" },
  { time: isoAgo(14, 3), actor: "Hana Kim", action: "Wallet top-up", resource: "Northwind Labs", description: "$500.00 card payment declined.", category: "billing", status: "failed" },
  { time: isoAgo(20, 6), actor: "Kenji Watanabe", action: "API key created", resource: "growth-experiments", description: "Scopes: chat · budget $250/mo.", category: "api-key", status: "success" },
  { time: isoAgo(22, 1), actor: "Maria Garcia", action: "Markup rule updated", resource: "Anthropic", description: "Markup 9% → 10%.", category: "pricing", status: "success" },
  { time: isoAgo(25, 4), actor: "Ava Mitchell", action: "Member invited", resource: "mia@northwind.ai", description: "Role: Viewer.", category: "member", status: "success" },
].map((e, i) => ({ ...e, id: `aud_${7000 - i}` })) as GatewayAuditEvent[]

// convenience
export const deployedModelIds = [...new Set(deployments.filter((d) => d.status === "enabled").map((d) => d.modelId))]
export const providerIdsInUse = [...new Set(usageFacts.map((f) => f.providerId))]
export { providers, models }

/** @deprecated compatibility aliases for older screens — prefer VirtualKey / virtualKeys */
export type ApiKey = VirtualKey
export const apiKeys = virtualKeys

// =====================================================================
// Provider gateway configuration (editable in app state; placeholder endpoints only)
// =====================================================================

export type ProviderConfig = import("@/lib/mock-data").Provider & {
  thresholdError: number
  thresholdLatency: number
  baseUrl: string
  timeoutMs: number
  maxRetries: number
}
const placeholderBaseUrls: Record<string, string> = {
  openai: "https://api.openai.example/v1",
  anthropic: "https://api.anthropic.example/v1",
  google: "https://vertex.google.example/v1",
  mistral: "https://api.mistral.example/v1",
  meta: "https://inference.llama.example/v1",
  cohere: "https://api.cohere.example/v1",
  deepseek: "https://api.deepseek.example/v1",
}
export const providerConfigs: ProviderConfig[] = providers.map((p) => ({
  ...p,
  thresholdError: 5,
  thresholdLatency: 3000,
  baseUrl: placeholderBaseUrls[p.id] ?? "https://api.example/v1",
  timeoutMs: 30000,
  maxRetries: 2,
}))
