/**
 * Peafox mock data. Everything here is static and deterministic (seeded PRNG,
 * fixed reference date) so server and client renders match exactly.
 * No network calls, no real providers are contacted.
 */

// ---------- deterministic helpers ----------
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20261127)
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]
const between = (min: number, max: number) => min + rand() * (max - min)
const int = (min: number, max: number) => Math.floor(between(min, max + 1))

export const NOW = new Date("2026-11-27T10:00:00Z").getTime()
const DAY = 86_400_000
const isoDaysAgo = (d: number, h = 0) => new Date(NOW - d * DAY - h * 3_600_000).toISOString()
export const dayLabel = (d: number) =>
  new Date(NOW - d * DAY).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

// ---------- types ----------
export type ProviderStatus = "operational" | "degraded" | "outage" | "maintenance"
export type CircuitState = "closed" | "half-open" | "open"
export type Availability = "available" | "limited" | "preview" | "unavailable"
export type Category = "Chat" | "Reasoning" | "Code" | "Vision" | "Embeddings" | "Image" | "Audio"

export interface Provider {
  id: string
  name: string
  short: string
  color: string
  region: string
  status: ProviderStatus
  uptime: number
  latencyP50: number
  latencyP95: number
  errorRate: number
  circuit: CircuitState
  enabled: boolean
  models: number
  costShare: number
  description: string
}

export interface Model {
  id: string
  name: string
  providerId: string
  category: Category
  categories: Category[]
  description: string
  contextWindow: number
  maxOutput: number
  inputPrice: number // USD per 1M tokens (customer price)
  outputPrice: number
  baseInput: number // provider cost per 1M
  baseOutput: number
  availability: Availability
  latency: number // ms p50
  throughput: number // tokens/sec
  capabilities: string[]
  released: string
  featured?: boolean
  popularity: number
}

// ---------- providers ----------
export const providers: Provider[] = [
  { id: "openai", name: "OpenAI", short: "OA", color: "#10a37f", region: "US-East", status: "operational", uptime: 99.97, latencyP50: 410, latencyP95: 1180, errorRate: 0.12, circuit: "closed", enabled: true, models: 4, costShare: 34, description: "General-purpose chat, reasoning and multimodal models with broad tool support." },
  { id: "anthropic", name: "Anthropic", short: "AN", color: "#c96442", region: "US-West", status: "operational", uptime: 99.95, latencyP50: 520, latencyP95: 1320, errorRate: 0.18, circuit: "closed", enabled: true, models: 3, costShare: 28, description: "Long-context assistants focused on reliability, coding and careful reasoning." },
  { id: "google", name: "Google", short: "GG", color: "#4285f4", region: "Global", status: "degraded", uptime: 99.71, latencyP50: 690, latencyP95: 2210, errorRate: 1.42, circuit: "half-open", enabled: true, models: 3, costShare: 17, description: "Multimodal models with very large context windows and native vision." },
  { id: "mistral", name: "Mistral AI", short: "MI", color: "#ff7000", region: "EU-West", status: "operational", uptime: 99.92, latencyP50: 300, latencyP95: 840, errorRate: 0.21, circuit: "closed", enabled: true, models: 3, costShare: 9, description: "Efficient open-weight and commercial models hosted in the EU." },
  { id: "meta", name: "Meta Llama", short: "ML", color: "#0866ff", region: "US-East", status: "operational", uptime: 99.88, latencyP50: 260, latencyP95: 780, errorRate: 0.33, circuit: "closed", enabled: true, models: 2, costShare: 6, description: "Open-weight Llama family served on dedicated inference partners." },
  { id: "cohere", name: "Cohere", short: "CO", color: "#39594d", region: "CA-Central", status: "maintenance", uptime: 99.6, latencyP50: 380, latencyP95: 990, errorRate: 0.4, circuit: "closed", enabled: true, models: 2, costShare: 3, description: "Enterprise retrieval, embeddings and rerank models." },
  { id: "deepseek", name: "DeepSeek", short: "DS", color: "#4d6bfe", region: "APAC", status: "outage", uptime: 97.84, latencyP50: 1240, latencyP95: 4800, errorRate: 9.6, circuit: "open", enabled: false, models: 2, costShare: 3, description: "Cost-efficient reasoning and code models." },
]
export const providerById = (id: string) => providers.find((p) => p.id === id)!

