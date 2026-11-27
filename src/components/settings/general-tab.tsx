"use client"

import * as React from "react"
import { Loader2, Building2, SlidersHorizontal } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SectionCard } from "@/components/shared/section-card"
import { FormField } from "@/components/shared/form-field"
import { useAppState } from "@/providers/app-state"
import { models, providerById } from "@/lib/mock-data"

const REGIONS = [
  { id: "us-east", label: "United States (US-East)" },
  { id: "eu-west", label: "European Union (EU-West)" },
  { id: "uk", label: "United Kingdom" },
  { id: "apac", label: "Asia Pacific (Singapore)" },
]

export function GeneralTab() {
  const { org, audit } = useAppState()
  const [form, setForm] = React.useState({ name: org.name, slug: org.slug, description: "AI research and product team building assistants for logistics.", model: "claude-sonnet", region: "us-east" })
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    setForm((f) => ({ ...f, name: org.name, slug: org.slug }))
    setErrors({})
  }, [org.id, org.name, org.slug])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (form.name.trim().length < 2 || form.name.trim().length > 60) er.name = "Name must be 2–60 characters."
    if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(form.slug)) er.slug = "3–40 lowercase letters, numbers or dashes; can’t start or end with a dash."
    if (form.description.length > 280) er.description = "Keep the description under 280 characters."
    setErrors(er)
    if (Object.keys(er).length) return
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      toast.success("Organization settings saved", { description: "Stored locally for this demo session only." })
      audit({ action: "Organization settings updated", resource: form.name, description: `Slug ${form.slug} · default model ${form.model} · region ${form.region}.`, category: "organization" })
    }, 600)
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <SectionCard title="Organization profile" icon={Building2} tone="navy" description="How your organization appears to members and on invoices.">
        <div className="grid gap-5 md:grid-cols-2">
          <FormField id="org-name" label="Organization name" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors({ ...errors, name: "" }) }} error={errors.name} />
          <FormField
            id="org-slug"
            label="URL slug"
            value={form.slug}
            onChange={(e) => { setForm({ ...form, slug: e.target.value.toLowerCase() }); setErrors({ ...errors, slug: "" }) }}
            error={errors.slug}
            hint={<>console.peafox.ai/<span className="font-medium text-foreground">{form.slug || "your-org"}</span></>}
          />
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="org-desc" className="text-[13px] font-medium">Description</Label>
            <Textarea id="org-desc" rows={3} value={form.description} onChange={(e) => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: "" }) }} aria-invalid={!!errors.description} className="rounded-xl" />
            <p className={`text-[13px] ${errors.description ? "text-danger" : "text-muted-foreground"}`}>{errors.description || `${form.description.length}/280`}</p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Defaults" icon={SlidersHorizontal} tone="navy" description="Applied when a request doesn’t specify these values.">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="default-model" className="text-[13px] font-medium">Default model</Label>
            <Select value={form.model} onValueChange={(v) => setForm({ ...form, model: v })}>
              <SelectTrigger id="default-model" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {models.filter((m) => m.availability !== "unavailable" && m.outputPrice > 0).map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} <span className="text-muted-foreground">· {providerById(m.providerId).name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="data-region" className="text-[13px] font-medium">Data residency region</Label>
            <Select value={form.region} onValueChange={(v) => setForm({ ...form, region: v })}>
              <SelectTrigger id="data-region" className="h-11 w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGIONS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[13px] text-muted-foreground">Logs and prompts are stored only in this region.</p>
          </div>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />} Save changes
        </Button>
      </div>
    </form>
  )
}
