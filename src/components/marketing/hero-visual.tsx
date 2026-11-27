import { Activity, Check, Route, Search, Sparkles, Zap } from "lucide-react"
import { LogoMark } from "@/components/brand/logo"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { IconTile } from "@/components/shared/icon-tile"
import { modelById, providerById, providers } from "@/lib/mock-data"
import { tokens, usd } from "@/lib/format"

const orbit = providers.slice(0, 6)
const rows = ["claude-sonnet", "gpt-4o", "gemini-flash"].map((id) => modelById(id)!)
const chips = ["All", "Chat", "Reasoning", "Code", "Vision"]

/**
 * Hero composition: a provider constellation orbiting behind a product window
 * that previews the marketplace, with two floating metric chips in front.
 * Purely decorative — the real marketplace is one click away.
 */
export function HeroVisual() {
  return (
    <div className="relative mx-auto aspect-[1/1.02] w-full max-w-[540px]" aria-hidden>
      {/* constellation */}
      <div className="absolute inset-[4%] rounded-full border border-dashed border-separator/70" />
      <div className="absolute inset-[20%] rounded-full border border-separator/50" />
      <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_18%,transparent),transparent_70%)]" />
      {orbit.map((p, i) => {
        const angle = (i / orbit.length) * Math.PI * 2 - Math.PI / 2 + 0.35
        const x = 50 + Math.cos(angle) * 46
        const y = 50 + Math.sin(angle) * 46
        return (
          <div key={p.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
            <div className="animate-float rounded-2xl border bg-elevated p-1 shadow-lift sm:p-1.5" style={{ animationDelay: `${i * -1.3}s` }}>
              <ProviderAvatar providerId={p.id} size="sm" className="sm:size-9 sm:rounded-xl sm:text-xs" />
            </div>
          </div>
        )
      })}

      {/* product window */}
      <div className="absolute top-1/2 left-1/2 w-[82%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[22px] border bg-elevated shadow-[0_24px_64px_-16px_rgb(23_43_77/0.35)] dark:shadow-[0_24px_64px_-16px_rgb(0_0_0/0.8)]">
        <div className="flex items-center gap-2 border-b bg-surface/70 px-3.5 py-2.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <LogoMark className="size-4" /> Peafox · Marketplace
          </span>
        </div>
        <div className="space-y-3 p-3.5 sm:p-4">
          <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-[11px] text-muted-foreground sm:text-xs">
            <Search className="size-3.5" />
            <span className="flex-1 truncate">Fast model with vision, under $3 / 1M…</span>
            <kbd className="hidden rounded border bg-background px-1 font-mono text-[9px] sm:inline">⌘K</kbd>
          </div>
          <div className="flex gap-1.5 overflow-hidden">
            {chips.map((c, i) => (
              <span
                key={c}
                className={
                  i === 0
                    ? "rounded-full bg-[#172B4D] px-2.5 py-0.5 text-[10px] font-medium text-white sm:text-[11px] dark:bg-foreground dark:text-background"
                    : "rounded-full bg-surface px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:text-[11px]"
                }
              >
                {c}
              </span>
            ))}
          </div>
          <ul className="space-y-1.5">
            {rows.map((m, i) => (
              <li key={m.id} className={i === 0 ? "flex items-center gap-2.5 rounded-xl bg-icon-gold-bg px-2.5 py-2 ring-1 ring-gold/40" : "flex items-center gap-2.5 rounded-xl px-2.5 py-2"}>
                <ProviderAvatar providerId={m.providerId} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold">{m.name}</span>
                    {i === 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-gold px-1.5 text-[9px] leading-4 font-semibold text-[#1d1d1f]">
                        <Route className="size-2.5" /> Routed
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10px] text-muted-foreground">
                    {providerById(m.providerId).name} · {tokens(m.contextWindow)} ctx
                  </div>
                </div>
                <span className="text-[10px] font-medium tabular sm:text-[11px]">{usd(m.inputPrice)}</span>
                {i === 0 ? <Check className="size-3.5 text-success" /> : <span className="size-3.5" />}
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between rounded-xl border border-dashed px-3 py-2 text-[10px] text-muted-foreground sm:text-[11px]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3 text-icon-gold" /> Fallbacks: GPT-4o → Gemini Flash
            </span>
            <span className="hidden items-center gap-1 text-success sm:flex">
              <span className="size-1.5 rounded-full bg-current" /> Healthy
            </span>
          </div>
        </div>
      </div>

      {/* floating metric chips (hidden on very small screens) */}
      <div className="absolute top-[6%] right-[2%] hidden animate-float rounded-2xl border bg-elevated px-3 py-2 shadow-lift sm:block" style={{ animationDelay: "-4s" }}>
        <div className="flex items-center gap-2">
          <IconTile icon={Zap} tone="gold" size="sm" />
          <div>
            <div className="text-[10px] text-muted-foreground">p50 latency</div>
            <div className="text-sm font-semibold tabular">412 ms</div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-[5%] left-[0%] hidden animate-float rounded-2xl border bg-elevated px-3 py-2 shadow-lift sm:block" style={{ animationDelay: "-5.5s" }}>
        <div className="flex items-center gap-2">
          <IconTile icon={Activity} tone="navy" size="sm" />
          <div>
            <div className="text-[10px] text-muted-foreground">Requests today</div>
            <div className="text-sm font-semibold tabular">48,210</div>
          </div>
        </div>
      </div>
    </div>
  )
}
