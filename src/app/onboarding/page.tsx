"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, LayoutDashboard } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/brand/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { Stepper, type StepMeta } from "@/components/onboarding/stepper"
import {
  ApiKeyStep,
  CompleteStep,
  MarketplaceStep,
  ModelsStep,
  OrganizationStep,
  UsageStep,
  WelcomeStep,
  type OnboardingData,
} from "@/components/onboarding/steps"
import { useAppState } from "@/providers/app-state"

const steps: StepMeta[] = [
  { id: "welcome", label: "Welcome" },
  { id: "marketplace", label: "Marketplace" },
  { id: "models", label: "Models" },
  { id: "keys", label: "API keys" },
  { id: "usage", label: "Usage & billing" },
  { id: "org", label: "Organization" },
  { id: "done", label: "Complete" },
]

export default function OnboardingPage() {
  const router = useRouter()
  const { org, topUp } = useAppState()
  const [step, setStep] = React.useState(0)
  const [data, setData] = React.useState<OnboardingData>({ selectedModels: ["claude-sonnet", "gpt-4o"], topUp: 100, invites: [], keyCreated: false })
  const headingRef = React.useRef<HTMLDivElement>(null)

  const last = step === steps.length - 1
  const go = (i: number) => {
    setStep(Math.max(0, Math.min(steps.length - 1, i)))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // move focus to the new step for screen-reader & keyboard users
  React.useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const finish = () => {
    if (data.topUp > 0) topUp(data.topUp, "Onboarding credit (demo)")
    toast.success("Welcome to Peafox", { description: `${org.name} is ready to go.` })
    router.push("/dashboard")
  }

  const toggleModel = (id: string) =>
    setData((d) => ({ ...d, selectedModels: d.selectedModels.includes(id) ? d.selectedModels.filter((x) => x !== id) : [...d.selectedModels, id] }))

  return (
    <div className="flex app-zoom min-h-screen-app flex-col bg-background">
      <header className="glass sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Logo href="/" />
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            {!last && (
              <Button variant="ghost" className="rounded-full text-muted-foreground" onClick={() => go(steps.length - 1)}>
                Skip tour
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
        <Stepper steps={steps} current={step} onSelect={go} />
      </div>

      <main id="main" className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6 sm:py-16">
        <div key={step} ref={headingRef} tabIndex={-1} aria-label={`Step ${step + 1} of ${steps.length}: ${steps[step].label}`} className="w-full animate-fade-up outline-none">
          {step === 0 && <WelcomeStep orgName={org.name} />}
          {step === 1 && <MarketplaceStep />}
          {step === 2 && <ModelsStep selected={data.selectedModels} onToggle={toggleModel} />}
          {step === 3 && <ApiKeyStep created={data.keyCreated} onCreate={() => { setData((d) => ({ ...d, keyCreated: true })); toast.success("Demo API key generated") }} />}
          {step === 4 && <UsageStep topUp={data.topUp} onTopUp={(n) => setData((d) => ({ ...d, topUp: n }))} />}
          {step === 5 && <OrganizationStep orgName={org.name} invites={data.invites} onInvitesChange={(invites) => setData((d) => ({ ...d, invites }))} />}
          {step === 6 && <CompleteStep orgName={org.name} data={data} />}
        </div>
      </main>

      <footer className="sticky bottom-0 border-t glass">
        <div className="mx-auto flex h-20 max-w-6xl items-center gap-3 px-4 sm:px-6">
          {step > 0 && !last ? (
            <Button variant="ghost" className="h-11 rounded-full" onClick={() => go(step - 1)}>
              <ArrowLeft /> Back
            </Button>
          ) : last ? (
            <Button variant="ghost" className="h-11 rounded-full" onClick={() => go(0)}>
              Restart tour
            </Button>
          ) : (
            <Button asChild variant="ghost" className="h-11 rounded-full text-muted-foreground">
              <Link href="/dashboard">I’ll explore on my own</Link>
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2">
            {step > 0 && step < steps.length - 2 && (
              <Button variant="ghost" className="hidden h-11 rounded-full text-muted-foreground sm:inline-flex" onClick={() => go(step + 1)}>
                Skip step
              </Button>
            )}
            {last ? (
              <Button className="h-11 rounded-full px-6" onClick={finish}>
                <LayoutDashboard /> Go to dashboard
              </Button>
            ) : (
              <Button className="h-11 rounded-full px-6" onClick={() => go(step + 1)} disabled={step === 2 && data.selectedModels.length === 0}>
                {step === 0 ? "Let’s begin" : step === steps.length - 2 ? "Finish setup" : "Continue"} <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
