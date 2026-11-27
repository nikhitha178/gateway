"use client"

import * as React from "react"
import Link from "next/link"
import { Activity, ArrowLeft, ArrowRight, Calculator, Check, Gauge, Heart, Layers, Play, Server, Sparkles, Terminal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { SectionCard } from "@/components/shared/section-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { CopyButton } from "@/components/shared/copy-button"
import { LineTrend } from "@/components/charts/charts"
import { modelById, models, providerById } from "@/lib/mock-data"
import { filterFacts, totals, usageDaily } from "@/lib/analytics"
import { useAppState } from "@/providers/app-state"
import { compact, dateFmt, num, tokens, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const BASE_URL = "https://api.peafox.ai/v1"
const ENDPOINT = `${BASE_URL}/chat/completions`

/** Example requests through the Peafox gateway, addressed by the model's public alias. */
function snippets(id: string, embeddings: boolean) {
  if (embeddings)
    return {
      curl: `curl ${BASE_URL}/embeddings \\
  -H "Authorization: Bearer $PEAFOX_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "model": "${id}", "input": "The quick brown fox" }'`,
      python: `import os
from openai import OpenAI

client = OpenAI(base_url="${BASE_URL}", api_key=os.environ["PEAFOX_API_KEY"])
emb = client.embeddings.create(model="${id}", input="The quick brown fox")
print(len(emb.data[0].embedding))`,
      javascript: `const res = await fetch("${BASE_URL}/embeddings", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.PEAFOX_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ model: "${id}", input: "The quick brown fox" }),
})
const { data } = await res.json()`,
    }
  return {
    curl: `curl ${ENDPOINT} \\
  -H "Authorization: Bearer $PEAFOX_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${id}",
    "messages": [{ "role": "user", "content": "Hello, Peafox!" }]
  }'`,
    python: `import os
from openai import OpenAI

client = OpenAI(
    base_url="https://api.peafox.ai/v1",
    api_key=os.environ["PEAFOX_API_KEY"],
)

response = client.chat.completions.create(
    model="${id}",
    messages=[{"role": "user", "content": "Hello, Peafox!"}],
)
print(response.choices[0].message.content)`,
    javascript: `const res = await fetch("${ENDPOINT}", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.PEAFOX_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "${id}",
    messages: [{ role: "user", content: "Hello, Peafox!" }],
  }),
})
const data = await res.json()`,
  }
}

function Spec({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-surface p-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tracking-tight tabular">{value}</dd>
    </div>
  )
}

export function ModelDetail({ modelId }: { modelId: string }) {
  const model = modelById(modelId)!
  const provider = providerById(model.providerId)
  const [favourite, setFavourite] = React.useState(false)
  const [inputM, setInputM] = React.useState(50)
  const [outputM, setOutputM] = React.useState(10)
  const { deployments } = useAppState()
  const modelDeployments = deployments.items.filter((d) => d.modelId === model.id)
  const enabledDeployment = modelDeployments.find((d) => d.status === "enabled")
  const alias = enabledDeployment?.publicName ?? model.id
  const code = snippets(alias, model.category === "Embeddings")
  const mtd = React.useMemo(() => totals(filterFacts({ range: "mtd", modelId: model.id })), [model.id])
  const hasOutput = model.outputPrice > 0

  const estimate = inputM * model.inputPrice + (hasOutput ? outputM * model.outputPrice : 0)
  const similar = models
    .filter((m) => m.id !== model.id && m.categories.includes(model.category))
    .sort((a, b) => Number(b.providerId === model.providerId) - Number(a.providerId === model.providerId) || b.popularity - a.popularity)
    .slice(0, 4)
  const latencySeries = usageDaily.map((d) => ({ date: d.date, p50: Math.round((d.latency / 520) * model.latency), p95: Math.round(((d.latency / 520) * model.latency * provider.latencyP95) / provider.latencyP50) }))

  const useModel = async () => {
    try {
      await navigator.clipboard.writeText(alias)
    } catch {
      // ignore — demo only
    }
    if (enabledDeployment) toast.success(`${model.name} is ready to use`, { description: `Model alias “${alias}” copied to clipboard.` })
    else toast(`${model.name} isn’t deployed yet`, { description: "Model ID copied. Add a deployment under Models & Deployments to route traffic to it." })
  }

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-3 text-muted-foreground">
        <Link href="/marketplace"><ArrowLeft /> Marketplace</Link>
      </Button>

      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <ProviderAvatar providerId={model.providerId} size="lg" />
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{model.name}</h1>
              <StatusBadge status={model.availability} />
            </div>
            <p className="text-sm text-muted-foreground">
              by {provider.name} · <span className="font-mono">{model.id}</span>
            </p>
            <p className="max-w-2xl text-[15px] text-muted-foreground">{model.description}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="outline"
            aria-pressed={favourite}
            onClick={() => {
              setFavourite((f) => !f)
              toast(favourite ? "Removed from favourites" : "Added to favourites")
            }}
          >
            <Heart className={cn(favourite && "fill-danger text-danger")} /> {favourite ? "Saved" : "Save"}
          </Button>
          <Button onClick={useModel} disabled={model.availability === "unavailable"}>
            <Play /> Use this model
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Tabs defaultValue="overview" className="gap-6">
            <TabsList aria-label="Model details">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="api">API</TabsTrigger>
              <TabsTrigger value="performance">Performance</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <SectionCard title="Specifications" icon={Layers} tone="navy">
                <dl className="grid gap-3 sm:grid-cols-3">
                  <Spec label="Context window" value={`${tokens(model.contextWindow)} tokens`} />
                  <Spec label="Max output" value={model.maxOutput ? num(model.maxOutput) : "—"} />
                  <Spec label="Latency (p50)" value={`${num(model.latency)} ms`} />
                  <Spec label="Throughput" value={model.throughput ? `${model.throughput} tok/s` : "—"} />
                  <Spec label="Released" value={dateFmt(model.released)} />
                  <Spec label="Model type" value={model.category} />
                </dl>
              </SectionCard>
              <SectionCard title="Capabilities" icon={Sparkles} tone="gold">
                <ul className="grid gap-2 sm:grid-cols-2">
                  {model.capabilities.map((c) => (
                    <li key={c} className="flex items-center gap-2 text-sm">
                      <span className="grid size-5 place-items-center rounded-full bg-success-soft text-success"><Check className="size-3" /></span>
                      {c}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap gap-1.5 border-t pt-4">
                  {model.categories.map((c) => (
                    <span key={c} className="rounded-md bg-surface px-2 py-0.5 text-xs font-medium text-muted-foreground">{c}</span>
                  ))}
                </div>
              </SectionCard>
            </TabsContent>

            <TabsContent value="pricing" className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border bg-card p-5 shadow-soft">
                  <p className="text-sm text-muted-foreground">Input</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight tabular">{usd(model.inputPrice)}</p>
                  <p className="text-xs text-muted-foreground">per 1M tokens</p>
                </div>
                <div className="rounded-2xl border bg-card p-5 shadow-soft">
                  <p className="text-sm text-muted-foreground">Output</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight tabular">{hasOutput ? usd(model.outputPrice) : "—"}</p>
                  <p className="text-xs text-muted-foreground">{hasOutput ? "per 1M tokens" : "Not billed for this model"}</p>
                </div>
              </div>
              <SectionCard title="Cost estimator" icon={Calculator} tone="navy" description="Drag to model your monthly volume. Estimates only.">
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <Label htmlFor="est-in">Input tokens / month</Label>
                      <span className="font-medium tabular">{inputM}M</span>
                    </div>
                    <Slider id="est-in" aria-label="Input tokens per month in millions" min={1} max={1000} step={1} value={[inputM]} onValueChange={([v]) => setInputM(v)} />
                  </div>
                  {hasOutput && (
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <Label htmlFor="est-out">Output tokens / month</Label>
                        <span className="font-medium tabular">{outputM}M</span>
                      </div>
                      <Slider id="est-out" aria-label="Output tokens per month in millions" min={0} max={500} step={1} value={[outputM]} onValueChange={([v]) => setOutputM(v)} />
                    </div>
                  )}
                  <div className="flex items-end justify-between rounded-xl bg-navy-soft p-4">
                    <div>
                      <p className="text-sm text-navy">Estimated monthly cost</p>
                      <p className="text-xs text-muted-foreground">
                        {inputM}M × {usd(model.inputPrice)}{hasOutput && ` + ${outputM}M × ${usd(model.outputPrice)}`}
                      </p>
                    </div>
                    <p className="text-2xl font-semibold tracking-tight text-navy tabular" aria-live="polite">{usd(estimate)}</p>
                  </div>
                </div>
              </SectionCard>
            </TabsContent>

            <TabsContent value="api">
              <SectionCard
                title="Quick start"
                icon={Terminal}
                tone="navy"
                description={
                  <>
                    OpenAI-compatible request through the Peafox gateway using the alias <span className="font-mono text-foreground">{alias}</span>. Example only — demo keys can’t call real models.
                  </>
                }
              >
                <Tabs defaultValue="curl" className="gap-3">
                  <TabsList aria-label="Code language">
                    <TabsTrigger value="curl">cURL</TabsTrigger>
                    <TabsTrigger value="python">Python</TabsTrigger>
                    <TabsTrigger value="javascript">JavaScript</TabsTrigger>
                  </TabsList>
                  {(Object.keys(code) as (keyof typeof code)[]).map((lang) => (
                    <TabsContent key={lang} value={lang}>
                      <div className="relative rounded-xl bg-surface">
                        <CopyButton value={code[lang]} label="Snippet copied" className="absolute top-2 right-2" />
                        <pre className="relative overflow-x-auto p-4 pr-12 font-mono text-[13px] leading-relaxed"><code>{code[lang]}</code></pre>
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </SectionCard>
            </TabsContent>

            <TabsContent value="performance">
              <SectionCard title="Latency" icon={Gauge} tone="navy" description="Simulated p50 and p95, last 30 days (ms)">
                <LineTrend data={latencySeries} xKey="date" series={[{ key: "p50", label: "p50" }, { key: "p95", label: "p95" }]} format={(v) => `${compact(v)}`} label="Latency trend" />
                <dl className="mt-6 grid gap-3 sm:grid-cols-3">
                  <Spec label="Provider uptime (30d)" value={`${provider.uptime}%`} />
                  <Spec label="Error rate" value={`${provider.errorRate}%`} />
                  <Spec label="Circuit breaker" value={<StatusBadge status={provider.circuit === "closed" ? "closed" : provider.circuit}>{provider.circuit === "closed" ? "Healthy" : provider.circuit}</StatusBadge>} />
                </dl>
              </SectionCard>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="min-w-0 space-y-6">
          <SectionCard
            title="In your gateway"
            icon={Activity}
            tone={enabledDeployment ? "success" : "neutral"}
            action={
              <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
                <Link href="/models">
                  Deployments <ArrowRight />
                </Link>
              </Button>
            }
          >
            {modelDeployments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Not deployed. Add a deployment to route requests to this model.</p>
            ) : (
              <ul className="space-y-2">
                {modelDeployments.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate font-mono text-xs">{d.name}</span>
                    {d.status === "disabled" ? (
                      <StatusBadge tone="neutral">Disabled</StatusBadge>
                    ) : (
                      <StatusBadge tone={d.health === "healthy" ? "success" : d.health === "degraded" ? "warning" : "danger"}>{d.health === "healthy" ? "Healthy" : d.health === "degraded" ? "Degraded" : "Down"}</StatusBadge>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 border-t pt-4">
              <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Your usage · month to date</p>
              {mtd.requests === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No requests this month.</p>
              ) : (
                <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Requests</dt>
                    <dd className="font-semibold tabular">{compact(mtd.requests)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Tokens</dt>
                    <dd className="font-semibold tabular">{compact(mtd.tokens)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Spend</dt>
                    <dd className="font-semibold tabular">{usd(mtd.cost)}</dd>
                  </div>
                </dl>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Provider" icon={Server} tone="navy">
            <div className="flex items-center gap-3">
              <ProviderAvatar providerId={provider.id} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{provider.name}</p>
                <p className="text-xs text-muted-foreground">{provider.region}</p>
              </div>
              <StatusBadge status={provider.status} />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{provider.description}</p>
            <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
              {[
                ["Uptime", `${provider.uptime}%`],
                ["Latency p50 / p95", `${provider.latencyP50} / ${provider.latencyP95} ms`],
                ["Models on Peafox", provider.models],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium tabular">{v}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>

          <SectionCard title="Related models" icon={Sparkles} tone="gold">
            {similar.length === 0 ? (
              <p className="text-sm text-muted-foreground">No related models yet.</p>
            ) : (
              <ul className="-my-2 divide-y">
                {similar.map((m) => (
                  <li key={m.id}>
                    <Link href={`/marketplace/${m.id}`} className="flex items-center gap-3 rounded-lg py-2.5 hover:text-navy">
                      <ProviderAvatar providerId={m.providerId} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{m.name}</span>
                        <span className="block text-xs text-muted-foreground">{providerById(m.providerId).name}</span>
                      </span>
                      <span className="text-xs text-muted-foreground tabular">{usd(m.inputPrice)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <div className="flex items-center gap-2 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
            <Server className="size-4 shrink-0" /> Add this model to a routing configuration to give it automatic fallbacks.
          </div>
        </aside>
      </div>
    </div>
  )
}
