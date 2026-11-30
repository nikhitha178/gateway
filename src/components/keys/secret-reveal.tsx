import { TriangleAlert } from "lucide-react"
import { CopyButton } from "@/components/shared/copy-button"

/** Shows a freshly generated demo secret once, with copy + the not-shown-again warning. */
export function SecretReveal({ secret }: { secret: string }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-lg border bg-surface p-3">
        <code className="min-w-0 flex-1 font-mono text-[13px] break-all">{secret}</code>
        <CopyButton value={secret} label="Key copied" />
      </div>
      <div className="flex items-start gap-2.5 rounded-lg bg-warning-soft px-3 py-2.5 text-[13px] text-warning" role="note">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        <span>Demo key — it cannot authenticate real requests and won’t be shown again. Store real secrets in a secrets manager.</span>
      </div>
    </div>
  )
}