// ---------- models ----------
export const models: Model[] = [
  { id: "gpt-4o", name: "GPT-4o", providerId: "openai", category: "Chat", categories: ["Chat", "Vision", "Audio"], description: "Flagship multimodal model for fast, high-quality chat, vision and tool use.", contextWindow: 128000, maxOutput: 16384, inputPrice: 2.75, outputPrice: 11.0, baseInput: 2.5, baseOutput: 10, availability: "available", latency: 420, throughput: 92, capabilities: ["Function calling", "JSON mode", "Vision", "Streaming"], released: "2024-05-13", featured: true, popularity: 98 },
  { id: "gpt-4o-mini", name: "GPT-4o mini", providerId: "openai", category: "Chat", categories: ["Chat", "Vision"], description: "Small, affordable model for high-volume, latency-sensitive workloads.", contextWindow: 128000, maxOutput: 16384, inputPrice: 0.17, outputPrice: 0.66, baseInput: 0.15, baseOutput: 0.6, availability: "available", latency: 280, throughput: 140, capabilities: ["Function calling", "JSON mode", "Vision", "Streaming"], released: "2024-07-18", popularity: 95 },
  { id: "o3-mini", name: "o3-mini", providerId: "openai", category: "Reasoning", categories: ["Reasoning", "Code"], description: "Reasoning model tuned for math, science and multi-step coding tasks.", contextWindow: 200000, maxOutput: 100000, inputPrice: 1.21, outputPrice: 4.84, baseInput: 1.1, baseOutput: 4.4, availability: "available", latency: 1900, throughput: 64, capabilities: ["Reasoning effort", "Function calling", "Structured output"], released: "2025-01-31", popularity: 81 },
  { id: "text-embedding-3-large", name: "Embedding 3 Large", providerId: "openai", category: "Embeddings", categories: ["Embeddings"], description: "High-dimensional embeddings for semantic search and retrieval.", contextWindow: 8191, maxOutput: 0, inputPrice: 0.14, outputPrice: 0, baseInput: 0.13, baseOutput: 0, availability: "available", latency: 90, throughput: 0, capabilities: ["3072 dimensions", "Batch"], released: "2024-01-25", popularity: 72 },
  { id: "claude-sonnet", name: "Claude Sonnet", providerId: "anthropic", category: "Chat", categories: ["Chat", "Code", "Vision"], description: "Balanced intelligence and speed with excellent coding and agentic tool use.", contextWindow: 200000, maxOutput: 64000, inputPrice: 3.3, outputPrice: 16.5, baseInput: 3, baseOutput: 15, availability: "available", latency: 540, throughput: 78, capabilities: ["Tool use", "Vision", "Prompt caching", "Streaming"], released: "2025-05-22", featured: true, popularity: 97 },
  { id: "claude-haiku", name: "Claude Haiku", providerId: "anthropic", category: "Chat", categories: ["Chat", "Code"], description: "Fastest Claude model for real-time assistants and sub-agent tasks.", contextWindow: 200000, maxOutput: 8192, inputPrice: 1.1, outputPrice: 5.5, baseInput: 1, baseOutput: 5, availability: "available", latency: 310, throughput: 120, capabilities: ["Tool use", "Vision", "Streaming"], released: "2024-11-04", popularity: 86 },
  { id: "claude-opus", name: "Claude Opus", providerId: "anthropic", category: "Reasoning", categories: ["Reasoning", "Code", "Vision"], description: "Most capable Claude model for complex analysis, research and long-horizon agents.", contextWindow: 200000, maxOutput: 32000, inputPrice: 16.5, outputPrice: 82.5, baseInput: 15, baseOutput: 75, availability: "limited", latency: 980, throughput: 42, capabilities: ["Extended thinking", "Tool use", "Vision"], released: "2025-05-22", popularity: 84 },
  { id: "gemini-pro", name: "Gemini Pro", providerId: "google", category: "Reasoning", categories: ["Reasoning", "Vision", "Audio"], description: "Natively multimodal model with a million-token context window.", contextWindow: 1000000, maxOutput: 65536, inputPrice: 1.38, outputPrice: 11.0, baseInput: 1.25, baseOutput: 10, availability: "available", latency: 760, throughput: 88, capabilities: ["1M context", "Vision", "Audio input", "Grounding"], released: "2025-03-25", featured: true, popularity: 90 },
  { id: "gemini-flash", name: "Gemini Flash", providerId: "google", category: "Chat", categories: ["Chat", "Vision"], description: "Fast, low-cost multimodal model for everyday tasks at scale.", contextWindow: 1000000, maxOutput: 8192, inputPrice: 0.33, outputPrice: 2.75, baseInput: 0.3, baseOutput: 2.5, availability: "available", latency: 340, throughput: 170, capabilities: ["1M context", "Vision", "Streaming"], released: "2025-04-17", popularity: 88 },
  { id: "imagen", name: "Imagen", providerId: "google", category: "Image", categories: ["Image"], description: "Photorealistic text-to-image generation with strong prompt adherence.", contextWindow: 480, maxOutput: 0, inputPrice: 0.04, outputPrice: 0, baseInput: 0.035, baseOutput: 0, availability: "preview", latency: 5200, throughput: 0, capabilities: ["Text to image", "Upscaling"], released: "2025-02-06", popularity: 61 },
  { id: "mistral-large", name: "Mistral Large", providerId: "mistral", category: "Chat", categories: ["Chat", "Code"], description: "Top-tier multilingual reasoning with native function calling, hosted in the EU.", contextWindow: 128000, maxOutput: 8192, inputPrice: 2.2, outputPrice: 6.6, baseInput: 2, baseOutput: 6, availability: "available", latency: 380, throughput: 84, capabilities: ["Function calling", "JSON mode", "Multilingual"], released: "2024-11-18", popularity: 74 },
  { id: "codestral", name: "Codestral", providerId: "mistral", category: "Code", categories: ["Code"], description: "Code-specialised model with fill-in-the-middle across 80+ languages.", contextWindow: 256000, maxOutput: 8192, inputPrice: 0.33, outputPrice: 0.99, baseInput: 0.3, baseOutput: 0.9, availability: "available", latency: 220, throughput: 150, capabilities: ["Fill-in-the-middle", "80+ languages"], released: "2025-01-13", popularity: 77 },
  { id: "pixtral", name: "Pixtral Large", providerId: "mistral", category: "Vision", categories: ["Vision", "Chat"], description: "Frontier-class multimodal model for document and chart understanding.", contextWindow: 128000, maxOutput: 8192, inputPrice: 2.2, outputPrice: 6.6, baseInput: 2, baseOutput: 6, availability: "preview", latency: 610, throughput: 60, capabilities: ["Vision", "OCR", "Chart reading"], released: "2024-11-18", popularity: 58 },
  { id: "llama-70b", name: "Llama 70B Instruct", providerId: "meta", category: "Chat", categories: ["Chat", "Code"], description: "Open-weight instruction model with strong reasoning at low cost.", contextWindow: 128000, maxOutput: 4096, inputPrice: 0.65, outputPrice: 0.83, baseInput: 0.59, baseOutput: 0.75, availability: "available", latency: 240, throughput: 210, capabilities: ["Open weights", "Function calling", "Streaming"], released: "2024-12-06", popularity: 83 },
  { id: "llama-8b", name: "Llama 8B Instruct", providerId: "meta", category: "Chat", categories: ["Chat"], description: "Lightweight open model for classification, routing and extraction.", contextWindow: 128000, maxOutput: 4096, inputPrice: 0.06, outputPrice: 0.09, baseInput: 0.05, baseOutput: 0.08, availability: "available", latency: 120, throughput: 480, capabilities: ["Open weights", "Streaming"], released: "2024-07-23", popularity: 69 },
  { id: "command-r-plus", name: "Command R+", providerId: "cohere", category: "Chat", categories: ["Chat"], description: "Retrieval-augmented generation model with grounded citations.", contextWindow: 128000, maxOutput: 4096, inputPrice: 2.75, outputPrice: 11.0, baseInput: 2.5, baseOutput: 10, availability: "limited", latency: 450, throughput: 70, capabilities: ["RAG", "Citations", "Tool use"], released: "2024-08-30", popularity: 55 },
  { id: "embed-v3", name: "Embed v3", providerId: "cohere", category: "Embeddings", categories: ["Embeddings"], description: "Multilingual embeddings optimised for search quality and compression.", contextWindow: 512, maxOutput: 0, inputPrice: 0.11, outputPrice: 0, baseInput: 0.1, baseOutput: 0, availability: "available", latency: 70, throughput: 0, capabilities: ["100+ languages", "int8 compression"], released: "2023-11-02", popularity: 52 },
  { id: "deepseek-r1", name: "DeepSeek R1", providerId: "deepseek", category: "Reasoning", categories: ["Reasoning", "Code"], description: "Open reasoning model with visible chain-of-thought at a fraction of the cost.", contextWindow: 64000, maxOutput: 8192, inputPrice: 0.6, outputPrice: 2.41, baseInput: 0.55, baseOutput: 2.19, availability: "unavailable", latency: 2400, throughput: 38, capabilities: ["Reasoning", "Open weights"], released: "2025-01-20", popularity: 79 },
  { id: "deepseek-coder", name: "DeepSeek Coder", providerId: "deepseek", category: "Code", categories: ["Code"], description: "Code generation and completion model trained on 2T tokens.", contextWindow: 128000, maxOutput: 8192, inputPrice: 0.15, outputPrice: 0.3, baseInput: 0.14, baseOutput: 0.28, availability: "unavailable", latency: 900, throughput: 90, capabilities: ["Fill-in-the-middle", "Repo context"], released: "2024-06-17", popularity: 63 },
]
export const modelById = (id: string) => models.find((m) => m.id === id)
export const categories: Category[] = ["Chat", "Reasoning", "Code", "Vision", "Embeddings", "Image", "Audio"]

