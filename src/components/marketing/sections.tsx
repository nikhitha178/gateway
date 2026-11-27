import Link from "next/link"
import { ArrowRight, BarChart3, Braces, KeyRound, ListTree, type LucideIcon, ReceiptText, Scale, Sparkles, Wallet } from "lucide-react"
import { IconTile } from "@/components/shared/icon-tile"
import { Marquee } from "@/components/marketing/marquee"
import { categoryIcons } from "@/components/shared/category-icons"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { categories, models, providers, type Category } from "@/lib/mock-data"

/* ---------- page rhythm ----------
   One continuous page: every section shares the same background with no divider lines.
   Sections size to their content with a consistent, moderate vertical rhythm. */
export function Screen({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={"scroll-mt-16 py-14 sm:py-16 lg:py-20 " + (className ?? "")}>
      <div className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10">{children}</div>
    </section>
  )
}

/* ---------- shared section heading ---------- */
export function SectionHeading({ title, body, align = "center", action }: { title: string; body?: string; align?: "center" | "left"; action?: React.ReactNode }) {
  if (align === "left")
    return (
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-xl">
          <h2 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
          {body && <p className="mt-3 text-lg text-muted-foreground">{body}</p>}
        </div>
        {action}
      </div>
    )
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-[42px] sm:leading-[1.1]">{title}</h2>
      {body && <p className="mt-3 text-lg text-muted-foreground text-balance">{body}</p>}
    </div>
  )
}

/* ---------- provider showcase ---------- */
/** Logo-style strip of providers (sits under the hero showcase, like a "works with" row). */
export function ProviderStrip() {
  return (
    <div id="providers" className="relative scroll-mt-24 rounded-3xl border bg-surface/80 px-2 pt-5 pb-3">
      {/* label sits on the top border, flanked by short rules */}
      <p className="absolute -top-2.5 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-background px-3 text-[13px] font-medium whitespace-nowrap text-foreground/80">
        <span className="h-px w-6 bg-muted-foreground/40" aria-hidden />
        Leading AI providers. One destination.
        <span className="h-px w-6 bg-muted-foreground/40" aria-hidden />
      </p>
      <Marquee duration={34} gap="0.75rem" label="AI providers">
        {providers.map((p) => {
          const count = models.filter((m) => m.providerId === p.id).length
          return (
            <li key={p.id} className="shrink-0">
              <Link
                href="/marketplace"
                className="flex items-center gap-2.5 rounded-full border bg-card py-1.5 pr-5 pl-1.5 shadow-soft transition-colors hover:border-gold/50"
                title={`${count} ${count === 1 ? "model" : "models"} in the marketplace`}
              >
                <ProviderAvatar providerId={p.id} size="sm" className="size-7 rounded-full" />
                <span className="text-[15px] font-medium whitespace-nowrap">{p.name}</span>
              </Link>
            </li>
          )
        })}
      </Marquee>
    </div>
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
    <Screen id="categories">
      <SectionHeading title="Start from what you’re building." body="Pick a use case and see everything that fits." />
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Model categories">
        {categories.map((c, i) => {
          const meta = categoryMeta[c]
          const inCat = models.filter((m) => m.categories.includes(c))
          return (
            <li key={c} className={i === 0 ? "lg:col-span-2" : undefined}>
              <Link
                href="/marketplace"
                className="group flex h-full flex-col gap-3 rounded-3xl border bg-card p-5 shadow-soft transition-colors hover:border-gold/50"
              >
                <div className="flex items-center gap-3">
                  <IconTile icon={meta.icon} tone="gold" size="md" />
                  <div className="min-w-0">
                    <p className="font-semibold tracking-tight">{c}</p>
                    <p className="text-xs font-medium text-icon-gold">
                      {inCat.length} available
                    </p>
                  </div>
                  <ArrowRight className="ml-auto size-4 text-icon-navy opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </div>
                <p className="text-sm text-muted-foreground">{meta.body}</p>
              </Link>
            </li>
          )
        })}
      </ul>
    </Screen>
  )
}

