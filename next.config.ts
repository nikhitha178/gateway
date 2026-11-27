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
}

export default nextConfig
