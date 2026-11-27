import Link from "next/link"
import { Check } from "lucide-react"
import { providerById, type Model } from "@/lib/mock-data"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { StatusBadge } from "@/components/shared/status-badge"
import { num, tokens, usd } from "@/lib/format"
import { cn } from "@/lib/utils"

type Row = { label: string; render: (m: Model) => React.ReactNode; best?: (ms: Model[]) => string | undefined }

const lowest = (key: keyof Model) => (ms: Model[]) => {
  const valid = ms.filter((m) => (m[key] as number) > 0)
  return valid.length ? valid.reduce((a, b) => ((a[key] as number) <= (b[key] as number) ? a : b)).id : undefined
}
const highest = (key: keyof Model) => (ms: Model[]) => ms.reduce((a, b) => ((a[key] as number) >= (b[key] as number) ? a : b)).id

const rows: Row[] = [
  { label: "Provider", render: (m) => providerById(m.providerId).name },
  { label: "Availability", render: (m) => <StatusBadge status={m.availability} /> },
  { label: "Context window", render: (m) => tokens(m.contextWindow), best: highest("contextWindow") },
  { label: "Max output", render: (m) => (m.maxOutput ? num(m.maxOutput) : "—"), best: highest("maxOutput") },
  { label: "Input / 1M tokens", render: (m) => usd(m.inputPrice), best: lowest("inputPrice") },
  { label: "Output / 1M tokens", render: (m) => (m.outputPrice ? usd(m.outputPrice) : "—"), best: lowest("outputPrice") },
  { label: "Latency (p50)", render: (m) => `${num(m.latency)} ms`, best: lowest("latency") },
  { label: "Throughput", render: (m) => (m.throughput ? `${m.throughput} tok/s` : "—"), best: highest("throughput") },
  {
    label: "Capabilities",
    render: (m) => (
      <ul className="space-y-1">
        {m.capabilities.map((c) => (
          <li key={c} className="flex items-center gap-1.5"><Check className="size-3.5 text-success" aria-hidden /> {c}</li>
        ))}
      </ul>
    ),
  },
]

export function CompareTable({ items }: { items: Model[] }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm" style={{ minWidth: 180 + items.length * 180 }}>
        <thead>
          <tr>
            <th scope="col" className="w-40 border-b pb-3 text-left text-xs font-medium text-muted-foreground">Spec</th>
            {items.map((m) => (
              <th key={m.id} scope="col" className="border-b pb-3 pl-4 text-left align-bottom">
                <div className="flex items-center gap-2">
                  <ProviderAvatar providerId={m.providerId} size="sm" />
                  <Link href={`/marketplace/${m.id}`} className="font-semibold hover:underline">{m.name}</Link>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const best = r.best?.(items)
            return (
              <tr key={r.label}>
                <th scope="row" className="border-b py-3 pr-4 text-left align-top text-xs font-medium text-muted-foreground">{r.label}</th>
                {items.map((m) => (
                  <td key={m.id} className={cn("border-b py-3 pl-4 align-top tabular", best === m.id && "font-semibold text-success")}>
                    {r.render(m)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">Best value in each row is highlighted.</p>
    </div>
  )
}