/* ---------- product capabilities ---------- */
const capabilities: { icon: LucideIcon; title: string; body: string; tone: "gold" | "navy" }[] = [
  { icon: Sparkles, title: "Discover & compare", body: "Browse by category and provider, with context windows, capabilities and availability.", tone: "gold" },
  { icon: Braces, title: "One request format", body: "Chat, vision, function calling and embeddings through one consistent API.", tone: "gold" },
  { icon: KeyRound, title: "One API key", body: "Create keys for each environment, see what each one spends, and rotate or revoke them anytime.", tone: "navy" },
  { icon: Scale, title: "Transparent pricing", body: "Input and output token prices shown up front, before you choose.", tone: "navy" },
  { icon: BarChart3, title: "Usage & spend", body: "Requests, tokens and cost broken down by provider, with request-level logs.", tone: "navy" },
  { icon: ReceiptText, title: "Wallet billing", body: "A prepaid wallet with top-ups, credits, transaction history and monthly invoices.", tone: "navy" },
]

export function CapabilitiesSection() {
  return (
    <Screen id="capabilities">
        <SectionHeading title="Everything you need, in one place." body="Choose, call and understand what every request costs." />
        <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((c) => (
            <div key={c.title} className="flex gap-4">
              <IconTile icon={c.icon} tone={c.tone} size="md" />
              <div className="min-w-0">
                <dt className="font-semibold tracking-tight">{c.title}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{c.body}</dd>
              </div>
            </div>
          ))}
        </dl>
    </Screen>
  )
}

/* ---------- usage & pricing highlights ---------- */
/** Illustrative rates for the worked example (not tied to a named model). */
const EX = { inTokens: 1200, outTokens: 350, inRate: 2.75, outRate: 11 }

export function PricingHighlights() {
  const inCost = (EX.inTokens * EX.inRate) / 1e6
  const outCost = (EX.outTokens * EX.outRate) / 1e6
  const fmt = (n: number) => "$" + n.toFixed(5).replace(/0+$/, "")
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="min-w-0 rounded-3xl border bg-card p-6 shadow-soft sm:p-7">
        <h3 className="text-lg font-semibold tracking-tight">How token pricing works</h3>
        <p className="mt-1.5 text-sm text-muted-foreground">Every listing shows two rates, quoted in USD per 1M tokens.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-sm font-semibold">Input tokens</p>
            <p className="mt-1 text-sm text-muted-foreground">What you send — prompts, instructions and context.</p>
          </div>
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-sm font-semibold">Output tokens</p>
            <p className="mt-1 text-sm text-muted-foreground">What comes back — usually priced higher than input.</p>
          </div>
        </div>
        <div className="mt-5 rounded-2xl border border-dashed p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Example request</p>
          <dl className="mt-3 space-y-1.5 text-sm tabular">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{EX.inTokens.toLocaleString("en-US")} input tokens × ${EX.inRate.toFixed(2)} / 1M</dt>
              <dd>{fmt(inCost)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{EX.outTokens.toLocaleString("en-US")} output tokens × ${EX.outRate.toFixed(2)} / 1M</dt>
              <dd>{fmt(outCost)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t pt-1.5 font-semibold">
              <dt>Charged to your wallet</dt>
              <dd>{fmt(inCost + outCost)}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <article className="flex flex-1 flex-col gap-4 rounded-3xl bg-[#172B4D] p-7 text-white shadow-lift dark:border dark:bg-surface dark:text-foreground">
          <IconTile icon={Wallet} tone="solid" size="md" className="bg-white/10 dark:bg-icon-gold-bg" />
          <div>
            <h3 className="text-xl font-semibold tracking-tight">Pay as you go</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/70 dark:text-muted-foreground">Top up your prepaid wallet and pay only for the tokens you use. Every top-up, credit and charge appears in your transaction history and monthly invoices.</p>
          </div>
          <p className="mt-auto text-sm text-[#D6A94D]">No subscription · Pay per token</p>
        </article>
        <article className="flex items-center gap-4 rounded-3xl border bg-card p-6 shadow-soft">
          <IconTile icon={ListTree} tone="navy" size="md" />
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">Per-request cost</span> is visible for every call in your request logs.
          </p>
        </article>
      </div>
    </div>
  )
}
