"use client"

import * as React from "react"
import { Loader2, Mail, UserRound } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SectionCard } from "@/components/shared/section-card"
import { FormField } from "@/components/shared/form-field"
import { useAppState } from "@/providers/app-state"
import { currentUser } from "@/lib/mock-data"
import { initials } from "@/lib/format"

const TIMEZONES = ["UTC", "America/Los_Angeles", "America/New_York", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Singapore", "Australia/Sydney"]

export function ProfileTab() {
  const { audit, org } = useAppState()
  const [form, setForm] = React.useState({ name: currentUser.name, title: "Head of Platform", tz: "America/Los_Angeles" })
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (form.name.trim().length < 2 || form.name.trim().length > 60) er.name = "Name must be 2–60 characters."
    if (form.title.length > 60) er.title = "Keep the job title under 60 characters."
    setErrors(er)
    if (Object.keys(er).length) return
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      toast.success("Profile updated", { description: "Stored locally for this demo session only." })
      audit({ action: "Profile updated", resource: currentUser.email, description: `Name, title and timezone (${form.tz}).`, category: "member" })
    }, 500)
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <SectionCard title="Your profile" icon={UserRound} tone="navy" description={`How you appear to other members of ${org.name}.`}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <span className="grid size-20 place-items-center rounded-3xl bg-[#172B4D] text-2xl font-semibold text-white ring-4 ring-gold/25 dark:bg-icon-navy-bg dark:text-icon-navy" aria-hidden>
              {initials(form.name || "?")}
            </span>
            <span className="text-xs text-muted-foreground">Initials avatar</span>
          </div>
          <div className="grid flex-1 gap-5 md:grid-cols-2">
            <FormField id="p-name" label="Full name" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors({ ...errors, name: "" }) }} error={errors.name} autoComplete="name" />
            <FormField id="p-title" label="Job title" value={form.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setErrors({ ...errors, title: "" }) }} error={errors.title} />
            <FormField id="p-email" label="Email" value={currentUser.email} readOnly aria-readonly hint={<span className="inline-flex items-center gap-1"><Mail className="size-3.5" /> Managed by your sign-in provider.</span>} className="bg-surface text-muted-foreground" />
            <div className="space-y-2">
              <Label htmlFor="p-tz" className="text-[13px] font-medium">Timezone</Label>
              <Select value={form.tz} onValueChange={(v) => setForm({ ...form, tz: v })}>
                <SelectTrigger id="p-tz" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((t) => <SelectItem key={t} value={t}>{t.replace("_", " ")}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-[13px] text-muted-foreground">Used for your notification schedule. Reports stay in UTC.</p>
            </div>
          </div>
        </div>
      </SectionCard>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />} Save profile
        </Button>
      </div>
    </form>
  )
}
