"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Loader2, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { FormField } from "@/components/shared/form-field"
import { DemoNote, StepDots } from "@/app/(auth)/auth-bits"
import { cn } from "@/lib/utils"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const rules = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "Upper & lowercase", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "A symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
]
const strengthLabels = ["Too weak", "Weak", "Fair", "Good", "Strong"]
const strengthColors = ["bg-separator", "bg-danger", "bg-warning", "bg-info", "bg-success"]

type Errors = Partial<Record<"name" | "email" | "password" | "confirm" | "terms", string>>

export default function SignUpPage() {
  const router = useRouter()
  const [form, setForm] = React.useState({ name: "", email: "", password: "", confirm: "" })
  const [terms, setTerms] = React.useState(false)
  const [errors, setErrors] = React.useState<Errors>({})
  const [touched, setTouched] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  const score = rules.filter((r) => r.test(form.password)).length

  const validate = (f = form, t = terms): Errors => {
    const e: Errors = {}
    if (f.name.trim().length < 2) e.name = "Enter your full name."
    if (!f.email) e.email = "Enter your work email."
    else if (!EMAIL_RE.test(f.email)) e.email = "Enter a valid email address."
    if (f.password.length < 8) e.password = "Use at least 8 characters."
    else if (rules.filter((r) => r.test(f.password)).length < 3) e.password = "Make your password stronger — mix cases, numbers or symbols."
    if (!f.confirm) e.confirm = "Confirm your password."
    else if (f.confirm !== f.password) e.confirm = "Passwords don’t match."
    if (!t) e.terms = "You need to accept the terms to continue."
    return e
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = { ...form, [k]: e.target.value }
    setForm(next)
    if (touched) setErrors(validate(next))
  }

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    setTouched(true)
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return
    setLoading(true)
    setTimeout(() => {
      toast.success("Account created", { description: "Next, set up your organization." })
      router.push("/setup-organization")
    }, 900)
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <StepDots step={1} total={2} />
        <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-[15px] text-muted-foreground">Start with free credits. No card required.</p>
      </div>

      <form onSubmit={submit} noValidate className="space-y-5">
        <FormField id="name" label="Full name" autoComplete="name" placeholder="Ava Mitchell" value={form.name} onChange={set("name")} error={errors.name} />
        <FormField id="email" label="Work email" type="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={set("email")} error={errors.email} />
        <div className="space-y-3">
          <FormField id="password" label="Password" type="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={set("password")} error={errors.password} />
          {form.password && (
            <div className="space-y-2" aria-live="polite">
              <div className="flex items-center gap-2">
                <div className="flex flex-1 gap-1" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i < score ? strengthColors[score] : "bg-separator")} />
                  ))}
                </div>
                <span className="w-16 text-right text-xs font-medium text-muted-foreground">{strengthLabels[score]}</span>
              </div>
              <ul className="grid grid-cols-2 gap-1 text-xs">
                {rules.map((r) => {
                  const ok = r.test(form.password)
                  return (
                    <li key={r.label} className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-muted-foreground")}>
                      {ok ? <Check className="size-3" /> : <X className="size-3" />} {r.label}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
        <FormField id="confirm" label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat your password" value={form.confirm} onChange={set("confirm")} error={errors.confirm} />

        <div className="space-y-2">
          <div className="flex items-start gap-2.5">
            <Checkbox
              id="terms"
              checked={terms}
              aria-invalid={!!errors.terms}
              aria-describedby={errors.terms ? "terms-error" : undefined}
              onCheckedChange={(v) => {
                setTerms(!!v)
                if (touched) setErrors(validate(form, !!v))
              }}
              className="mt-0.5"
            />
            <Label htmlFor="terms" className="text-sm leading-snug font-normal text-muted-foreground">
              I agree to the Peafox <span className="font-medium text-foreground underline underline-offset-2">Terms of Service</span> and{" "}
              <span className="font-medium text-foreground underline underline-offset-2">Privacy Policy</span>.
            </Label>
          </div>
          {errors.terms && <p id="terms-error" role="alert" className="text-[13px] text-danger">{errors.terms}</p>}
        </div>

        <Button type="submit" className="h-11 w-full rounded-xl text-[15px]" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-navy hover:underline">Sign in</Link>
      </p>
      <DemoNote />
    </div>
  )
}
