import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Brain,
  Braces,
  Eye,
  Infinity as InfinityIcon,
  type LucideIcon,
  Radio,
  Wallet,
  Workflow,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { IconTile } from "@/components/shared/icon-tile"
import { categoryIcons } from "@/components/shared/category-icons"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { categories, models, providerById, providers, type Category } from "@/lib/mock-data"
import { tokens, usd } from "@/lib/format"

/* ---------- shared section heading ---------- */
export function SectionHeading({ eyebrow, title, body, align = "center", action }: { eyebrow: string; title: string; body?: string; align?: "center" | "left"; action?: React.ReactNode }) {
  if (align === "left")
    return (
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-icon-gold">{eyebrow}</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
          {body && <p className="mt-4 text-lg text-muted-foreground">{body}</p>}
        </div>
        {action}
      </div>
    )
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold text-icon-gold">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">{title}</h2>
      {body && <p className="mt-4 text-lg text-muted-foreground text-balance">{body}</p>}
    </div>
  )
}

/* ---------- popular providers ---------- */
export function ProvidersSection() {
  return (
    <section id="providers" className="scroll-mt-20 border-y bg-surface/60 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          align="left"
          eyebrow="Popular providers"
          title="Every leading provider. One integration."
          body="Health, uptime and model counts for every upstream provider in one view. Status shown here is simulated demo data."
          action={
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/marketplace">
                Explore models <ArrowRight />
              </Link>
            </Button>
          }
        />
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {providers.map((p) => (
            <li key={p.id}>
              <Link
                href="/marketplace"
                className="group flex h-full flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <ProviderAvatar providerId={p.id} />
                  <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {models.filter((m) => m.providerId === p.id).length} models · {p.uptime}%
                  </p>
                </div>
                <StatusBadge status={p.status} className="mt-auto" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------- model categories ---------- */
const categoryBody: Record<Category, string> = {
  Chat: "Assistants and conversational apps",
  Reasoning: "Multi-step analysis and planning",
  Code: "Generation, review and completion",
  Vision: "Images, documents and charts",
  Embeddings: "Search, retrieval and clustering",
  Image: "Text-to-image generation",
  Audio: "Speech input and voice",
}
const categoryMeta = Object.fromEntries(
  (Object.keys(categoryBody) as Category[]).map((c) => [c, { icon: categoryIcons[c], body: categoryBody[c] }]),
) as Record<Category, { icon: LucideIcon; body: string }>

export function CategoriesSection() {
  return (
    <section id="categories" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
      <SectionHeading eyebrow="Model categories" title="Start from what you’re building." body="Jump straight to the models that fit your use case." />
      <ul className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((c, i) => {
          const meta = categoryMeta[c]
          const count = models.filter((m) => m.categories.includes(c)).length
          return (
            <li key={c} className={i === 0 ? "col-span-2 sm:col-span-1 lg:col-span-2 lg:row-span-2" : undefined}>
              <Link
                href="/marketplace"
                className={
                  i === 0
                    ? "group relative flex h-full flex-col justify-between gap-8 overflow-hidden rounded-3xl bg-[#172B4D] p-6 text-white shadow-lift transition-transform hover:-translate-y-0.5 dark:border dark:bg-surface dark:text-foreground"
                    : "group flex h-full flex-col gap-5 rounded-3xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-lift"
                }
              >
                {i === 0 && <div className="pointer-events-none absolute -right-16 -bottom-16 size-56 rounded-full bg-[#D6A94D]/25 blur-3xl" aria-hidden />}
                <IconTile icon={meta.icon} tone={i === 0 ? "solid" : "gold"} size={i === 0 ? "lg" : "md"} className={i === 0 ? "bg-white/10 dark:bg-icon-gold-bg" : undefined} />
                <div className="relative">
                  <p className={i === 0 ? "text-2xl font-semibold tracking-tight" : "font-semibold tracking-tight"}>{c}</p>
                  <p className={i === 0 ? "mt-1.5 max-w-xs text-white/70 dark:text-muted-foreground" : "mt-1 text-sm text-muted-foreground"}>{meta.body}</p>
                  <p className={i === 0 ? "mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#D6A94D]" : "mt-3 text-xs font-medium text-icon-gold"}>
                    {count} models {i === 0 && <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />}
                  </p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ---------- AI capabilities bento ---------- */
const capabilities: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Braces, title: "Function calling & JSON", body: "Structured output and tool use across providers with one request format." },
  { icon: Eye, title: "Vision", body: "Send images and documents to any vision-capable model." },
  { icon: Radio, title: "Streaming", body: "Token streaming with server-sent events everywhere." },
  { icon: Brain, title: "Reasoning", body: "Extended thinking and reasoning-effort controls." },
  { icon: Boxes, title: "Embeddings", body: "Multilingual vectors for search and RAG pipelines." },
]

export function CapabilitiesSection() {
  const longest = [...models].sort((a, b) => b.contextWindow - a.contextWindow).slice(0, 4)
  return (
    <section id="capabilities" className="scroll-mt-20 bg-surface/60 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading eyebrow="AI capabilities" title="Every capability, one request format." body="Peafox normalises features across providers so switching models never means rewriting code." />
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {/* large tile */}
          <article className="flex flex-col gap-6 rounded-3xl border bg-card p-7 shadow-soft md:col-span-2 md:row-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <IconTile icon={InfinityIcon} tone="gold" size="lg" />
                <h3 className="mt-5 text-2xl font-semibold tracking-tight">Long context, compared</h3>
                <p className="mt-2 max-w-md text-muted-foreground">From 64K to a million tokens — see exactly how much each model can read before you pick.</p>
              </div>
            </div>
            <ul className="mt-auto space-y-3">
              {longest.map((m) => (
                <li key={m.id} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <ProviderAvatar providerId={m.providerId} size="sm" />
                    <span className="truncate font-medium">{m.name}</span>
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-surface">
                    <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.max(6, (m.contextWindow / longest[0].contextWindow) * 100)}%` }} />
                  </span>
                  <span className="w-12 text-right text-xs font-medium text-muted-foreground tabular">{tokens(m.contextWindow)}</span>
                </li>
              ))}
            </ul>
          </article>
          {capabilities.slice(0, 2).map((c) => (
            <CapabilityTile key={c.title} {...c} />
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {capabilities.slice(2).map((c) => (
            <CapabilityTile key={c.title} {...c} />
          ))}
        </div>
      </div>
    </section>
  )
}

function CapabilityTile({ icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <article className="group flex flex-col gap-4 rounded-3xl border bg-card p-6 shadow-soft transition-shadow hover:shadow-lift">
      <IconTile icon={icon} tone="gold" size="md" />
      <div>
        <h3 className="font-semibold tracking-tight">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </article>
  )
}

/* ---------- usage & pricing highlights ---------- */
const priceIds = ["gpt-4o-mini", "gemini-flash", "claude-sonnet", "gpt-4o", "llama-70b", "codestral"]

export function PricingHighlights() {
  const rows = priceIds.map((id) => models.find((m) => m.id === id)!).filter(Boolean)
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="min-w-0 overflow-hidden rounded-3xl border bg-card shadow-soft">
        <div className="flex items-center justify-between gap-3 border-b px-6 py-4">
          <h3 className="font-semibold tracking-tight">Example token rates</h3>
          <span className="text-xs text-muted-foreground">USD per 1M tokens</span>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="px-6 py-2.5 font-medium">Model</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Input</th>
                <th scope="col" className="px-6 py-2.5 text-right font-medium">Output</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-t transition-colors hover:bg-surface/60">
                  <td className="px-6 py-3">
                    <Link href={`/marketplace/${m.id}`} className="flex items-center gap-2.5 font-medium hover:underline">
                      <ProviderAvatar providerId={m.providerId} size="sm" />
                      <span className="truncate">{m.name}</span>
                      <span className="hidden text-xs font-normal text-muted-foreground sm:inline">{providerById(m.providerId).name}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-right tabular">{usd(m.inputPrice)}</td>
                  <td className="px-6 py-3 text-right font-medium tabular">{usd(m.outputPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <article className="flex flex-1 flex-col gap-4 rounded-3xl bg-[#172B4D] p-7 text-white shadow-lift dark:border dark:bg-surface dark:text-foreground">
          <IconTile icon={Wallet} tone="solid" size="md" className="bg-white/10 dark:bg-icon-gold-bg" />
          <div>
            <h3 className="text-xl font-semibold tracking-tight">Pay as you go</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/70 dark:text-muted-foreground">Top up your wallet and pay only for the tokens you use. Set auto-recharge and per-key budgets so spend never surprises you.</p>
          </div>
          <p className="mt-auto text-sm text-[#D6A94D]">No minimums · No seat fees on Starter</p>
        </article>
        <article className="flex items-center gap-4 rounded-3xl border bg-card p-6 shadow-soft">
          <IconTile icon={Workflow} tone="navy" size="md" />
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">Per-request cost</span> is returned in every response and visible in your request logs.
          </p>
        </article>
      </div>
    </div>
  )
}
