import Link from "next/link"
import { ArrowRight, Check, LayoutDashboard, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteNav } from "@/components/marketing/site-nav"
import { Hero } from "@/components/marketing/hero"
import { FeatureGrid } from "@/components/marketing/feature-grid"
import { CodePreview } from "@/components/marketing/code-preview"
import { SiteFooter } from "@/components/marketing/site-footer"
import { CapabilitiesSection, CategoriesSection, PricingHighlights, ProvidersSection, SectionHeading } from "@/components/marketing/sections"
import { GatewaySection } from "@/components/marketing/gateway-section"
import { ModelCard } from "@/components/shared/model-card"
import { ToneIcon } from "@/components/shared/icon-tile"
import { models, providers } from "@/lib/mock-data"

const featured = models.filter((m) => m.featured)

// Product facts from the demo catalogue — not production traffic claims.
const stats = [
  { value: String(models.length), label: "Models in the demo catalogue" },
  { value: String(providers.length), label: "Providers behind one API" },
  { value: "6", label: "Routing strategies" },
  { value: "4", label: "Budget scopes: org, team, key, model" },
]

const steps = [
  { n: "01", title: "Create your workspace", body: "Sign up, name your organization and invite your team in under two minutes." },
  { n: "02", title: "Pick your models", body: "Browse the marketplace, compare pricing and enable the models you need." },
  { n: "03", title: "Ship with one key", body: "Call every model through a single endpoint with routing, budgets and guardrails applied." },
]

const plans = [
  { name: "Starter", price: "Pay as you go", desc: "For prototypes and side projects.", points: ["All marketplace models", "2 API keys", "7-day request logs"] },
  { name: "Growth", price: "$49 / mo", desc: "For teams shipping to production.", points: ["Unlimited API keys", "Per-key budgets", "30-day logs & analytics"], highlight: true },
  { name: "Enterprise", price: "Custom", desc: "For regulated, high-volume workloads.", points: ["Volume pricing", "Data residency", "SSO & audit exports"] },
]

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      <a href="#main" className="sr-only z-50 rounded-lg bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <SiteNav />
      <main id="main" className="flex-1">
        <Hero />

        <ProvidersSection />

        {/* Featured models */}
        <section id="models" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <SectionHeading
            align="left"
            eyebrow="Featured AI models"
            title="Find the right model for every job."
            body="Transparent token pricing, context limits and availability — side by side."
            action={
              <Button asChild className="rounded-full">
                <Link href="/marketplace">
                  <Sparkles className="text-gold" /> Browse all models
                </Link>
              </Button>
            }
          />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((m) => (
              <ModelCard key={m.id} model={m} />
            ))}
          </div>
        </section>

        <GatewaySection />

        <CapabilitiesSection />

        <CategoriesSection />

        {/* Why Peafox + developer code */}
        <section id="why" className="scroll-mt-20 border-y bg-surface/60 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading eyebrow="Why choose Peafox" title="Everything AI infrastructure needs. Nothing it doesn’t." body="A calm, single place to choose models, control access and understand spend." />
            <div className="mt-16">
              <FeatureGrid />
            </div>
            <div className="mt-20 grid items-center gap-12 lg:grid-cols-2">
              <div>
                <p className="text-sm font-semibold text-icon-gold">For developers</p>
                <h3 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">One endpoint. Automatic fallbacks.</h3>
                <p className="mt-4 text-lg text-muted-foreground">
                  Swap models by changing a string. If a provider degrades, Peafox routes to your fallback list — and your logs show exactly what happened.
                </p>
                <ul className="mt-8 space-y-3 text-[15px]">
                  {["OpenAI-compatible request format", "Per-request cost and latency in every response", "Circuit breakers that protect your uptime"].map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success-soft text-success">
                        <Check className="size-3" />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <CodePreview />
            </div>
          </div>
        </section>

        {/* Stats band */}
        <section aria-label="Platform statistics">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-10 px-4 py-16 sm:px-6 md:grid-cols-4 md:divide-x">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse text-center">
                <dt className="mt-2 text-sm text-muted-foreground">{s.label}</dt>
                <dd className="text-4xl font-semibold tracking-tight text-navy tabular sm:text-5xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-t bg-surface/60 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading eyebrow="Usage & pricing" title="Simple plans. Transparent token rates." body="Top up your wallet and pay only for what you use." />
            <div className="mt-14">
              <PricingHighlights />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {plans.map((p) => (
                <div key={p.name} className={`relative flex flex-col rounded-3xl border bg-card p-7 shadow-soft ${p.highlight ? "border-gold/60 ring-1 ring-gold/40" : ""}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{p.name}</h3>
                    {p.highlight && <span className="rounded-full bg-icon-gold-bg px-2.5 py-0.5 text-xs font-medium text-icon-gold">Most popular</span>}
                  </div>
                  <p className="mt-4 text-3xl font-semibold tracking-tight">{p.price}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {p.points.map((x) => (
                      <li key={x} className="flex items-center gap-2">
                        <ToneIcon icon={Check} tone="success" /> {x}
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant={p.highlight ? "default" : "outline"} className="mt-8 rounded-full">
                    <Link href="/sign-up">Choose {p.name}</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <SectionHeading eyebrow="How it works" title="From sign-up to first request in minutes." />
          <div className="relative mt-14">
          <div className="pointer-events-none absolute top-5 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent md:block" aria-hidden />
          <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
            {steps.map((s) => (
              <li key={s.n} className="relative text-center">
                <span className="relative mx-auto grid size-10 place-items-center rounded-full border border-gold/50 bg-background font-mono text-sm font-semibold text-icon-gold shadow-soft">{s.n}</span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="relative overflow-hidden rounded-[32px] bg-[#172B4D] px-6 py-16 text-center text-white sm:px-12 dark:border dark:bg-surface dark:text-foreground">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden />
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[#D6A94D]/25 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-32 -left-24 size-72 rounded-full bg-white/10 blur-3xl" aria-hidden />
            <h2 className="relative mx-auto max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Bring every model under one roof.</h2>
            <p className="relative mx-auto mt-4 max-w-lg text-lg text-white/70 text-balance dark:text-muted-foreground">Create a free workspace and make your first request today.</p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 rounded-full bg-[#D6A94D] px-7 text-[15px] text-[#1D1D1F] hover:bg-[#D6A94D]/90 dark:bg-[#D6A94D] dark:text-[#1D1D1F]">
                <Link href="/sign-up">
                  Get started <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-12 rounded-full px-7 text-[15px] text-white hover:bg-white/10 hover:text-white dark:text-foreground dark:hover:bg-elevated">
                <Link href="/dashboard">
                  <LayoutDashboard /> Open the demo dashboard
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
