"use client"

import Link from "next/link"
import { AlertTriangle, ArrowRight, Building2, KeySquare, Lock, SlidersHorizontal, UserCog, UserRound } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/shared/page-header"
import { IconTile } from "@/components/shared/icon-tile"
import { GeneralTab } from "@/components/settings/general-tab"
import { ProfileTab } from "@/components/settings/profile-tab"
import { PreferencesTab } from "@/components/settings/preferences-tab"
import { SecurityTab } from "@/components/settings/security-tab"
import { DangerTab } from "@/components/settings/danger-tab"
import { useAppState } from "@/providers/app-state"

const TABS = [
  { id: "general", label: "Organization", icon: Building2 },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "security", label: "Security", icon: Lock },
  { id: "danger", label: "Danger zone", icon: AlertTriangle },
]

const RELATED = [
  { href: "/members", icon: UserCog, title: "Members & Permissions", body: "Invite people, assign roles and review what each role can do." },
  { href: "/settings/byok", icon: KeySquare, title: "BYOK Configuration", body: "Connect your own provider credentials instead of Peafox-managed keys." },
]

export default function SettingsPage() {
  const { org } = useAppState()
  return (
    <div className="space-y-8">
      <PageHeader title="General Settings" description={`Organization details, your profile, display preferences and security for ${org.name}. Changes are kept for this demo session only.`} />

      <div className="grid gap-3 sm:grid-cols-2">
        {RELATED.map((r) => (
          <Link key={r.href} href={r.href} className="group flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift">
            <IconTile icon={r.icon} tone="navy" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{r.title}</span>
              <span className="block text-[13px] text-muted-foreground">{r.body}</span>
            </span>
            <ArrowRight className="mt-1 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        ))}
      </div>

      <Tabs defaultValue="general" className="gap-6">
        <div className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="h-10">
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="px-3">
                <t.icon /> {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div className="max-w-4xl">
          <TabsContent value="general"><GeneralTab /></TabsContent>
          <TabsContent value="profile"><ProfileTab /></TabsContent>
          <TabsContent value="preferences"><PreferencesTab /></TabsContent>
          <TabsContent value="security"><SecurityTab /></TabsContent>
          <TabsContent value="danger"><DangerTab /></TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