// ---------- organizations / user ----------
export interface Org {
  id: string
  name: string
  slug: string
  plan: "Starter" | "Growth" | "Enterprise"
  members: number
  balance: number
  monthlySpend: number
  status: "active" | "suspended" | "trial"
  country: string
  created: string
  owner: string
}

export const currentUser = { name: "Ava Mitchell", email: "ava@northwind.ai", role: "Owner" }

export const orgs: Org[] = [
  { id: "org_northwind", name: "Northwind Labs", slug: "northwind", plan: "Growth", members: 14, balance: 2480.55, monthlySpend: 3912.4, status: "active", country: "United States", created: isoDaysAgo(410), owner: "Ava Mitchell" },
  { id: "org_helix", name: "Helix Health", slug: "helix", plan: "Enterprise", members: 62, balance: 18240.1, monthlySpend: 21480.77, status: "active", country: "United Kingdom", created: isoDaysAgo(620), owner: "Noah Patel" },
  { id: "org_quanta", name: "Quanta Retail", slug: "quanta", plan: "Growth", members: 23, balance: 640.0, monthlySpend: 5120.12, status: "active", country: "Germany", created: isoDaysAgo(300), owner: "Lena Fischer" },
  { id: "org_orbit", name: "Orbit Studio", slug: "orbit", plan: "Starter", members: 4, balance: 32.9, monthlySpend: 188.3, status: "trial", country: "Canada", created: isoDaysAgo(12), owner: "Mason Lee" },
  { id: "org_atlas", name: "Atlas Legal", slug: "atlas", plan: "Enterprise", members: 41, balance: 9420.0, monthlySpend: 12804.5, status: "active", country: "United States", created: isoDaysAgo(540), owner: "Sofia Romero" },
  { id: "org_kite", name: "Kite Mobility", slug: "kite", plan: "Growth", members: 18, balance: -42.18, monthlySpend: 2840.0, status: "suspended", country: "India", created: isoDaysAgo(210), owner: "Arjun Rao" },
  { id: "org_lumen", name: "Lumen Education", slug: "lumen", plan: "Starter", members: 7, balance: 210.44, monthlySpend: 402.6, status: "active", country: "Australia", created: isoDaysAgo(95), owner: "Chloe Nguyen" },
  { id: "org_ember", name: "Ember Finance", slug: "ember", plan: "Enterprise", members: 88, balance: 31200.0, monthlySpend: 28940.3, status: "active", country: "Singapore", created: isoDaysAgo(720), owner: "Wei Chen" },
]

