import { providerById } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export function ProviderAvatar({ providerId, className, size = "md" }: { providerId: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const p = providerById(providerId)
  const s = size === "sm" ? "size-6 text-[10px] rounded-md" : size === "lg" ? "size-12 text-sm rounded-2xl" : "size-9 text-xs rounded-xl"
  return (
    <span className={cn("grid shrink-0 place-items-center font-semibold text-white", s, className)} style={{ backgroundColor: p.color }} aria-hidden>
      {p.short}
    </span>
  )
}
