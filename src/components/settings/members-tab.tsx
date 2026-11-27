"use client"

import * as React from "react"
import { Trash2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SectionCard } from "@/components/shared/section-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { SearchInput } from "@/components/shared/search-input"
import { FormField } from "@/components/shared/form-field"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { members as seed, NOW } from "@/lib/mock-data"
import { dateFmt, initials } from "@/lib/format"

const ROLES = ["Admin", "Developer", "Billing", "Viewer"] as const
const roleDesc: Record<string, string> = {
  Admin: "Manage members, keys and settings",
  Developer: "Create keys and view usage",
  Billing: "Manage wallet and invoices",
  Viewer: "Read-only access",
}

interface Member {
  name: string
  email: string
  role: string
  lastActive: string
  pending?: boolean
}

function lastSeen(iso: string) {
  const h = Math.floor((NOW - new Date(iso).getTime()) / 3_600_000)
  if (h < 1) return "Active now"
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return d < 30 ? `${d}d ago` : dateFmt(iso)
}

export function MembersTab() {
  const [list, setList] = React.useState<Member[]>(seed)
  const [query, setQuery] = React.useState("")
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [role, setRole] = React.useState<string>("Developer")
  const [error, setError] = React.useState("")
  const [removing, setRemoving] = React.useState<Member | null>(null)

  const rows = list.filter((m) => {
    const q = query.toLowerCase().trim()
    return !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
  })

  const invite = (e: React.FormEvent) => {
    e.preventDefault()
    const v = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return setError("Enter a valid email address.")
    if (list.some((m) => m.email.toLowerCase() === v)) return setError("This person is already a member or invited.")
    setList((l) => [...l, { name: v.split("@")[0], email: v, role, lastActive: new Date(NOW).toISOString(), pending: true }])
    toast.success(`Invitation sent to ${v}`, { description: "Demo — no email is delivered." })
    setEmail("")
    setError("")
    setInviteOpen(false)
  }

  return (
    <SectionCard
      title="Members"
      description={`${list.length} people have access to this organization.`}
      action={
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <UserPlus /> Invite member
        </Button>
      }
    >
      <div className="mb-4">
        <SearchInput value={query} onChange={setQuery} placeholder="Search members…" label="Search members" />
      </div>
      <DataTable minWidth={620}>
        <thead>
          <tr>
            <Th>Member</Th>
            <Th>Role</Th>
            <Th>Last active</Th>
            <Th><span className="sr-only">Actions</span></Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => {
            const owner = m.role === "Owner"
            return (
              <Tr key={m.email}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-navy-soft text-xs font-semibold text-navy">{initials(m.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-medium">
                        <span className="truncate">{m.name}</span>
                        {m.pending && <StatusBadge status="pending" dot={false}>Invited</StatusBadge>}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">{m.email}</div>
                    </div>
                  </div>
                </Td>
                <Td>
                  {owner ? (
                    <StatusBadge tone="gold" dot={false}>Owner</StatusBadge>
                  ) : (
                    <Select
                      value={m.role}
                      onValueChange={(v) => {
                        setList((l) => l.map((x) => (x.email === m.email ? { ...x, role: v } : x)))
                        toast.success(`${m.name} is now ${v}`)
                      }}
                    >
                      <SelectTrigger size="sm" className="w-32" aria-label={`Role for ${m.name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Td>
                <Td className="text-muted-foreground">{m.pending ? "Invitation pending" : lastSeen(m.lastActive)}</Td>
                <Td align="right">
                  {!owner && (
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${m.name}`} onClick={() => setRemoving(m)} className="text-muted-foreground hover:text-danger">
                      <Trash2 />
                    </Button>
                  )}
                </Td>
              </Tr>
            )
          })}
          {rows.length === 0 && (
            <tr>
              <Td colSpan={4} className="py-10 text-center text-muted-foreground">No members match “{query}”.</Td>
            </tr>
          )}
        </tbody>
      </DataTable>

      <Dialog open={inviteOpen} onOpenChange={(o) => { setInviteOpen(o); if (!o) setError("") }}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={invite} className="space-y-5" noValidate>
            <DialogHeader>
              <DialogTitle>Invite a member</DialogTitle>
              <DialogDescription>They’ll receive an email invitation to join this organization.</DialogDescription>
            </DialogHeader>
            <FormField id="invite-email" label="Email address" type="email" placeholder="name@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setError("") }} error={error} autoFocus />
            <div className="space-y-2">
              <Label htmlFor="invite-role" className="text-[13px] font-medium">Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="invite-role" className="h-11 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[13px] text-muted-foreground">{roleDesc[role]}</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <Button type="submit">Send invite</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>They’ll lose access to this organization immediately. API keys they created will keep working until revoked.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!removing) return
                setList((l) => l.filter((x) => x.email !== removing.email))
                toast(`${removing.name} removed`)
                setRemoving(null)
              }}
            >
              Remove member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SectionCard>
  )
}
