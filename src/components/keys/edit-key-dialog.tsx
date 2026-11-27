"use client"

import * as React from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { KeyFormFields, keyToForm, validateKeyForm, type KeyFormValues } from "@/components/keys/key-form"
import { useAppState } from "@/providers/app-state"
import type { VirtualKey } from "@/lib/gateway-data"

export function EditKeyDialog({ k, onClose }: { k: VirtualKey | null; onClose: () => void }) {
  const { keys, updateKey, teams } = useAppState()
  const [v, setV] = React.useState<KeyFormValues | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    setV(k ? keyToForm(k) : null)
    setErrors({})
  }, [k])

  const set = (patch: Partial<KeyFormValues>) => {
    setV((x) => (x ? { ...x, ...patch } : x))
    setErrors({})
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!k || !v) return
    const res = validateKeyForm(v, keys.filter((x) => x.id !== k.id).map((x) => x.name), (id) => teams.get(id)?.models ?? [])
    if (!res.input) return setErrors(res.errors)
    const { environment: _env, ...patch } = res.input
    void _env
    updateKey(k.id, patch)
    toast.success(`“${res.input.name}” updated`)
    onClose()
  }

  return (
    <Dialog open={!!k} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        {k && v && (
          <form onSubmit={submit} className="space-y-6" noValidate>
            <DialogHeader>
              <DialogTitle>Edit “{k.name}”</DialogTitle>
              <DialogDescription>Changes apply to new requests immediately. The secret stays the same — rotate it separately.</DialogDescription>
            </DialogHeader>
            <KeyFormFields v={v} set={set} errors={errors} idPrefix="edit-key" showEnvironment={false} />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button type="submit">Save changes</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
