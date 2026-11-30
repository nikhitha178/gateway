import Link from "next/link"
import { BarChart3, KeyRound, Sparkles } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { ThemeSegmented, ThemeToggle } from "@/components/shared/theme-toggle"
import { IconTile } from "@/components/shared/icon-tile"
import { HeroCards } from "@/components/marketing/hero-cards"
import { HeroDots, HeroRings } from "@/components/marketing/hero"

const points = [
  { icon: Sparkles, tone: "gold" as const, text: "Discover and compare models from every major provider" },
  { icon: KeyRound, tone: "navy" as const, text: "Call any model with one API key" },
  { icon: BarChart3, tone: "navy" as const, text: "Track usage, spend and wallet billing in one place" },
]

/**
 * Sign in / sign up / organization setup. Same visual language as the homepage:
 * light surfaces, dot texture, soft concentric rings and frosted model cards.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="home-headings relative grid app-zoom min-h-screen-app overflow-x-clip lg:grid-cols-[1fr_1.05fr]">
      <HeroDots />

      <div className="relative flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="hidden sm:inline-flex">
            <ThemeSegmented iconOnly className="ring-1 ring-border" />
          </span>
          <span className="sm:hidden">
            <ThemeToggle />
          </span>
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm animate-fade-up">{children}</div>
        </main>
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:justify-between">
          <span>© 2026 Peafox · Frontend demo</span>
          <Link href="/" className="hover:text-foreground">
            Back to home
          </Link>
        </footer>
      </div>

      <aside className="relative hidden flex-col justify-center gap-10 overflow-hidden border-l bg-surface/40 px-12 py-12 lg:flex">
        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#8a6418] uppercase ring-1 ring-gold/30 dark:text-gold">
            <Sparkles className="size-3.5 text-gold" strokeWidth={1.75} aria-hidden /> AI Model Marketplace
          </span>
          <h2 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] text-balance">
            Your AI workspace{" "}
            <span className="bg-gradient-to-r from-[#172B4D] via-[#6b5b3a] to-[#D6A94D] bg-clip-text text-transparent dark:from-[#e3e8f0] dark:via-[#d9c9a3] dark:to-[#E0B766]">starts here.</span>
          </h2>
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-[15px] text-foreground/80">
                <IconTile icon={p.icon} tone={p.tone} />
                {p.text}
              </li>
            ))}
          </ul>
        </div>

        {/* same fanned, frosted model cards as the homepage hero */}
        <div className="relative isolate">
          <HeroRings />
          <div className="relative px-2 py-4">
            <HeroCards />
          </div>
        </div>
      </aside>
    </div>
  )
}
