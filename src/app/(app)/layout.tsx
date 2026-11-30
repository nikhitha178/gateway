import { Sidebar } from "@/components/shell/sidebar"
import { Header } from "@/components/shell/header"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex app-zoom min-h-screen-app bg-background">
      <a href="#main" className="sr-only z-50 rounded-lg bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main id="main" className="flat-cards mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
