import Link from "next/link"
import { Coins, Gauge, Layers, Server, Sparkles } from "lucide-react"
import { providerById, type Model } from "@/lib/mock-data"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { ICON_STROKE } from "@/components/shared/icon-tile"
import { categoryIcons } from "@/components/shared/category-icons"
import { tokens, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

/** `deployed` marks models that have an enabled deployment in the organization’s gateway. */
export function ModelCard({ model, className, action, deployed }: { model: Model; className?: string; action?: React.ReactNode; deployed?: boolean }) {
  const provider = providerById(model.providerId)
  const perToken = model.outputPrice > 0
  const CatIcon = categoryIcons[model.category]
  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift",
        model.featured && "ring-1 ring-gold/20",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <ProviderAvatar providerId={model.providerId} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 truncate font-semibold tracking-tight">
            <Link href={`/marketplace/${model.id}`} className="truncate after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
              {model.name}
            </Link>
            {model.featured && (
              <span title="Featured" className="inline-flex shrink-0 items-center text-icon-gold">
                <Sparkles className="size-3.5" strokeWidth={ICON_STROKE} aria-hidden />
                <span className="sr-only">Featured</span>
              </span>
            )}
          </h3>
          <p className="text-xs text-muted-foreground">{provider.name}</p>
        </div>
        <StatusBadge status={model.availability} />
      </div>
      <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{model.description}</p>
      {deployed !== undefined && (
        <div className="relative z-10 -mt-1">
          {deployed ? (
            <Link href="/models" className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success hover:underline">
              <Server className="size-3" strokeWidth={ICON_STROKE} aria-hidden /> Deployed in your gateway
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Not deployed</span>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {model.categories.map((c, i) => (
          <span key={c} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", i === 0 ? "bg-icon-gold-bg text-foreground" : "bg-surface text-muted-foreground")}>
            {i === 0 && <CatIcon className="size-3 text-icon-gold" strokeWidth={ICON_STROKE} aria-hidden />}
            {c}
          </span>
        ))}
      </div>
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-4 text-xs">
        <div>
          <dt className="flex items-center gap-1 text-muted-foreground">
            <Layers className="size-3 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden /> Context
          </dt>
          <dd className="mt-0.5 font-medium tabular">{tokens(model.contextWindow)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-muted-foreground">
            <Coins className="size-3 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden /> {perToken ? "In / 1M" : "Price"}
          </dt>
          <dd className="mt-0.5 font-medium tabular">{usd(model.inputPrice)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-muted-foreground">
            {perToken ? <Coins className="size-3 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden /> : <Gauge className="size-3 text-icon-navy" strokeWidth={ICON_STROKE} aria-hidden />}
            {perToken ? "Out / 1M" : "Latency"}
          </dt>
          <dd className="mt-0.5 font-medium tabular">{perToken ? usd(model.outputPrice) : `${model.latency}ms`}</dd>
        </div>
      </dl>
      {action && <div className="relative z-10">{action}</div>}
    </article>
  )
}
