import { providerById } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

/** `muted` drops the brand colour for a quiet navy tile (used where many providers sit side by side). */
export function ProviderAvatar({ providerId, className, size = "md", muted = false }: { providerId: string; className?: string; size?: "sm" | "md" | "lg"; muted?: boolean }) {
  const p = providerById(providerId)
  const s = size === "sm" ? "size-6 text-[10px] rounded-md" : size === "lg" ? "size-12 text-sm rounded-lg" : "size-9 text-xs rounded-lg"
  return (
    <span
      className={cn("grid shrink-0 place-items-center font-semibold", muted ? "bg-icon-navy-bg text-icon-navy ring-1 ring-border" : "text-white", s, className)}
      style={muted ? undefined : { backgroundColor: p.color }}
      aria-hidden
    >
      {p.short}
    </span>
  )
}
