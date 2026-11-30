import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="grid app-zoom min-h-screen-app place-items-center bg-background px-4">
      <div className="max-w-md space-y-6 text-center">
        <LogoMark className="mx-auto size-12" />
        <div className="space-y-2">
          <p className="text-sm font-medium text-gold">404</p>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">This page took a different route.</h1>
          <p className="text-muted-foreground">The page you’re looking for doesn’t exist or has moved.</p>
        </div>
        <div className="flex justify-center gap-2">
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/"><ArrowLeft /> Home</Link>
          </Button>
          <Button asChild className="rounded-full">
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
