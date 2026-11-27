"use client"

import { AlertTriangle, Building2, Lock, SlidersHorizontal, Users } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/shared/page-header"
import { GeneralTab } from "@/components/settings/general-tab"
import { MembersTab } from "@/components/settings/members-tab"
import { PreferencesTab } from "@/components/settings/preferences-tab"
import { SecurityTab } from "@/components/settings/security-tab"
import { DangerTab } from "@/components/settings/danger-tab"
import { useAppState } from "@/providers/app-state"

const TABS = [
  { id: "general", label: "General", icon: Building2 },
  { id: "members", label: "Members", icon: Users },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "security", label: "Security", icon: Lock },
  { id: "danger", label: "Danger zone", icon: AlertTriangle },
]

export default function SettingsPage() {
  const { org } = useAppState()
  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description={`Manage ${org.name}’s profile, members, preferences and security.`} />
      <Tabs defaultValue="general" className="gap-6">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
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
          <TabsContent value="members"><MembersTab /></TabsContent>
          <TabsContent value="preferences"><PreferencesTab /></TabsContent>
          <TabsContent value="security"><SecurityTab /></TabsContent>
          <TabsContent value="danger"><DangerTab /></TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