export const members = [
  { name: "Ava Mitchell", email: "ava@northwind.ai", role: "Owner", lastActive: isoDaysAgo(0, 1) },
  { name: "Daniel Brooks", email: "daniel@northwind.ai", role: "Admin", lastActive: isoDaysAgo(0, 5) },
  { name: "Priya Shah", email: "priya@northwind.ai", role: "Developer", lastActive: isoDaysAgo(1) },
  { name: "Leo Martins", email: "leo@northwind.ai", role: "Developer", lastActive: isoDaysAgo(2) },
  { name: "Hana Kim", email: "hana@northwind.ai", role: "Billing", lastActive: isoDaysAgo(6) },
  { name: "Omar Haddad", email: "omar@northwind.ai", role: "Viewer", lastActive: isoDaysAgo(14) },
]

// ---------- usage time series (last 30 days) ----------
export const usageDaily = Array.from({ length: 30 }, (_, i) => {
  const d = 29 - i
  const weekday = new Date(NOW - d * DAY).getUTCDay()
  const weekend = weekday === 0 || weekday === 6 ? 0.62 : 1
  const trend = 1 + i * 0.018
  const requests = Math.round(between(38000, 46000) * weekend * trend)
  const tokensIn = Math.round(requests * between(900, 1100))
  const tokensOut = Math.round(requests * between(280, 360))
  const cost = +(tokensIn / 1e6 * 1.9 + tokensOut / 1e6 * 7.4).toFixed(2)
  return {
    date: dayLabel(d),
    requests,
    tokensIn,
    tokensOut,
    cost,
    errors: Math.round(requests * between(0.002, 0.009)),
    latency: Math.round(between(420, 610)),
  }
})

export const usageByModel = [
  { model: "Claude Sonnet", requests: 412_840, tokens: 512_400_000, cost: 1420.3 },
  { model: "GPT-4o", requests: 368_220, tokens: 401_900_000, cost: 1104.85 },
  { model: "Gemini Flash", requests: 298_410, tokens: 352_100_000, cost: 214.6 },
  { model: "GPT-4o mini", requests: 254_900, tokens: 288_700_000, cost: 92.4 },
  { model: "Llama 70B Instruct", requests: 120_330, tokens: 141_200_000, cost: 104.1 },
  { model: "Codestral", requests: 88_120, tokens: 96_400_000, cost: 41.7 },
]

