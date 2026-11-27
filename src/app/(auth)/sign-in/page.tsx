"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Globe, Loader2, Mail, Terminal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FormField } from "@/components/shared/form-field"
import { DemoNote, Divider } from "@/app/(auth)/auth-bits"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [remember, setRemember] = React.useState(true)
  const [errors, setErrors] = React.useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = React.useState(false)
  const [forgotOpen, setForgotOpen] = React.useState(false)

  const validate = () => {
    const e: typeof errors = {}
    if (!email) e.email = "Enter your email address."
    else if (!EMAIL_RE.test(email)) e.email = "Enter a valid email address."
    if (!password) e.password = "Enter your password."
    else if (password.length < 8) e.password = "Password must be at least 8 characters."
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!validate()) return
    setLoading(true)
    setTimeout(() => {
      toast.success("Welcome back", { description: "Signed in to the Peafox demo." })
      router.push("/dashboard")
    }, 900)
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-[15px] text-muted-foreground">Sign in to manage your models, keys and usage.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={() => toast("Single sign-on is a demo", { description: "No external provider is contacted." })}>
          <Globe /> Google
        </Button>
        <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={() => toast("Single sign-on is a demo", { description: "No external provider is contacted." })}>
          <Terminal /> GitHub
        </Button>
      </div>

      <Divider>or continue with email</Divider>

      <form onSubmit={submit} noValidate className="space-y-5">
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: undefined })) }}
          error={errors.email}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setErrors((x) => ({ ...x, password: undefined })) }}
          error={errors.password}
          labelAction={
            <button type="button" onClick={() => setForgotOpen(true)} className="text-[13px] font-medium text-navy hover:underline">
              Forgot password?
            </button>
          }
        />
        <div className="flex items-center gap-2">
          <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(!!v)} />
          <Label htmlFor="remember" className="text-sm font-normal">Remember me for 30 days</Label>
        </div>
        <Button type="submit" className="h-11 w-full rounded-xl text-[15px]" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New to Peafox?{" "}
        <Link href="/sign-up" className="font-medium text-navy hover:underline">Create an account</Link>
      </p>

      <DemoNote />

      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} initialEmail={email} />
    </div>
  )
}

function ForgotPasswordDialog({ open, onOpenChange, initialEmail }: { open: boolean; onOpenChange: (v: boolean) => void; initialEmail: string }) {
  const [email, setEmail] = React.useState(initialEmail)
  const [error, setError] = React.useState("")
  const [sending, setSending] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setEmail(initialEmail)
      setError("")
    }
  }, [open, initialEmail])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email)) return setError("Enter a valid email address.")
    setSending(true)
    setTimeout(() => {
      setSending(false)
      onOpenChange(false)
      toast.success("Reset link sent", { description: `If ${email} has an account, a link is on its way. (Demo — no email is sent.)` })
    }, 700)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate className="space-y-6">
          <DialogHeader>
            <span className="mb-2 grid size-11 place-items-center rounded-2xl bg-navy-soft text-navy">
              <Mail className="size-5" />
            </span>
            <DialogTitle>Reset your password</DialogTitle>
            <DialogDescription>Enter the email you use for Peafox and we’ll send you a reset link.</DialogDescription>
          </DialogHeader>
          <FormField id="reset-email" label="Email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError("") }} error={error} placeholder="you@company.com" autoFocus />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={sending}>
              {sending && <Loader2 className="animate-spin" />} Send reset link
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
