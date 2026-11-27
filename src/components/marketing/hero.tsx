import Link from "next/link"
import { ArrowRight, ShieldCheck, Sparkles, Wallet, KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HeroVisual } from "@/components/marketing/hero-visual"
import { ToneIcon } from "@/components/shared/icon-tile"
import { models, providers } from "@/lib/mock-data"

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* restrained backdrop: fine grid + one navy and one gold glow */}
      <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_15%,transparent_65%)]" aria-hidden />
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--navy)_14%,transparent),transparent_65%)]" aria-hidden />
      <div className="pointer-events-none absolute top-40 -right-40 size-[420px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_16%,transparent),transparent_70%)]" aria-hidden />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-24 lg:pb-28">
        <div className="animate-fade-up text-center lg:text-left">
          <Link
            href="/marketplace"
            className="inline-flex max-w-full items-center gap-2 rounded-full border bg-elevated py-1 pr-3 pl-1 text-xs font-medium shadow-soft transition-colors hover:bg-surface"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-icon-gold-bg px-2 py-0.5 text-icon-gold">
              <Sparkles className="size-3" strokeWidth={2} /> New
            </span>
            <span className="truncate">
              {models.length} models from {providers.length} providers
            </span>
            <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
          </Link>

          <h1 className="mt-6 text-[44px] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-[76px]">
            One platform.
            <br />
            <span className="relative inline-block text-navy">
              Every AI
              <svg viewBox="0 0 300 18" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-3 w-full text-gold" aria-hidden>
                <path d="M3 13 C 80 3, 200 3, 297 11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>{" "}
            possibility.
          </h1>

          <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground text-balance lg:mx-0 lg:text-xl">
            Discover models from every leading provider, route traffic with automatic fallbacks, and keep keys, usage and spend under control — in one calm, unified workspace.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
            <Button asChild size="lg" className="h-12 w-full rounded-full px-7 text-[15px] shadow-lift sm:w-auto">
              <Link href="/marketplace">
                <Sparkles className="text-gold" /> Browse All Models
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 w-full rounded-full px-7 text-[15px] sm:w-auto">
              <Link href="/sign-up">
                Get Started <ArrowRight />
              </Link>
            </Button>
          </div>

          <ul className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground lg:justify-start">
            <li className="flex items-center gap-1.5">
              <ToneIcon icon={ShieldCheck} tone="success" /> Guardrails &amp; audit trail
            </li>
            <li className="flex items-center gap-1.5">
              <ToneIcon icon={KeyRound} tone="navy" /> One key, every model
            </li>
            <li className="flex items-center gap-1.5">
              <ToneIcon icon={Wallet} tone="gold" /> Pay-as-you-go wallet
            </li>
          </ul>
        </div>

        <div className="animate-fade-up [animation-delay:150ms]">
          <HeroVisual />
        </div>
      </div>
    </section>
  )
}
