"use client"

import * as React from "react"
import { AlertTriangle, CheckCircle2, FlaskConical } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { KeyFormFields, emptyKeyForm, validateKeyForm, type KeyFormValues } from "@/components/keys/key-form"
import { SecretReveal } from "@/components/keys/secret-reveal"
import { useAppState } from "@/providers/app-state"
import { currentUser } from "@/lib/mock-data"

export function CreateKeyDialog({ open, onOpenChange, defaultTeamId }: { open: boolean; onOpenChange: (o: boolean) => void; defaultTeamId?: string }) {
  const { keys, createKey, teams } = useAppState()
  const [v, setV] = React.useState<KeyFormValues>(() => emptyKeyForm(currentUser.name, defaultTeamId ?? "team_platform"))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [created, setCreated] = React.useState<{ name: string; secret: string } | null>(null)

  React.useEffect(() => {
    if (open) {
      setV(emptyKeyForm(currentUser.name, defaultTeamId ?? "team_platform"))
      setErrors({})
      setCreated(null)
    }
  }, [open, defaultTeamId])

  const set = (patch: Partial<KeyFormValues>) => {
    setV((x) => ({ ...x, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      Object.keys(patch).forEach((k) => delete next[k === "expiryDate" ? "expiry" : k === "allTeamModels" ? "models" : k])
      return next
    })
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const res = validateKeyForm(v, keys.map((k) => k.name), (id) => teams.get(id)?.models ?? [])
    if (!res.input) {
      setErrors(res.errors)
      toast.error("Check the highlighted fields")
      return
    }
    const { key, secret } = createKey(res.input)
    setCreated({ name: key.name, secret })
    toast.success(`Key “${key.name}” created`, { description: "Demo key — it can’t authenticate real requests." })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        {created ? (
          <div className="space-y-6">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-5 text-success" /> Save your key
              </DialogTitle>
              <DialogDescription>
                “{created.name}” is ready. Copy the secret now — for your security it’s shown only once.
              </DialogDescription>
            </DialogHeader>
            <SecretReveal secret={created.secret} />
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>I’ve saved it</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-6" noValidate>
            <DialogHeader>
              <DialogTitle>Create virtual API key</DialogTitle>
              <DialogDescription>Scope a key to a team, a set of models, a budget and rate limits.</DialogDescription>
            </DialogHeader>
            <div className="flex items-start gap-2.5 rounded-lg bg-info-soft px-3 py-2.5 text-[13px] text-info">
              <FlaskConical className="mt-0.5 size-4 shrink-0" />
              Demo environment: the generated key is random text and can’t call any model.
            </div>
            <KeyFormFields v={v} set={set} errors={errors} idPrefix="new-key" />
            {Object.keys(errors).length > 0 && (
              <p className="flex items-center gap-2 text-[13px] text-danger" role="alert">
                <AlertTriangle className="size-4" /> Fix {Object.keys(errors).length} field{Object.keys(errors).length === 1 ? "" : "s"} above to continue.
              </p>
            )}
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