export const usageByProvider = [
  { name: "Anthropic", value: 1420.3 + 312.2 },
  { name: "OpenAI", value: 1104.85 + 92.4 + 48.2 },
  { name: "Google", value: 214.6 + 120.4 },
  { name: "Meta Llama", value: 104.1 },
  { name: "Mistral AI", value: 41.7 + 22.1 },
]

// ---------- request logs ----------
export type LogStatus = 200 | 400 | 401 | 429 | 500 | 503
export interface RequestLog {
  id: string
  time: string
  model: string
  providerId: string
  status: LogStatus
  latency: number
  tokensIn: number
  tokensOut: number
  cost: number
  keyName: string
  endpoint: string
}
const logModels = ["gpt-4o", "claude-sonnet", "gemini-flash", "gpt-4o-mini", "llama-70b", "codestral", "claude-haiku", "mistral-large"]
const statuses: LogStatus[] = [200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 429, 400, 500, 503, 401]
const keyNames = ["production-api", "staging", "analytics-worker", "support-bot"]
export const requestLogs: RequestLog[] = Array.from({ length: 140 }, (_, i) => {
  const m = modelById(pick(logModels))!
  const status = pick(statuses)
  const tokensIn = status === 200 ? int(120, 6200) : int(0, 400)
  const tokensOut = status === 200 ? int(40, 1800) : 0
  return {
    id: `req_${(0x7a1f20 + i * 7919).toString(16)}${int(100, 999)}`,
    time: new Date(NOW - i * int(40, 420) * 1000 - i * 60_000).toISOString(),
    model: m.id,
    providerId: m.providerId,
    status,
    latency: status === 200 ? int(Math.round(m.latency * 0.6), Math.round(m.latency * 2.2)) : int(40, 9000),
    tokensIn,
    tokensOut,
    cost: +((tokensIn * m.inputPrice + tokensOut * m.outputPrice) / 1e6).toFixed(5),
    keyName: pick(keyNames),
    endpoint: m.category === "Embeddings" ? "/v1/embeddings" : "/v1/chat/completions",
  }
})

// ---------- API keys ----------
export interface ApiKey {
  id: string
  name: string
  prefix: string
  created: string
  lastUsed: string | null
  status: "active" | "revoked"
  scopes: string[]
  monthlyLimit: number | null
  spend: number
  environment: "production" | "staging" | "development"
}
export const apiKeys: ApiKey[] = [
  { id: "key_1", name: "production-api", prefix: "pfx_live_8Hq2", created: isoDaysAgo(180), lastUsed: isoDaysAgo(0, 0), status: "active", scopes: ["chat", "embeddings"], monthlyLimit: 3000, spend: 2210.4, environment: "production" },
  { id: "key_2", name: "staging", prefix: "pfx_test_Lm9x", created: isoDaysAgo(120), lastUsed: isoDaysAgo(0, 3), status: "active", scopes: ["chat"], monthlyLimit: 300, spend: 118.2, environment: "staging" },
  { id: "key_3", name: "analytics-worker", prefix: "pfx_live_Tz4c", created: isoDaysAgo(64), lastUsed: isoDaysAgo(1), status: "active", scopes: ["embeddings"], monthlyLimit: null, spend: 412.75, environment: "production" },
  { id: "key_4", name: "support-bot", prefix: "pfx_live_Qa7r", created: isoDaysAgo(40), lastUsed: isoDaysAgo(0, 1), status: "active", scopes: ["chat"], monthlyLimit: 800, spend: 640.1, environment: "production" },
  { id: "key_5", name: "hackathon-2025", prefix: "pfx_test_Vb1n", created: isoDaysAgo(300), lastUsed: isoDaysAgo(210), status: "revoked", scopes: ["chat", "images"], monthlyLimit: 50, spend: 0, environment: "development" },
]

