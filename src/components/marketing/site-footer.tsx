import Link from "next/link"
import { Logo } from "@/components/brand/logo"

const cols: { title: string; links: { l: string; h: string }[] }[] = [
  { title: "Product", links: [{ l: "Home", h: "/" }, { l: "AI Marketplace", h: "/marketplace" }, { l: "Dashboard", h: "/dashboard" }] },
  { title: "Workspace", links: [{ l: "Usage Analytics", h: "/usage" }, { l: "API Keys", h: "/api-keys" }, { l: "Wallet", h: "/wallet" }, { l: "Invoices", h: "/invoices" }] },
  { title: "Get started", links: [{ l: "Get started", h: "/sign-up" }, { l: "Sign in", h: "/sign-in" }, { l: "Onboarding tour", h: "/onboarding" }] },
]

export function SiteFooter() {
  return (
    <footer>
      <div className="mx-auto grid max-w-[1360px] gap-10 px-4 py-14 sm:px-6 lg:px-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo href="/" />
          <p className="max-w-xs text-sm text-muted-foreground">One platform to discover AI models, manage API keys and track usage and spend.</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h3 className="text-sm font-semibold">{c.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((x) => (
                <li key={x.l}>
                  <Link href={x.h} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {x.l}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div>
        <div className="mx-auto max-w-[1360px] px-4 py-6 text-center text-xs text-muted-foreground sm:px-6 sm:text-left lg:px-10">
          © 2026 Peafox. Frontend demo — all data is simulated.
        </div>
      </div>
    </footer>
  )
}
