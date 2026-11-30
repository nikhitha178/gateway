import Link from "next/link"
import { ArrowUpRight, LayoutGrid, type LucideIcon, ShieldCheck } from "lucide-react"
import { allNavItems } from "@/components/shell/nav-config"
import { ICON_STROKE, IconTile } from "@/components/shared/icon-tile"
import { cn } from "@/lib/utils"

/** Icons come from the sidebar config, so Platform Scope and the sidebar always match. */
const iconFor = (href: string) => allNavItems.find((i) => i.href === href)!.icon
const toneFor = (href: string) => (allNavItems.find((i) => i.href === href)?.tone === "gold" ? "gold" : "navy")

interface ScopeItem {
  title: string
  href: string
  description: string
}

const workspace: ScopeItem[] = [
  { title: "AI Marketplace", href: "/marketplace", description: "Browse and compare models, providers and pricing" },
  { title: "Usage Analytics", href: "/usage", description: "Track tokens, requests and spend over time" },
  { title: "Request Logs", href: "/logs", description: "Status, latency, tokens and cost per request" },
  { title: "API Keys", href: "/api-keys", description: "Create, rotate, revoke and manage keys" },
  { title: "Wallet", href: "/wallet", description: "Balance, top-ups, transactions and invoices" },
  { title: "Settings", href: "/settings", description: "Preferences, theme and BYOK credentials" },
]

const administration: ScopeItem[] = [
  { title: "Pricing & Markup", href: "/admin/pricing", description: "Provider prices, model prices and markup" },
  { title: "Margins & Reports", href: "/admin/reports", description: "Revenue, provider costs and margins" },
  { title: "Refunds & Credits", href: "/admin/refunds", description: "Refund requests and credit adjustments" },
  { title: "Reconciliation", href: "/admin/reconciliation", description: "Internal billing vs provider costs" },
  { title: "Providers", href: "/admin/providers", description: "Supported providers and their status" },
  { title: "Organizations", href: "/admin/organizations", description: "Organization details and settings" },
  { title: "Audit Logs", href: "/admin/audit-logs", description: "History of administrative activity" },
]

function ScopeGroup({ title, caption, icon, items, columns, className }: { title: string; caption: string; icon: LucideIcon; items: ScopeItem[]; columns: 3 | 4; className?: string }) {
  return (
    <section aria-label={title} className={cn("min-w-0 rounded-lg border bg-card p-4 shadow-soft sm:p-5", className)}>
      <header className="mb-3 flex items-center gap-3">
        <IconTile icon={icon} tone={title === "Administration" ? "solid" : "navy"} />
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
          <p className="text-xs text-muted-foreground">{caption}</p>
        </div>
      </header>
      <ul className={cn("grid gap-1 sm:grid-cols-2", columns === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4")}>
        {items.map((item) => (
          <li key={item.href} className="min-w-0">
            <Link href={item.href} className="group flex items-start gap-3 rounded-lg p-2.5 transition-colors hover:bg-surface focus-visible:bg-surface">
              <IconTile icon={iconFor(item.href)} tone={toneFor(item.href)} size="sm" className="mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-medium">
                  {item.title}
                  <ArrowUpRight className="size-3.5 text-icon-gold opacity-0 transition-opacity group-hover:opacity-100" strokeWidth={ICON_STROKE} aria-hidden />
                </span>
                <span className="block text-xs leading-snug text-muted-foreground">{item.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Overview section listing what each dashboard covers: the user workspace or the admin console. */
export function PlatformScope({ scope }: { scope: "user" | "admin" }) {
  const admin = scope === "admin"
  return (
    <section aria-labelledby="platform-scope-heading" className="space-y-3">
      <div>
        <h2 id="platform-scope-heading" className="text-base font-semibold tracking-tight">
          Platform Scope
        </h2>
        <p className="text-sm text-muted-foreground">
          {admin ? "Everything operators manage — pricing, margins, refunds, reconciliation, providers, organizations and audit history." : "Everything in your workspace — discover models, manage access, monitor usage and handle billing."}
        </p>
      </div>
      {admin ? (
        <ScopeGroup title="Administration" caption="For platform operators and finance" icon={ShieldCheck} items={administration} columns={4} />
      ) : (
        <ScopeGroup title="User Workspace" caption="For developers and teams using AI models" icon={LayoutGrid} items={workspace} columns={3} />
      )}
    </section>
  )
}
