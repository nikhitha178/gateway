import { KeyRound, type LucideIcon, ReceiptText, Route, Scale, ShieldCheck, SlidersHorizontal } from "lucide-react"
import { IconTile } from "@/components/shared/icon-tile"

const benefits: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: ReceiptText, title: "Unified billing", body: "One prepaid wallet and one monthly invoice — no matter how many providers you use." },
  { icon: KeyRound, title: "One API key", body: "Scoped keys per environment with budgets and instant revoke, instead of a console per provider." },
  { icon: Route, title: "Fallback routing", body: "If a provider degrades, traffic moves to your fallback list automatically. Your users never notice." },
  { icon: Scale, title: "Transparent markup", body: "See provider cost and Peafox price side by side for every model. No hidden fees." },
  { icon: SlidersHorizontal, title: "Admin controls", body: "Pricing rules, refunds, reconciliation and kill switches for operators who need full command." },
  { icon: ShieldCheck, title: "Secure by default", body: "SSO-ready, IP allowlists, audit logs and data-residency options for regulated teams." },
]

/** "Why choose Peafox" — a two-column list layout (deliberately not another card grid). */
export function FeatureGrid() {
  return (
    <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {benefits.map((b) => (
        <div key={b.title} className="flex gap-4">
          <IconTile icon={b.icon} tone="navy" size="md" />
          <div className="min-w-0">
            <dt className="font-semibold tracking-tight">{b.title}</dt>
            <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{b.body}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}
