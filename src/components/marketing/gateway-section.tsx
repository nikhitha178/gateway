import Link from "next/link"
import { ArrowRight, ArrowUpRight, CircleCheck, CircleX, KeyRound, type LucideIcon, Route, ShieldCheck, TrendingDown, Undo2, Waypoints, WalletCards, BarChart3 } from "lucide-react"
import { IconTile, ICON_STROKE, type IconTone } from "@/components/shared/icon-tile"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { SectionHeading } from "@/components/marketing/sections"
import { cn } from "@/lib/utils"

const capabilities: { title: string; body: string; href: string; cta: string; icon: LucideIcon; tone: IconTone }[] = [
  { title: "Virtual API keys", body: "Issue scoped keys per team or app with allowed models, budgets, RPM/TPM limits and expiry.", href: "/api-keys", cta: "Manage keys", icon: KeyRound, tone: "navy" },
  { title: "Team budgets & controls", body: "Daily, weekly or monthly budgets at org, team, key and model level — warn, throttle, block or fall back.", href: "/budgets", cta: "Set budgets", icon: WalletCards, tone: "navy" },
  { title: "Usage observability", body: "Requests, tokens, latency percentiles and errors with request-level logs and routing details.", href: "/usage", cta: "Explore analytics", icon: BarChart3, tone: "navy" },
  { title: "Cost optimisation", body: "See spend by model, provider, team and key, then route bulk traffic to cheaper models.", href: "/costs", cta: "Analyse costs", icon: TrendingDown, tone: "gold" },
  { title: "Guardrails & governance", body: "PII masking, prompt-injection and secret detection, model access policies and a full audit trail.", href: "/guardrails", cta: "Review policies", icon: ShieldCheck, tone: "success" },
]

/** Simplified routing diagram: request → primary → (fails) → fallback → response. */
function RoutingFlow() {
  const node = "flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs font-medium shadow-soft"
  return (
    <div className="relative rounded-2xl border bg-surface/60 p-4 sm:p-5" role="img" aria-label="Incoming request goes to the primary model; on failure the gateway retries on a fallback model and returns the final response.">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <div className={node}>
          <Waypoints className="size-4 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden /> Request
        </div>
        <ArrowRight className="mx-auto size-4 shrink-0 rotate-90 text-muted-foreground sm:mx-0 sm:rotate-0" aria-hidden />
        <div className="flex flex-1 flex-col gap-2">
          <div className={cn(node, "justify-between")}>
            <span className="flex items-center gap-2">
              <ProviderAvatar providerId="anthropic" size="sm" /> Primary · claude-sonnet
            </span>
            <span className="flex items-center gap-1 text-danger">
              <CircleX className="size-3.5" strokeWidth={ICON_STROKE} aria-hidden /> 503
            </span>
          </div>
          <div className={cn(node, "justify-between border-gold/50 ring-1 ring-gold/25")}>
            <span className="flex items-center gap-2">
              <ProviderAvatar providerId="openai" size="sm" /> Fallback · gpt-4o
            </span>
            <span className="flex items-center gap-1 text-success">
              <CircleCheck className="size-3.5" strokeWidth={ICON_STROKE} aria-hidden /> 200
            </span>
          </div>
        </div>
        <ArrowRight className="mx-auto size-4 shrink-0 rotate-90 text-muted-foreground sm:mx-0 sm:rotate-0" aria-hidden />
        <div className={node}>
          <Undo2 className="size-4 -scale-x-100 text-icon-gold" strokeWidth={ICON_STROKE} aria-hidden /> Response
        </div>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Illustrative flow · retries 2 · timeout 30s</p>
    </div>
  )
}

export function GatewaySection() {
  return (
    <section id="gateway" className="scroll-mt-20 border-y bg-surface/60 py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading eyebrow="One unified AI gateway" title="Route, govern and observe every model call." body="Peafox sits between your apps and every provider — so access, spend and reliability are managed in one place." />

        <div className="mt-14 grid gap-4 lg:grid-cols-6">
          {/* Large tile: routing & fallbacks */}
          <Link
            href="/routing"
            className="group relative flex flex-col gap-5 overflow-hidden rounded-3xl border bg-card p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift sm:p-7 lg:col-span-4 lg:row-span-2"
          >
            <div className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--gold)_18%,transparent),transparent_70%)]" aria-hidden />
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <IconTile icon={Route} tone="solid" size="lg" />
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">Routing & fallbacks</h3>
                  <p className="mt-1 max-w-md text-sm text-muted-foreground">Priority, lowest-cost, latency-based and load-balanced strategies — with automatic failover when a provider errors, times out or hits a limit.</p>
                </div>
              </div>
              <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-icon-gold" aria-hidden />
            </div>
            <div className="relative mt-auto">
              <RoutingFlow />
            </div>
          </Link>

          {capabilities.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="group flex flex-col rounded-3xl border bg-card p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift lg:col-span-2"
            >
              <IconTile icon={c.icon} tone={c.tone} size="md" />
              <h3 className="mt-5 font-semibold tracking-tight">{c.title}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{c.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-icon-navy">
                {c.cta} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