// ---------- wallet / transactions ----------
export interface Transaction {
  id: string
  date: string
  type: "top-up" | "usage" | "refund" | "credit" | "adjustment"
  description: string
  amount: number
  status: "completed" | "pending" | "failed"
  method?: string
}
export const transactions: Transaction[] = [
  { id: "txn_9021", date: isoDaysAgo(0, 2), type: "usage", description: "Daily usage settlement", amount: -142.18, status: "completed" },
  { id: "txn_9020", date: isoDaysAgo(1, 1), type: "usage", description: "Daily usage settlement", amount: -131.6, status: "completed" },
  { id: "txn_9019", date: isoDaysAgo(2, 4), type: "top-up", description: "Wallet top-up", amount: 1000, status: "completed", method: "Visa •••• 4242" },
  { id: "txn_9018", date: isoDaysAgo(2, 1), type: "usage", description: "Daily usage settlement", amount: -127.92, status: "completed" },
  { id: "txn_9017", date: isoDaysAgo(3, 6), type: "credit", description: "Promotional credit — Growth plan", amount: 100, status: "completed" },
  { id: "txn_9016", date: isoDaysAgo(3, 1), type: "usage", description: "Daily usage settlement", amount: -119.4, status: "completed" },
  { id: "txn_9015", date: isoDaysAgo(5, 3), type: "refund", description: "Refund — provider outage (DeepSeek)", amount: 24.6, status: "completed" },
  { id: "txn_9014", date: isoDaysAgo(6, 2), type: "top-up", description: "Wallet top-up", amount: 500, status: "failed", method: "Mastercard •••• 8812" },
  { id: "txn_9013", date: isoDaysAgo(6, 1), type: "top-up", description: "Wallet top-up", amount: 500, status: "completed", method: "Visa •••• 4242" },
  { id: "txn_9012", date: isoDaysAgo(8, 1), type: "adjustment", description: "FX rounding adjustment", amount: -0.42, status: "completed" },
  { id: "txn_9011", date: isoDaysAgo(9, 5), type: "top-up", description: "Wallet top-up", amount: 2000, status: "completed", method: "Bank transfer" },
  { id: "txn_9010", date: isoDaysAgo(10, 0), type: "top-up", description: "Wallet top-up", amount: 250, status: "pending", method: "Bank transfer" },
]

export const paymentMethods = [
  { id: "pm_1", brand: "Visa", last4: "4242", expiry: "08/28", default: true },
  { id: "pm_2", brand: "Mastercard", last4: "8812", expiry: "02/27", default: false },
]

// ---------- invoices ----------
export interface Invoice {
  id: string
  number: string
  period: string
  issued: string
  due: string
  amount: number
  tax: number
  status: "paid" | "open" | "overdue" | "void"
  items: { description: string; quantity: string; amount: number }[]
}
const months = ["Nov 2026", "Oct 2026", "Sep 2026", "Aug 2026", "Jul 2026", "Jun 2026", "May 2026", "Apr 2026", "Mar 2026", "Feb 2026", "Jan 2026", "Dec 2025"]
export const invoices: Invoice[] = months.map((period, i) => {
  const amount = +(3900 - i * 210 + between(-180, 180)).toFixed(2)
  return {
    id: `inv_${i}`,
    number: `PFX-2026-${String(1180 - i).padStart(5, "0")}`,
    period,
    issued: isoDaysAgo(i * 30 + 1),
    due: isoDaysAgo(i * 30 - 14),
    amount,
    tax: +(amount * 0.08).toFixed(2),
    status: i === 0 ? "open" : i === 3 ? "overdue" : i === 11 ? "void" : "paid",
    items: [
      { description: "Claude Sonnet — tokens", quantity: `${int(180, 260)}M`, amount: +(amount * 0.36).toFixed(2) },
      { description: "GPT-4o — tokens", quantity: `${int(140, 210)}M`, amount: +(amount * 0.28).toFixed(2) },
      { description: "Gemini Flash — tokens", quantity: `${int(300, 420)}M`, amount: +(amount * 0.12).toFixed(2) },
      { description: "Other models", quantity: "—", amount: +(amount * 0.2).toFixed(2) },
      { description: "Platform fee (Growth)", quantity: "1", amount: +(amount * 0.04).toFixed(2) },
    ],
  }
})

// ---------- admin: pricing & markup ----------
export interface MarkupRule {
  id: string
  scope: "global" | "provider" | "model" | "plan"
  target: string
  markup: number // percent
  minMargin: number
  active: boolean
  updated: string
}
export const markupRules: MarkupRule[] = [
  { id: "mr_1", scope: "global", target: "All models", markup: 10, minMargin: 6, active: true, updated: isoDaysAgo(30) },
  { id: "mr_2", scope: "provider", target: "Anthropic", markup: 10, minMargin: 7, active: true, updated: isoDaysAgo(12) },
  { id: "mr_3", scope: "provider", target: "Meta Llama", markup: 12, minMargin: 8, active: true, updated: isoDaysAgo(8) },
  { id: "mr_4", scope: "model", target: "Claude Opus", markup: 10, minMargin: 8, active: true, updated: isoDaysAgo(4) },
  { id: "mr_5", scope: "plan", target: "Enterprise", markup: -3, minMargin: 4, active: true, updated: isoDaysAgo(60) },
  { id: "mr_6", scope: "model", target: "DeepSeek R1", markup: 9.5, minMargin: 5, active: false, updated: isoDaysAgo(2) },
]

