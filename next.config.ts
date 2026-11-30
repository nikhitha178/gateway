import path from "node:path"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Pin the workspace root so a stray lockfile in a parent folder isn't picked up.
  outputFileTracingRoot: path.join(__dirname),
  // Optional separate output folder, e.g. NEXT_DIST_DIR=.next-test, so a test build or second
  // server never overwrites the cache of a `next dev` that is already running.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The floating dev-mode badge sits on top of the sidebar's collapse control.
  devIndicators: false,
  async redirects() {
    return [
      // Admin pages live under the separate admin dashboard (/admin).
      { source: "/providers", destination: "/admin/providers", permanent: false },
      { source: "/organizations", destination: "/admin/organizations", permanent: false },
      { source: "/organizations/:id", destination: "/admin/organizations/:id", permanent: false },
      // Out-of-scope pages from an earlier iteration point to the nearest required page.
      { source: "/models", destination: "/marketplace", permanent: false },
      { source: "/routing", destination: "/admin/providers", permanent: false },
      { source: "/teams", destination: "/admin/organizations", permanent: false },
      { source: "/members", destination: "/admin/organizations", permanent: false },
      { source: "/budgets", destination: "/api-keys", permanent: false },
      { source: "/rate-limits", destination: "/api-keys", permanent: false },
      { source: "/guardrails", destination: "/settings", permanent: false },
      { source: "/latency", destination: "/logs", permanent: false },
      { source: "/costs", destination: "/usage", permanent: false },
      { source: "/transactions", destination: "/wallet", permanent: false },
      { source: "/settings/byok", destination: "/settings?tab=byok", permanent: false },
      // Invoices now live on the Wallet page; the onboarding tour was removed.
      { source: "/invoices", destination: "/wallet?tab=invoices", permanent: false },
      { source: "/onboarding", destination: "/dashboard", permanent: false },
    ]
  },
}

export default nextConfig
