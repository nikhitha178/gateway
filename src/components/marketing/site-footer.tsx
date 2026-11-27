"use client"

import Link from "next/link"
import { toast } from "sonner"
import { Logo } from "@/components/brand/logo"

type FooterLink = { l: string; h?: string }

const cols: { title: string; links: FooterLink[] }[] = [
  { title: "Product", links: [{ l: "Home", h: "/" }, { l: "Explore models", h: "/marketplace" }, { l: "Dashboard", h: "/dashboard" }, { l: "Routing & fallbacks", h: "/routing" }, { l: "Virtual API keys", h: "/api-keys" }] },
  { title: "Gateway", links: [{ l: "Providers", h: "/providers" }, { l: "Budgets & limits", h: "/budgets" }, { l: "Guardrails", h: "/guardrails" }, { l: "Cost analytics", h: "/costs" }, { l: "Audit logs", h: "/admin/audit-logs" }] },
  { title: "Company", links: [{ l: "About" }, { l: "Careers" }, { l: "Customers" }, { l: "Contact" }] },
  { title: "Resources", links: [{ l: "Get started", h: "/sign-up" }, { l: "Onboarding tour", h: "/onboarding" }, { l: "Request logs", h: "/logs" }, { l: "Documentation" }] },
]

const demo = (label: string) => toast(`${label} isn’t part of this demo`, { description: "This frontend only includes the product screens." })

export function SiteFooter() {
  return (
    <footer className="border-t bg-surface/40">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="space-y-4">
          <Logo href="/" />
          <p className="max-w-xs text-sm text-muted-foreground">The unified marketplace and control plane for AI models.</p>
          <p className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-50" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            All systems operational
          </p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h3 className="text-sm font-semibold">{c.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((x) => (
                <li key={x.l}>
                  {x.h ? (
                    <Link href={x.h} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {x.l}
                    </Link>
                  ) : (
                    <button type="button" onClick={() => demo(x.l)} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {x.l}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>© 2026 Peafox. Frontend demo — all data is simulated.</span>
          <div className="flex items-center gap-4">
            {["Privacy", "Terms", "Security"].map((l) => (
              <button key={l} type="button" onClick={() => demo(l)} className="transition-colors hover:text-foreground">
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
