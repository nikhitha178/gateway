import Link from "next/link"
import { Check, KeyRound, Route, Wallet } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { providers } from "@/lib/mock-data"

const points = [
  { icon: Route, text: "Route across 7 providers with automatic fallbacks" },
  { icon: KeyRound, text: "Scoped API keys with per-key spend limits" },
  { icon: Wallet, text: "Prepaid wallet with real-time cost tracking" },
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm animate-fade-up">{children}</div>
        </main>
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:justify-between">
          <span>© 2026 Peafox</span>
          <span className="flex gap-4">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <span>Privacy</span>
            <span>Terms</span>
          </span>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#172B4D] p-12 text-white lg:flex lg:flex-col lg:justify-between dark:border-l dark:bg-surface dark:text-foreground">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)", backgroundSize: "24px 24px" }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -top-32 -right-32 size-[420px] rounded-full bg-[#D6A94D]/20 blur-3xl" aria-hidden />

        <div className="relative">
          <p className="text-sm font-medium text-[#D6A94D]">The AI control plane</p>
          <h2 className="mt-4 max-w-md text-4xl leading-tight font-semibold tracking-[-0.03em] text-balance">One platform. Every AI possibility.</h2>
          <ul className="mt-10 space-y-4">
            {points.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-[15px] text-white/80 dark:text-muted-foreground">
                <span className="grid size-9 place-items-center rounded-xl bg-white/10 dark:bg-elevated">
                  <p.icon className="size-4" aria-hidden />
                </span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>

        {/* mini preview */}
        <div className="relative max-w-md rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur dark:border-border dark:bg-elevated">
          <div className="flex items-center justify-between text-xs text-white/60 dark:text-muted-foreground">
            <span>Provider health</span>
            <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[#3ccf7a]" /> Live</span>
          </div>
          <ul className="mt-4 space-y-2.5">
            {providers.slice(0, 4).map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <ProviderAvatar providerId={p.id} size="sm" />
                <span className="flex-1 text-sm font-medium">{p.name}</span>
                <span className="text-xs text-white/60 tabular dark:text-muted-foreground">{p.uptime}%</span>
                <Check className="size-3.5 text-[#3ccf7a]" aria-hidden />
              </li>
            ))}
          </ul>
          <blockquote className="mt-5 border-t border-white/10 pt-4 text-sm text-white/80 dark:border-border dark:text-muted-foreground">
            “Peafox gave us one bill, one key and one dashboard for every model we use.”
            <footer className="mt-2 text-xs text-white/50 dark:text-muted-foreground">— Platform lead, Northwind Labs</footer>
          </blockquote>
        </div>
      </aside>
    </div>
  )
}
