"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/shared/form-field"
import { ProviderAvatar } from "@/components/shared/provider-avatar"
import { regions, slugOk } from "@/components/gateway/shared"
import type { Deployment, DeploymentType } from "@/lib/gateway-data"
import { modelById, models, providerById, type Model } from "@/lib/mock-data"
import { usd } from "@/lib/format"

const typeOf = (m: Model): DeploymentType =>
  m.category === "Embeddings" ? "embedding" : m.category === "Image" ? "image" : m.category === "Reasoning" ? "reasoning" : m.categories.includes("Vision") && m.categories.includes("Audio") ? "multimodal" : m.category === "Audio" ? "audio" : "chat"

export interface DeploymentDraft {
  modelId: string
  name: string
  publicName: string
  providerModel: string
  region: string
  rpm: string
}

const emptyDraft: DeploymentDraft = { modelId: "", name: "", publicName: "", providerModel: "", region: "us-east-1", rpm: "" }

export function DeploymentDialog({
  open,
  onOpenChange,
  editing,
  existing,
  onSave,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  /** deployment being edited, or null for "add" */
  editing: Deployment | null
  existing: Deployment[]
  onSave: (d: Omit<Deployment, "id" | "updated" | "updatedBy" | "status" | "health">) => void
}) {
  const [draft, setDraft] = React.useState<DeploymentDraft>(emptyDraft)
  const [touched, setTouched] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    setTouched(false)
    setDraft(
      editing
        ? { modelId: editing.modelId, name: editing.name, publicName: editing.publicName, providerModel: editing.providerModel, region: editing.region, rpm: editing.rpm ? String(editing.rpm) : "" }
        : emptyDraft,
    )
  }, [open, editing])

  const model = draft.modelId ? modelById(draft.modelId) : undefined
  const set = (patch: Partial<DeploymentDraft>) => setDraft((d) => ({ ...d, ...patch }))

  const pickModel = (id: string) => {
    const m = modelById(id)!
    const suffix = draft.region.split("-")[0] === "global" ? "global" : "prod"
    set({
      modelId: id,
      publicName: draft.publicName || id,
      name: draft.name || `${id}-${suffix}`,
      providerModel: `${m.providerId === "meta" ? "together_ai" : m.providerId === "google" ? "vertex_ai" : m.providerId}/${id}`,
    })
  }

  const rpmN = Number(draft.rpm)
  const errors = {
    modelId: !draft.modelId ? "Choose a marketplace model to deploy." : "",
    name: !draft.name.trim()
      ? "Deployment name is required."
      : !slugOk(draft.name.trim())
        ? "Use 2–48 lowercase letters, numbers, dashes, dots or underscores."
        : existing.some((d) => d.name === draft.name.trim() && d.id !== editing?.id)
          ? "A deployment with this name already exists."
          : "",
    publicName: !draft.publicName.trim() ? "Public model name is required." : !slugOk(draft.publicName.trim()) ? "Use lowercase letters, numbers, dashes, dots or underscores." : "",
    providerModel: !/^[a-z_]+\/[\w.\-:]+$/i.test(draft.providerModel.trim()) ? "Format: provider/model-id" : "",
    rpm: draft.rpm.trim() && (!Number.isInteger(rpmN) || rpmN < 1 || rpmN > 100000) ? "Enter a whole number between 1 and 100,000." : "",
  }
  const valid = Object.values(errors).every((e) => !e)
  const err = (k: keyof typeof errors) => (touched ? errors[k] || undefined : undefined)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid || !model) return
    onSave({
      name: draft.name.trim(),
      publicName: draft.publicName.trim(),
      modelId: model.id,
      providerId: model.providerId,
      providerModel: draft.providerModel.trim(),
      type: typeOf(model),
      region: draft.region,
      rpm: draft.rpm.trim() ? rpmN : null,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-6" noValidate>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Add deployment"}</DialogTitle>
            <DialogDescription>A deployment makes a marketplace model callable through the gateway under a public model name. Saved locally for this demo.</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="dep-model" className="text-[13px] font-medium">Marketplace model</Label>
            <Select value={draft.modelId} onValueChange={pickModel} disabled={!!editing}>
              <SelectTrigger id="dep-model" className="h-11 w-full rounded-xl" aria-invalid={!!err("modelId")}>
                <SelectValue placeholder="Choose a model…" />
              </SelectTrigger>
              <SelectContent>
                {models.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    <ProviderAvatar providerId={m.providerId} size="sm" /> {m.name} · {providerById(m.providerId).name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("modelId") && <p role="alert" className="text-[13px] text-danger">{err("modelId")}</p>}
            {model && (
              <p className="text-[13px] text-muted-foreground">
                {usd(model.inputPrice)} in / {model.outputPrice ? `${usd(model.outputPrice)} out` : "—"} per 1M tokens · availability: {model.availability}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="dep-name" label="Deployment name" placeholder="gpt-4o-prod" value={draft.name} onChange={(e) => set({ name: e.target.value })} error={err("name")} />
            <FormField id="dep-public" label="Public model name" placeholder="gpt-4o" value={draft.publicName} onChange={(e) => set({ publicName: e.target.value })} error={err("publicName")} hint="What clients send as model" />
          </div>
          <FormField id="dep-provider-model" label="Provider model identifier" className="font-mono text-sm" placeholder="openai/gpt-4o" value={draft.providerModel} onChange={(e) => set({ providerModel: e.target.value })} error={err("providerModel")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dep-region" className="text-[13px] font-medium">Region</Label>
              <Select value={draft.region} onValueChange={(v) => set({ region: v })}>
                <SelectTrigger id="dep-region" className="h-11 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <FormField id="dep-rpm" label="RPM limit (optional)" inputMode="numeric" placeholder="No limit" value={draft.rpm} onChange={(e) => set({ rpm: e.target.value })} error={err("rpm")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save changes" : "Add deployment"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
