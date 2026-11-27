import { Globe, Layers, Timer } from "lucide-react"
import type { Provider } from "@/lib/mock-data"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { cn } from "@/lib/utils"

export function ProviderCard({ provider, className, action }: { provider: Provider; className?: string; action?: React.ReactNode }) {
  return (
    <article className={cn("flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 shadow-soft", className)}>
      <div className="flex items-start gap-3">
        <ProviderAvatar providerId={provider.id} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold tracking-tight">{provider.name}</h3>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Globe className="size-3" aria-hidden /> {provider.region}
          </p>
        </div>
        <StatusBadge status={provider.status} />
      </div>
      <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{provider.description}</p>
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-4 text-xs">
        <div>
          <dt className="flex items-center gap-1 text-muted-foreground"><Layers className="size-3" aria-hidden /> Models</dt>
          <dd className="mt-0.5 font-medium tabular">{provider.models}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Uptime (30d)</dt>
          <dd className={cn("mt-0.5 font-medium tabular", provider.uptime < 99 && "text-danger")}>{provider.uptime}%</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-muted-foreground"><Timer className="size-3" aria-hidden /> p50</dt>
          <dd className="mt-0.5 font-medium tabular">{provider.latencyP50} ms</dd>
        </div>
      </dl>
      {action}
    </article>
  )
}
