import Link from "next/link"
import { ArrowRight, Braces, Coins, KeyRound, LayoutDashboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteNav } from "@/components/marketing/site-nav"
import { Hero } from "@/components/marketing/hero"
import { CodePreview } from "@/components/marketing/code-preview"
import { SiteFooter } from "@/components/marketing/site-footer"
import { CapabilitiesSection, CategoriesSection, PricingHighlights, Screen, SectionHeading } from "@/components/marketing/sections"
import { ToneIcon } from "@/components/shared/icon-tile"

const steps = [
  { n: "01", title: "Create your workspace", body: "Sign up and name your organization in a couple of minutes." },
  { n: "02", title: "Choose what fits", body: "Browse the marketplace by use case and compare token pricing before you commit." },
  { n: "03", title: "Call them with one key", body: "Create an API key, top up your wallet and track usage and spend as you go." },
]

const devPoints = [
  { icon: Braces, text: "One request format for every provider" },
  { icon: KeyRound, text: "A single API key for everything" },
  { icon: Coins, text: "Cost and tokens recorded for each request" },
]

export default function HomePage() {
  return (
    // On desktop the homepage renders at 90% scale (same look as 90% browser zoom) for a more compact layout.
    <div className="home-headings flex min-h-dvh flex-col overflow-x-hidden lg:[zoom:0.9]">
      <a href="#main" className="sr-only z-50 rounded-lg bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <SiteNav />
      <main id="main" className="flex-1">
        <Hero />

        <CategoriesSection />

        <CapabilitiesSection />

        {/* Developer integration */}
        <Screen id="developers">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">One endpoint, every provider.</h2>
              <p className="mt-4 text-lg text-muted-foreground">Change one string to switch providers — the request shape always stays the same.</p>
              <ul className="mt-8 space-y-3 text-[15px]">
                {devPoints.map((p) => (
                  <li key={p.text} className="flex items-center gap-3">
                    <ToneIcon icon={p.icon} tone="navy" />
                    {p.text}
                  </li>
                ))}
              </ul>
            </div>
            <CodePreview />
          </div>
        </Screen>

        {/* Usage & token pricing */}
        <Screen id="pricing">
          <SectionHeading title="Transparent token pricing." body="Clear per-token rates up front. Pay only for what you use, from a prepaid wallet." />
          <div className="mt-10">
            <PricingHighlights />
          </div>
          <div className="mt-8 text-center">
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/marketplace">
                Browse the marketplace <ArrowRight />
              </Link>
            </Button>
          </div>
        </Screen>

        {/* How it works + closing call to action share the last screen */}
        <Screen id="how-it-works">
          <SectionHeading title="From sign-up to first request in minutes." />
          <div className="relative mt-10">
            <div className="pointer-events-none absolute top-5 right-[16%] left-[16%] hidden h-px bg-border md:block" aria-hidden />
            <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
              {steps.map((s) => (
                <li key={s.n} className="relative text-center">
                  <span className="relative mx-auto grid size-10 place-items-center rounded-full border bg-background font-mono text-sm font-semibold text-navy shadow-soft">{s.n}</span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-14 rounded-[32px] bg-[#172B4D] px-6 py-14 text-center text-white sm:px-12 dark:border dark:bg-surface dark:text-foreground">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">Start building with Peafox.</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-white/70 text-balance dark:text-muted-foreground">Create a workspace and explore the demo — no sign-in required.</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 rounded-full bg-[#D6A94D] px-7 text-[15px] text-[#1D1D1F] hover:bg-[#D6A94D]/90 dark:bg-[#D6A94D] dark:text-[#1D1D1F] [&_svg]:!text-[#1D1D1F]">
                <Link href="/sign-up">
                  Get started <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-12 rounded-full px-7 text-[15px] text-white hover:bg-white/10 hover:text-white dark:text-foreground dark:hover:bg-elevated [&_svg]:!text-[#D6A94D]">
                <Link href="/dashboard">
                  <LayoutDashboard /> Open the demo dashboard
                </Link>
              </Button>
            </div>
          </div>
        </Screen>
      </main>
      <SiteFooter />
    </div>
  )
}
