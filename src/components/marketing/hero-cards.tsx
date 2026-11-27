import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { modelById, providerById } from "@/lib/mock-data"
import { usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const cards = [
  { id: "gpt-4o", tag: "Popular", detail: "Multimodal model for advanced reasoning.", pos: "left" as const },
  { id: "claude-sonnet", tag: "Trending", detail: "Excellent performance for complex tasks.", pos: "center" as const },
  { id: "gemini-flash", tag: null, detail: "Fast and efficient multimodal model.", pos: "right" as const },
].map((c) => ({ ...c, model: modelById(c.id)! }))

/** Four-point sparkle used as a small gold accent. */
export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" fill="currentColor" />
    </svg>
  )
}

/**
 * Right side of the hero: three model cards fanned out (the centre one raised). The navy
 * curved backdrop and gold swooshes behind them are drawn by <HeroBackdrop /> in hero.tsx.
 */
export function HeroCards() {
  return (
    <div className="relative mx-auto w-full max-w-[580px]">
      <ul className="relative flex flex-col items-stretch gap-4 pt-4 sm:flex-row sm:items-center sm:justify-center sm:gap-0 sm:py-6" aria-label="Featured models">
        {cards.map(({ id, tag, detail, model, pos }) => (
          <li
            key={id}
            className={cn(
              "sm:w-[34%] sm:shrink-0",
              pos === "left" && "sm:z-0 sm:translate-y-3 sm:-rotate-6 sm:-mr-3",
              pos === "center" && "sm:z-10 sm:w-[38%] sm:-translate-y-2",
              pos === "right" && "sm:z-0 sm:translate-y-3 sm:rotate-6 sm:-ml-3",
            )}
          >
            <Link
              href={`/marketplace/${id}`}
              className={cn(
                "group flex h-full flex-col rounded-2xl border border-white/70 bg-card/75 p-4 shadow-[0_8px_32px_rgb(23_43_77/0.12)] backdrop-blur-md transition-transform hover:-translate-y-1 dark:border-white/10",
                pos === "center" && "sm:p-5",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <ProviderAvatar providerId={model.providerId} />
                {tag && (
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", tag === "Trending" ? "bg-gold-soft text-[#8a6418] ring-1 ring-gold/40 dark:text-gold" : "bg-success-soft text-success")}>{tag}</span>
                )}
              </div>
              <p className={cn("mt-3 font-display font-bold tracking-tight", pos === "center" ? "text-lg" : "text-base")}>{model.name}</p>
              <p className="text-sm text-muted-foreground">{providerById(model.providerId).name}</p>
              <p className="mt-2 text-[13px] leading-snug text-foreground/80">{detail}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <p className="text-sm">
                  <span className={cn("font-semibold tabular", pos === "center" ? "text-base" : "text-sm")}>{usd(model.inputPrice)}</span>
                  <span className="text-xs text-muted-foreground"> / 1M tokens</span>
                </p>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-icon-navy ring-1 ring-border transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="size-4 text-icon-navy" aria-hidden />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