export const exchangeRates = [
  { code: "EUR", name: "Euro", rate: 0.9214, change: -0.12, updated: isoDaysAgo(0, 1) },
  { code: "GBP", name: "British Pound", rate: 0.7862, change: 0.08, updated: isoDaysAgo(0, 1) },
  { code: "INR", name: "Indian Rupee", rate: 84.12, change: 0.31, updated: isoDaysAgo(0, 1) },
  { code: "SGD", name: "Singapore Dollar", rate: 1.3421, change: -0.04, updated: isoDaysAgo(0, 1) },
  { code: "JPY", name: "Japanese Yen", rate: 151.38, change: 0.55, updated: isoDaysAgo(0, 1) },
  { code: "AUD", name: "Australian Dollar", rate: 1.5102, change: -0.21, updated: isoDaysAgo(0, 1) },
]

// ---------- admin: margins & reports ----------
export const revenueMonthly = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].map((month, i) => {
  const revenue = Math.round(182000 + i * 21400 + between(-6000, 6000))
  const cost = Math.round(revenue * between(0.88, 0.905))
  return { month, revenue, cost, profit: revenue - cost, margin: +(((revenue - cost) / revenue) * 100).toFixed(1) }
})

export const marginByModel = models
  .filter((m) => m.availability !== "unavailable")
  .slice(0, 10)
  .map((m) => {
    const revenue = Math.round(between(4000, 62000))
    const cost = Math.round(revenue * (m.baseInput / m.inputPrice))
    return { model: m.name, provider: providerById(m.providerId).name, revenue, cost, profit: revenue - cost, margin: +(((revenue - cost) / revenue) * 100).toFixed(1), requests: int(40_000, 900_000) }
  })

export const marginByProvider = providers.map((p) => {
  const revenue = Math.round(p.costShare * 9200 + between(-3000, 3000))
  const cost = Math.round(revenue * between(0.88, 0.92))
  return { provider: p.name, revenue, cost, profit: revenue - cost, margin: +(((revenue - cost) / revenue) * 100).toFixed(1) }
})

export const marginByCustomer = orgs.map((o) => {
  const revenue = Math.round(o.monthlySpend)
  const cost = Math.round(revenue * (o.plan === "Enterprise" ? 0.925 : 0.9))
  return { customer: o.name, plan: o.plan, revenue, cost, profit: revenue - cost, margin: +(((revenue - cost) / revenue) * 100).toFixed(1) }
})

// ---------- admin: refunds & credits ----------
export interface RefundRequest {
  id: string
  org: string
  amount: number
  reason: string
  requested: string
  requester: string
  status: "pending" | "approved" | "rejected"
  transactionId: string
  model?: string
  notes?: string
}
export const refundRequests: RefundRequest[] = [
  { id: "rf_301", org: "Quanta Retail", amount: 182.4, reason: "Provider outage caused retried requests", requested: isoDaysAgo(0, 3), requester: "Lena Fischer", status: "pending", transactionId: "txn_7712", model: "DeepSeek R1", notes: "Outage window 02:10–03:40 UTC matches provider incident." },
  { id: "rf_300", org: "Helix Health", amount: 1240.0, reason: "Duplicate charge on top-up", requested: isoDaysAgo(1, 2), requester: "Noah Patel", status: "pending", transactionId: "txn_7698" },
  { id: "rf_299", org: "Orbit Studio", amount: 18.75, reason: "Unexpected usage from leaked test key", requested: isoDaysAgo(1, 8), requester: "Mason Lee", status: "pending", transactionId: "txn_7690" },
  { id: "rf_298", org: "Atlas Legal", amount: 96.1, reason: "Latency SLA breach — Gemini Pro", requested: isoDaysAgo(3), requester: "Sofia Romero", status: "approved", transactionId: "txn_7642", model: "Gemini Pro" },
  { id: "rf_297", org: "Kite Mobility", amount: 410.0, reason: "Requesting refund for unused balance", requested: isoDaysAgo(4), requester: "Arjun Rao", status: "rejected", transactionId: "txn_7621", notes: "Unused balance is non-refundable under Growth terms." },
  { id: "rf_296", org: "Ember Finance", amount: 2210.55, reason: "Incorrect markup applied on Enterprise plan", requested: isoDaysAgo(6), requester: "Wei Chen", status: "approved", transactionId: "txn_7588" },
  { id: "rf_295", org: "Lumen Education", amount: 12.3, reason: "Model returned empty responses", requested: isoDaysAgo(9), requester: "Chloe Nguyen", status: "approved", transactionId: "txn_7540", model: "Imagen" },
]

