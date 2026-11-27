"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Bot, Building2, Code2, FlaskConical, Loader2, Search } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/shared/form-field"
import { StepDots } from "@/app/(auth)/auth-bits"
import { useAppState } from "@/providers/app-state"
import { cn } from "@/lib/utils"

const sizes = ["Just me", "2–10", "11–50", "51–200", "200+"]
const useCases = [
  { id: "product", label: "AI product features", icon: Bot },
  { id: "internal", label: "Internal tools", icon: Building2 },
  { id: "dev", label: "Developer platform", icon: Code2 },
  { id: "research", label: "Research & evals", icon: FlaskConical },
  { id: "search", label: "Search & RAG", icon: Search },
]
const regions = [
  { id: "us", label: "United States (us-east)" },
  { id: "eu", label: "European Union (eu-west)" },
  { id: "uk", label: "United Kingdom (uk-south)" },
  { id: "apac", label: "Asia Pacific (ap-southeast)" },
]
const currencies = ["USD", "EUR", "GBP", "INR", "SGD"]

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

export default function SetupOrganizationPage() {
  const router = useRouter()
  const { createOrg } = useAppState()
  const [name, setName] = React.useState("")
  const [size, setSize] = React.useState("")
  const [useCase, setUseCase] = React.useState("")
  const [region, setRegion] = React.useState("us")
  const [currency, setCurrency] = React.useState("USD")
  const [errors, setErrors] = React.useState<Partial<Record<"name" | "size" | "useCase", string>>>({})
  const [loading, setLoading] = React.useState(false)

  const slug = slugify(name) || "your-org"

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = "Organization name must be at least 2 characters."
    else if (name.trim().length > 48) errs.name = "Keep it under 48 characters."
    if (!size) errs.size = "Choose your team size."
    if (!useCase) errs.useCase = "Choose a primary use case."
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    setTimeout(() => {
      createOrg(name.trim())
      toast.success(`${name.trim()} is ready`, { description: "Let’s take a quick tour." })
      router.push("/onboarding")
    }, 800)
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <StepDots step={2} total={2} />
        <h1 className="text-3xl font-semibold tracking-tight">Set up your organization</h1>
        <p className="text-[15px] text-muted-foreground">Organizations hold your team, API keys, wallet and billing.</p>
      </div>

      <form onSubmit={submit} noValidate className="space-y-6">
        <FormField
          id="org-name"
          label="Organization name"
          placeholder="Northwind Labs"
          value={name}
          onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })) }}
          error={errors.name}
          hint={
            <span>
              Workspace URL: <span className="font-mono text-foreground">peafox.ai/{slug}</span>
            </span>
          }
        />

        <fieldset className="space-y-2">
          <legend className="mb-2 text-[13px] font-medium">Team size</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Team size">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                onClick={() => { setSize(s); setErrors((x) => ({ ...x, size: undefined })) }}
                className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors hover:bg-surface", size === s && "border-navy bg-navy-soft font-medium text-navy hover:bg-navy-soft")}
              >
                {s}
              </button>
            ))}
          </div>
          {errors.size && <p role="alert" className="text-[13px] text-danger">{errors.size}</p>}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-[13px] font-medium">Primary use case</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Primary use case">
            {useCases.map((u) => (
              <button
                key={u.id}
                type="button"
                role="radio"
                aria-checked={useCase === u.id}
                onClick={() => { setUseCase(u.id); setErrors((x) => ({ ...x, useCase: undefined })) }}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm transition-colors hover:bg-surface",
                  useCase === u.id && "border-navy bg-navy-soft font-medium hover:bg-navy-soft",
                )}
              >
                <u.icon className={cn("size-4 shrink-0", useCase === u.id ? "text-navy" : "text-muted-foreground")} aria-hidden />
                {u.label}
              </button>
            ))}
          </div>
          {errors.useCase && <p role="alert" className="text-[13px] text-danger">{errors.useCase}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
          <div className="space-y-2">
            <Label htmlFor="region" className="text-[13px]">Data residency</Label>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger id="region" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {regions.map((r) => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="currency" className="text-[13px]">Billing currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="currency" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex gap-3">
          <Button asChild variant="outline" className="h-11 rounded-xl">
            <Link href="/sign-up" aria-label="Back to sign up"><ArrowLeft /></Link>
          </Button>
          <Button type="submit" className="h-11 flex-1 rounded-xl text-[15px]" disabled={loading}>
            {loading && <Loader2 className="animate-spin" />} {loading ? "Creating workspace…" : "Continue"}
          </Button>
        </div>
      </form>
    </div>
  )
}
