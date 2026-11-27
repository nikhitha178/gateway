"use client"

import * as React from "react"
import { AlertTriangle, CheckCircle2, FlaskConical, Hammer, Rocket } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { FormField } from "@/components/shared/form-field"
import { CopyButton } from "@/components/shared/copy-button"
import { useAppState } from "@/providers/app-state"
import type { ApiKey } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export const SCOPES = [
  { id: "chat", label: "Chat completions", hint: "/v1/chat/completions" },
  { id: "embeddings", label: "Embeddings", hint: "/v1/embeddings" },
  { id: "images", label: "Images", hint: "/v1/images" },
  { id: "audio", label: "Audio", hint: "/v1/audio" },
]

const ENVS: { id: ApiKey["environment"]; label: string; desc: string; icon: typeof Rocket }[] = [
  { id: "production", label: "Production", desc: "Live traffic, billed", icon: Rocket },
  { id: "staging", label: "Staging", desc: "Pre-release testing", icon: FlaskConical },
  { id: "development", label: "Development", desc: "Local experiments", icon: Hammer },
]

export function CreateKeyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { keys, createKey } = useAppState()
  const [name, setName] = React.useState("")
  const [env, setEnv] = React.useState<ApiKey["environment"]>("production")
  const [scopes, setScopes] = React.useState<string[]>(["chat"])
  const [limit, setLimit] = React.useState("")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [secret, setSecret] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) {
      setName("")
      setEnv("production")
      setScopes(["chat"])
      setLimit("")
      setErrors({})
      setSecret(null)
    }
  }, [open])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    const n = name.trim()
    if (n.length < 3 || n.length > 40) er.name = "Name must be 3–40 characters."
    else if (!/^[a-zA-Z0-9 _-]+$/.test(n)) er.name = "Use letters, numbers, spaces, dashes or underscores."
    else if (keys.some((k) => k.name.toLowerCase() === n.toLowerCase())) er.name = "A key with this name already exists."
    if (scopes.length === 0) er.scopes = "Select at least one scope."
    if (limit && (!Number.isFinite(Number(limit)) || Number(limit) < 1)) er.limit = "Limit must be a positive amount."
    setErrors(er)
    if (Object.keys(er).length) return
    const created = createKey({ name: n, environment: env, scopes, monthlyLimit: limit ? Number(limit) : null })
    setSecret(created.secret)
    toast.success(`API key “${n}” created`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" onInteractOutside={(e) => secret && e.preventDefault()}>
        {secret ? (
          <div className="space-y-6">
            <DialogHeader>
              <div className="mb-2 grid size-11 place-items-center rounded-2xl bg-success-soft text-success">
                <CheckCircle2 className="size-5" />
              </div>
              <DialogTitle>Save your API key</DialogTitle>
              <DialogDescription>Copy this secret and store it somewhere safe, like a secrets manager.</DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-xl border bg-surface p-3">
              <code className="min-w-0 flex-1 font-mono text-[13px] break-all" aria-label="API key secret">{secret}</code>
              <CopyButton value={secret} label="API key copied" />
            </div>
            <p className="flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-sm text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              For your security, this key won’t be shown again. If you lose it, revoke it and create a new one.
            </p>
            <p className="text-xs text-muted-foreground">Demo key generated in your browser — it does not authenticate against any real service.</p>
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6" noValidate>
            <DialogHeader>
              <DialogTitle>Create API key</DialogTitle>
              <DialogDescription>Keys authenticate requests to every model in the Peafox marketplace.</DialogDescription>
            </DialogHeader>

            <FormField id="key-name" label="Key name" placeholder="e.g. production-api" value={name} onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: "" })) }} error={errors.name} hint="Only visible to members of your organization." autoFocus />

            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">Environment</legend>
              <RadioGroup value={env} onValueChange={(v) => setEnv(v as ApiKey["environment"])} className="grid gap-2 sm:grid-cols-3">
                {ENVS.map((e) => (
                  <Label
                    key={e.id}
                    htmlFor={`env-${e.id}`}
                    className={cn("relative flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 font-normal transition-colors hover:bg-surface", env === e.id && "border-navy bg-navy-soft/50")}
                  >
                    <RadioGroupItem id={`env-${e.id}`} value={e.id} className="absolute top-3 right-3" />
                    <e.icon className="size-4 text-navy" />
                    <span className="text-sm font-medium">{e.label}</span>
                    <span className="text-xs text-muted-foreground">{e.desc}</span>
                  </Label>
                ))}
              </RadioGroup>
            </fieldset>

            <fieldset aria-describedby={errors.scopes ? "scopes-err" : undefined}>
              <legend className="mb-2 text-[13px] font-medium">Scopes</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {SCOPES.map((s) => (
                  <Label key={s.id} htmlFor={`scope-${s.id}`} className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 font-normal hover:bg-surface">
                    <Checkbox
                      id={`scope-${s.id}`}
                      checked={scopes.includes(s.id)}
                      onCheckedChange={(v) => {
                        setScopes((cur) => (v ? [...cur, s.id] : cur.filter((x) => x !== s.id)))
                        setErrors((x) => ({ ...x, scopes: "" }))
                      }}
                      className="mt-0.5"
                    />
                    <span>
                      <span className="block text-sm font-medium">{s.label}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">{s.hint}</span>
                    </span>
                  </Label>
                ))}
              </div>
              {errors.scopes && <p id="scopes-err" role="alert" className="mt-2 text-[13px] text-danger">{errors.scopes}</p>}
            </fieldset>

            <div className="space-y-2">
              <Label htmlFor="key-limit" className="text-[13px] font-medium">Monthly spend limit <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground">$</span>
                <Input id="key-limit" inputMode="decimal" placeholder="No limit" value={limit} onChange={(e) => { setLimit(e.target.value.replace(/[^\d.]/g, "")); setErrors((x) => ({ ...x, limit: "" })) }} aria-invalid={!!errors.limit} className="h-11 rounded-xl pl-7 tabular" />
              </div>
              {errors.limit && <p role="alert" className="text-[13px] text-danger">{errors.limit}</p>}
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit">Create key</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
