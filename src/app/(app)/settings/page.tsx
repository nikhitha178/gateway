"use client"

import { AlertTriangle, Building2, Lock, SlidersHorizontal, UserRound } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/shared/page-header"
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

export default function SettingsPage() {
  const { org } = useAppState()
  return (
    <div className="space-y-8">
      <PageHeader title="General Settings" description={`Organization details, your profile, display preferences and security for ${org.name}. Changes are kept for this demo session only.`} />

      <Tabs defaultValue="general" className="gap-6">
        <div className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="h-10">
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id} className="px-3">
                <t.icon className={t.id === "danger" ? "text-danger" : "text-icon-navy"} strokeWidth={1.75} /> {t.label}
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