export const creditHistory = [
  { id: "cr_88", org: "Orbit Studio", amount: 50, reason: "Trial credit", issuedBy: "System", date: isoDaysAgo(12) },
  { id: "cr_87", org: "Helix Health", amount: 500, reason: "Enterprise onboarding credit", issuedBy: "M. Garcia", date: isoDaysAgo(18) },
  { id: "cr_86", org: "Northwind Labs", amount: 100, reason: "Promotional credit — Growth plan", issuedBy: "System", date: isoDaysAgo(3) },
  { id: "cr_85", org: "Atlas Legal", amount: 96.1, reason: "SLA credit", issuedBy: "J. Owens", date: isoDaysAgo(3) },
  { id: "cr_84", org: "Lumen Education", amount: 25, reason: "Goodwill credit", issuedBy: "J. Owens", date: isoDaysAgo(20) },
]

// ---------- admin: reconciliation ----------
export interface ReconRow {
  id: string
  date: string
  provider: string
  providerAmount: number
  ledgerAmount: number
  requests: number
  status: "matched" | "mismatch" | "pending" | "resolved"
  note?: string
}
export const reconciliation: ReconRow[] = Array.from({ length: 14 }, (_, i) => i).flatMap((d) =>
  providers.slice(0, 5).map((p, j) => {
    const providerAmount = +between(800, 9200).toFixed(2)
    const roll = rand()
    const status: ReconRow["status"] = d === 0 ? "pending" : roll > 0.9 ? "mismatch" : roll > 0.85 ? "resolved" : "matched"
    const delta = status === "mismatch" ? +between(-120, 160).toFixed(2) : status === "resolved" ? +between(-20, 20).toFixed(2) : 0
    return {
      id: `rc_${d}_${j}`,
      date: isoDaysAgo(d + 1),
      provider: p.name,
      providerAmount,
      ledgerAmount: +(providerAmount + delta).toFixed(2),
      requests: int(20_000, 180_000),
      status,
      note: status === "mismatch" ? pick(["Missing usage events in ledger", "Provider invoice includes cached tokens", "Duplicate batch import", "FX conversion drift"]) : status === "resolved" ? "Adjusted via manual journal entry" : undefined,
    }
  }),
)

// ---------- admin: audit log ----------
export interface AuditEvent {
  id: string
  time: string
  actor: string
  actorRole: string
  action: string
  target: string
  category: "billing" | "security" | "pricing" | "provider" | "organization" | "api-key"
  ip: string
  severity: "info" | "warning" | "critical"
}
const auditTemplates: Omit<AuditEvent, "id" | "time" | "ip">[] = [
  { actor: "Maria Garcia", actorRole: "Super admin", action: "Updated markup rule", target: "Anthropic · 10%", category: "pricing", severity: "info" },
  { actor: "James Owens", actorRole: "Finance", action: "Approved refund", target: "rf_298 · Atlas Legal", category: "billing", severity: "info" },
  { actor: "System", actorRole: "Automation", action: "Opened circuit breaker", target: "DeepSeek", category: "provider", severity: "critical" },
  { actor: "Maria Garcia", actorRole: "Super admin", action: "Suspended organization", target: "Kite Mobility", category: "organization", severity: "warning" },
  { actor: "Ava Mitchell", actorRole: "Org owner", action: "Created API key", target: "support-bot", category: "api-key", severity: "info" },
  { actor: "System", actorRole: "Automation", action: "Flagged reconciliation mismatch", target: "OpenAI · Nov 21", category: "billing", severity: "warning" },
  { actor: "Ravi Menon", actorRole: "Support", action: "Issued credit", target: "Helix Health · $500", category: "billing", severity: "info" },
  { actor: "Maria Garcia", actorRole: "Super admin", action: "Enabled kill switch", target: "DeepSeek R1", category: "provider", severity: "critical" },
  { actor: "Unknown", actorRole: "—", action: "Failed admin sign-in", target: "admin console", category: "security", severity: "warning" },
  { actor: "James Owens", actorRole: "Finance", action: "Updated exchange rate", target: "INR → 84.12", category: "pricing", severity: "info" },
  { actor: "Noah Patel", actorRole: "Org owner", action: "Revoked API key", target: "legacy-etl", category: "api-key", severity: "info" },
  { actor: "Maria Garcia", actorRole: "Super admin", action: "Changed plan", target: "Helix Health → Enterprise", category: "organization", severity: "info" },
]
export const auditLog: AuditEvent[] = Array.from({ length: 48 }, (_, i) => ({
  ...auditTemplates[i % auditTemplates.length],
  id: `ev_${5000 - i}`,
  time: new Date(NOW - i * int(1800, 14000) * 1000).toISOString(),
  ip: `${int(10, 220)}.${int(0, 255)}.${int(0, 255)}.${int(1, 254)}`,
}))
