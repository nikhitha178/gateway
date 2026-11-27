import Link from "next/link"
import { ArrowRight, Cpu, KeyRound, Layers, LayoutGrid, Scale, Sparkles, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HeroCards } from "@/components/marketing/hero-cards"
import { ProviderStrip } from "@/components/marketing/sections"
import { ICON_STROKE, IconTile } from "@/components/shared/icon-tile"
import { models, providers } from "@/lib/mock-data"

const stats = [
  { icon: Cpu, label: `${models.length} AI Models` },
  { icon: Layers, label: `${providers.length} Providers` },
  { icon: Zap, label: "One Marketplace" },
]

const panelSteps = [
  { icon: LayoutGrid, title: "Browse by use case", text: "Chat, reasoning, code, vision, embeddings and more — filtered in a click." },
  { icon: Scale, title: "Compare before you choose", text: "Context windows and input/output token prices, side by side." },
  { icon: KeyRound, title: "Use any model with one key", text: "One API, one prepaid wallet, one place to track usage and spend." },
]

function Pill({ children, icon = true }: { children: React.ReactNode; icon?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#8a6418] uppercase ring-1 ring-gold/30 dark:text-gold">
      {icon && <Sparkles className="size-3.5 text-gold" strokeWidth={ICON_STROKE} aria-hidden />}
      {children}
    </span>
  )
}

/**
 * Light backdrop behind the model cards: soft concentric rings radiating from the cards,
 * a gentle glow, no hard shapes. Rings use the foreground colour at low opacity so they
 * read in both themes.
 */
function HeroRings() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -z-0 size-[880px] -translate-x-1/2 -translate-y-1/2">
      <div className="absolute inset-[22%] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--navy)_10%,transparent),transparent_70%)]" />
      <svg viewBox="0 0 880 880" className="absolute inset-0 h-full w-full text-foreground">
        {[120, 175, 230, 290, 350, 415].map((r, i) => (
          <circle key={r} cx="440" cy="440" r={r} fill="none" stroke="currentColor" strokeOpacity={0.09 - i * 0.012} strokeWidth="1" />
        ))}
      </svg>
    </div>
  )
}

/** Dotted texture on the left edge of the hero, fading towards the content. */
function HeroDots() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-[22vw] text-foreground [mask-image:linear-gradient(to_right,black,transparent)] lg:block">
      <defs>
        <pattern id="hero-dot-grid" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="currentColor" fillOpacity="0.16" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hero-dot-grid)" />
    </svg>
  )
}

/**
 * Homepage first screen — hero (copy + frosted model cards on soft rings), the "Try the
 * Peafox Marketplace" panel and, below it, the moving provider band.
 * Specific models appear only in the hero cards; the panel describes the marketplace itself.
 */
export function Hero() {
  return (
    <section className="relative overflow-x-clip pt-8 pb-6 sm:pt-10">
      <HeroDots />
      <div className="relative mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10">
        {/* --- hero: two columns --- */}
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-6">
          <div className="animate-fade-up text-center lg:text-left">
            <Pill>AI Model Marketplace</Pill>

            <h1 className="mt-5 text-[38px] leading-[1.06] font-extrabold tracking-[-0.03em] text-balance text-foreground sm:text-5xl lg:text-[54px]">
              The future of AI
              <br />
              <span className="bg-gradient-to-r from-[#172B4D] via-[#6b5b3a] to-[#D6A94D] bg-clip-text text-transparent dark:from-[#9db4e0] dark:via-[#c8b48a] dark:to-[#E0B766]">starts with choice.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-lg text-[17px] leading-relaxed text-foreground/80 lg:mx-0">
              Discover and access AI models for chat, reasoning, coding, vision, and more — all through one unified marketplace.
            </p>

            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild size="lg" className="h-11 w-full rounded-full bg-[#172B4D] px-6 text-[15px] font-semibold text-white hover:bg-[#1f3a66] sm:w-auto dark:bg-[#1f3a66] dark:text-white dark:hover:bg-[#274878] [&_svg]:!text-white">
                <Link href="/marketplace">
                  Explore Models <ArrowRight />
                </Link>
              </Button>
            </div>

            <ul className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm font-medium lg:justify-start">
              {stats.map((s) => (
                <li key={s.label} className="flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 ring-1 ring-border/70">
                  <s.icon className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />
                  {s.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="animate-fade-up [animation-delay:120ms]">
            <div className="relative isolate">
              <HeroRings />
              <div className="relative px-1 py-4 sm:px-4 sm:py-6">
                <HeroCards />
              </div>
            </div>
          </div>
        </div>

        {/* --- marketplace panel --- */}
        <div className="relative mt-8 animate-fade-up rounded-3xl border bg-surface/80 backdrop-blur [animation-delay:200ms]">
          <div className="grid grid-cols-1 items-center gap-6 p-5 sm:px-8 sm:py-6 lg:grid-cols-[1fr_1.1fr] lg:gap-12 [&>*]:min-w-0">
            <div className="text-center lg:text-left">
              <Pill icon={false}>Explore the Marketplace</Pill>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-balance text-[#172B4D] sm:text-[28px] dark:text-foreground">
                Try the <span className="text-gold">Peafox</span> Marketplace
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground lg:mx-0">One catalogue for every provider — find what fits your workload, then start building in minutes.</p>
              <div className="mt-5">
                <Button asChild size="sm" className="h-9 rounded-full bg-[#172B4D] px-5 font-semibold text-white hover:bg-[#1f3a66] dark:bg-[#1f3a66] dark:text-white [&_svg]:!text-white">
                  <Link href="/marketplace">
                    Open the marketplace <ArrowRight />
                  </Link>
                </Button>
              </div>
            </div>
            <ul className="grid gap-2.5" aria-label="How the marketplace helps">
              {panelSteps.map((p) => (
                <li key={p.title} className="flex items-start gap-3.5 rounded-2xl border bg-card px-4 py-3.5 shadow-soft">
                  <IconTile icon={p.icon} tone="gold" size="md" />
                  <div className="min-w-0">
                    <p className="font-semibold tracking-tight">{p.title}</p>
                    <p className="text-sm text-muted-foreground">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* --- moving provider band --- */}
        <div className="mt-8 animate-fade-up [animation-delay:260ms]">
          <ProviderStrip />
        </div>
      </div>
    </section>
  )
}
