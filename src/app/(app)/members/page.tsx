"use client"

import * as React from "react"
import { Check, Code2, Crown, Eye, Lock, Mail, MoreHorizontal, Send, ShieldCheck, Trash2, UserCog, UserPlus, Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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
import { PageHeader } from "@/components/shared/page-header"
import { SectionCard } from "@/components/shared/section-card"
import { StatCard } from "@/components/shared/stat-card"
import { StatusBadge } from "@/components/shared/status-badge"
import { EmptyState } from "@/components/shared/empty-state"
import { SearchInput } from "@/components/shared/search-input"
import { FormField } from "@/components/shared/form-field"
import { IconTile, type IconTone } from "@/components/shared/icon-tile"
import { DataTable, Td, Th, Tr } from "@/components/shared/data-table"
import { PersonAvatar, relative } from "@/components/access/shared"
import { useAppState } from "@/providers/app-state"
import { permissions, rolePermissions, type Member, type PermissionId, type Role } from "@/lib/gateway-data"
import { currentUser } from "@/lib/mock-data"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

const ROLES: Role[] = ["Owner", "Admin", "Developer", "Billing", "Viewer"]
const EDITABLE_ROLES: Role[] = ["Admin", "Developer", "Billing", "Viewer"]

const roleMeta: Record<Role, { icon: LucideIcon; tone: IconTone; description: string }> = {
  Owner: { icon: Crown, tone: "solid", description: "Full control, including billing, members and deleting the organization. At least one owner is required." },
  Admin: { icon: ShieldCheck, tone: "navy", description: "Manages keys, teams, routing, guardrails, budgets and members. Cannot manage billing." },
  Developer: { icon: Code2, tone: "gold", description: "Creates and rotates API keys, reads request logs and analytics for their work." },
  Billing: { icon: Mail, tone: "info", description: "Manages the wallet, invoices and payment methods; read-only analytics." },
  Viewer: { icon: Eye, tone: "neutral", description: "Read-only access to usage and cost analytics." },
}

const groups = [...new Set(permissions.map((p) => p.group))]
const cloneMatrix = (m: Record<Role, PermissionId[]>) => Object.fromEntries(ROLES.map((r) => [r, [...m[r]]])) as Record<Role, PermissionId[]>

export default function MembersPage() {
  const { members, teams, audit } = useAppState()
  const [query, setQuery] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [removing, setRemoving] = React.useState<Member | null>(null)

  // Permissions matrix: saved vs draft
  const [saved, setSaved] = React.useState(() => cloneMatrix(rolePermissions))
  const [draft, setDraft] = React.useState(() => cloneMatrix(rolePermissions))
  const dirtyCount = ROLES.reduce((n, r) => n + permissions.filter((p) => saved[r].includes(p.id) !== draft[r].includes(p.id)).length, 0)

  const owners = members.items.filter((m) => m.role === "Owner" && m.status === "active")
  const q = query.trim().toLowerCase()
  const list = members.items.filter((m) => (roleFilter === "all" || m.role === roleFilter) && (!q || `${m.name} ${m.email}`.toLowerCase().includes(q)))

  const changeRole = (m: Member, role: Role) => {
    if (m.role === role) return
    if (m.role === "Owner" && owners.length <= 1) {
      toast.error("An organization needs at least one owner", { description: "Make someone else an owner first." })
      return
    }
    members.update(m.id, { role })
    audit({ action: "Member role changed", resource: m.email, description: `${m.role} → ${role}.`, category: "member" })
    toast.success(`${m.name} is now ${role === "Admin" ? "an" : "a"} ${role}`)
  }

  const togglePerm = (role: Role, pid: PermissionId, on: boolean) =>
    setDraft((d) => ({ ...d, [role]: on ? [...d[role], pid] : d[role].filter((x) => x !== pid) }))

  return (
    <div className="space-y-8">
      <PageHeader
        title="Members & Permissions"
        description="Invite people, choose their roles, and decide what each role can do."
        actions={<Button onClick={() => setInviteOpen(true)}><UserPlus /> Invite member</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active members" value={members.items.filter((m) => m.status === "active").length} icon={Users} hint={`${members.items.filter((m) => m.status === "invited").length} pending invites`} />
        <StatCard label="Owners & admins" value={members.items.filter((m) => m.role === "Owner" || m.role === "Admin").length} icon={ShieldCheck} hint="Can change gateway settings" />
        <StatCard label="Developers" value={members.items.filter((m) => m.role === "Developer").length} icon={Code2} tone="gold" hint="Can create API keys" />
        <StatCard label="Without a team" value={members.items.filter((m) => m.teamIds.length === 0).length} icon={UserCog} hint="Not assigned to any team" />
      </div>

      <SectionCard
        title="Members"
        description={`${list.length} of ${members.items.length}`}
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <SearchInput value={query} onChange={setQuery} placeholder="Search name or email…" label="Search members" className="sm:w-64" />
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger aria-label="Filter by role" className="h-9 w-full rounded-xl sm:w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {list.length === 0 ? (
          <EmptyState icon={Users} title="No members found" description="Try another name or role." action={<Button variant="outline" onClick={() => { setQuery(""); setRoleFilter("all") }}>Clear filters</Button>} />
        ) : (
          <DataTable minWidth={820}>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Role</Th>
                <Th>Teams</Th>
                <Th>Last active</Th>
                <Th>Status</Th>
                <Th><span className="sr-only">Actions</span></Th>
              </tr>
            </thead>
            <tbody>
              {list.map((m) => {
                const isYou = m.name === currentUser.name
                return (
                  <Tr key={m.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <PersonAvatar name={m.name} />
                        <div className="min-w-0">
                          <div className="font-medium">{m.name}{isYou && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Select value={m.role} onValueChange={(r) => changeRole(m, r as Role)} disabled={isYou}>
                        <SelectTrigger aria-label={`Role for ${m.name}`} size="sm" className="w-32 rounded-lg"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </Td>
                    <Td className="text-muted-foreground">
                      {m.teamIds.length ? (
                        <div className="flex flex-wrap gap-1">
                          {m.teamIds.map((t) => {
                            const team = teams.get(t)
                            return team ? <span key={t} className="inline-flex items-center gap-1 rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-medium text-foreground"><span className="size-1.5 rounded-full" style={{ background: team.color }} />{team.name}</span> : null
                          })}
                        </div>
                      ) : "—"}
                    </Td>
                    <Td className="whitespace-nowrap text-muted-foreground">{m.status === "invited" ? "Not joined yet" : relative(m.lastActive)}</Td>
                    <Td><StatusBadge tone={m.status === "invited" ? "info" : "success"}>{m.status === "invited" ? "Invited" : "Active"}</StatusBadge></Td>
                    <Td align="right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.name}`} disabled={isYou}><MoreHorizontal /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          {m.status === "invited" && (
                            <DropdownMenuItem
                              onSelect={() => {
                                audit({ action: "Invite resent", resource: m.email, description: `Role: ${m.role}.`, category: "member" })
                                toast.success(`Invite resent to ${m.email}`, { description: "Demo — no email is sent." })
                              }}
                            >
                              <Send /> Resend invite
                            </DropdownMenuItem>
                          )}
                          {m.status === "invited" && <DropdownMenuSeparator />}
                          <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(m)}><Trash2 /> {m.status === "invited" ? "Cancel invite" : "Remove member"}</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </Td>
                  </Tr>
                )
              })}
            </tbody>
          </DataTable>
        )}
      </SectionCard>

      {/* Roles */}
      <section className="space-y-4" aria-labelledby="roles-heading">
        <div>
          <h2 id="roles-heading" className="text-[15px] font-semibold tracking-tight">Roles</h2>
          <p className="text-sm text-muted-foreground">Every member has exactly one role in the organization.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {ROLES.map((r) => (
            <article key={r} className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <IconTile icon={roleMeta[r].icon} tone={roleMeta[r].tone} />
                <span className="text-xs text-muted-foreground tabular">{members.items.filter((m) => m.role === r).length} people</span>
              </div>
              <h3 className="font-semibold">{r}</h3>
              <p className="text-sm text-muted-foreground">{roleMeta[r].description}</p>
              <p className="mt-auto text-xs font-medium text-icon-navy">{draft[r].length} of {permissions.length} permissions</p>
            </article>
          ))}
        </div>
      </section>

      {/* Permission matrix */}
      <SectionCard title="Permissions" description="What each role can do. The Owner role always has every permission." icon={ShieldCheck} tone="navy">
        <DataTable minWidth={760}>
          <thead>
            <tr>
              <Th>Permission</Th>
              {ROLES.map((r) => (
                <Th key={r} align="center">
                  <span className="inline-flex items-center gap-1">{r}{r === "Owner" && <Lock className="size-3" aria-label="locked" />}</span>
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <React.Fragment key={g}>
                <tr>
                  <td colSpan={ROLES.length + 1} className="border-b bg-surface/60 px-0 py-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    <span className="pl-2">{g}</span>
                  </td>
                </tr>
                {permissions.filter((p) => p.group === g).map((p) => (
                  <Tr key={p.id}>
                    <Td>
                      <div className="font-medium">{p.label}</div>
                      <code className="font-mono text-[11px] text-muted-foreground">{p.id}</code>
                    </Td>
                    {ROLES.map((r) => {
                      const on = draft[r].includes(p.id)
                      const changed = saved[r].includes(p.id) !== on
                      return (
                        <Td key={r} align="center">
                          {r === "Owner" ? (
                            <span className="inline-grid size-6 place-items-center rounded-md bg-icon-navy-bg text-icon-navy" aria-label={`Owner: ${p.label} (always on)`}>
                              <Check className="size-3.5" strokeWidth={2.25} />
                            </span>
                          ) : (
                            <span className={cn("inline-grid place-items-center rounded-md p-1", changed && "bg-icon-gold-bg ring-1 ring-gold/40")}>
                              <Checkbox checked={on} onCheckedChange={(c) => togglePerm(r, p.id, !!c)} aria-label={`${r}: ${p.label}`} />
                            </span>
                          )}
                        </Td>
                      )
                    })}
                  </Tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </DataTable>
        <div className={cn("mt-4 flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between", dirtyCount ? "border-gold/40 bg-icon-gold-bg/60" : "bg-surface/50")} role="status">
          <p className="text-sm">{dirtyCount ? <><span className="font-semibold">{dirtyCount} unsaved change{dirtyCount === 1 ? "" : "s"}</span> <span className="text-muted-foreground">— highlighted in gold</span></> : <span className="text-muted-foreground">All permissions saved. Changes apply to every member with that role (simulated).</span>}</p>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={!dirtyCount} onClick={() => setDraft(cloneMatrix(saved))}>Discard</Button>
            <Button
              disabled={!dirtyCount}
              onClick={() => {
                const changedRoles = EDITABLE_ROLES.filter((r) => permissions.some((p) => saved[r].includes(p.id) !== draft[r].includes(p.id)))
                setSaved(cloneMatrix(draft))
                audit({ action: "Role permissions updated", resource: changedRoles.join(", "), description: `${dirtyCount} permission change${dirtyCount === 1 ? "" : "s"}.`, category: "security" })
                toast.success("Permissions saved", { description: `Updated ${changedRoles.join(", ")}.` })
              }}
            >
              Save changes
            </Button>
          </div>
        </div>
      </SectionCard>

      <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} />

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{removing?.status === "invited" ? `Cancel invite for ${removing?.email}?` : `Remove ${removing?.name}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.status === "invited"
                ? "The invitation link will stop working."
                : "They lose access to the organization immediately. API keys they own keep working until you revoke or reassign them."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!removing) return
                if (removing.role === "Owner" && owners.length <= 1) {
                  toast.error("You can’t remove the last owner")
                  return
                }
                members.remove(removing.id)
                audit({ action: removing.status === "invited" ? "Invite cancelled" : "Member removed", resource: removing.email, description: `Role was ${removing.role}.`, category: "member" })
                toast.success(removing.status === "invited" ? "Invite cancelled" : `${removing.name} removed`)
                setRemoving(null)
              }}
            >
              {removing?.status === "invited" ? "Cancel invite" : "Remove member"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { members, teams, audit } = useAppState()
  const [email, setEmail] = React.useState("")
  const [name, setName] = React.useState("")
  const [role, setRole] = React.useState<Role>("Developer")
  const [teamIds, setTeamIds] = React.useState<string[]>([])
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (open) {
      setEmail("")
      setName("")
      setRole("Developer")
      setTeamIds([])
      setErrors({})
    }
  }, [open])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const em = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) errs.email = "Enter a valid email address."
    else if (members.items.some((m) => m.email.toLowerCase() === em)) errs.email = "This person is already a member or has been invited."
    if (Object.keys(errs).length) return setErrors(errs)
    const display = name.trim() || em.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    members.add({ id: `usr_${Date.now()}`, name: display, email: em, role, teamIds, lastActive: new Date().toISOString(), status: "invited" })
    audit({ action: "Member invited", resource: em, description: `Role: ${role}${teamIds.length ? ` · teams: ${teamIds.map((t) => teams.get(t)?.name).join(", ")}` : ""}.`, category: "member" })
    toast.success(`Invite sent to ${em}`, { description: "Demo — no email is actually sent." })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="space-y-6" noValidate>
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>They’ll join with the role and teams you choose.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <FormField id="invite-email" label="Email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErrors({}) }} error={errors.email} placeholder="name@company.com" autoFocus />
            <FormField id="invite-name" label="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} placeholder="Taken from the email if empty" />
            <div className="space-y-2">
              <Label htmlFor="invite-role" className="text-[13px]">Role</Label>
              <Select value={role} onValueChange={(r) => setRole(r as Role)}>
                <SelectTrigger id="invite-role" className="h-11 w-full rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-[13px] text-muted-foreground">{roleMeta[role].description}</p>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-[13px] font-medium">Teams</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {teams.items.map((t) => (
                  <label key={t.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm hover:bg-surface">
                    <Checkbox checked={teamIds.includes(t.id)} onCheckedChange={(c) => setTeamIds((s) => (c ? [...s, t.id] : s.filter((x) => x !== t.id)))} />
                    <span className="size-2 rounded-full" style={{ background: t.color }} />
                    {t.name}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit"><Send /> Send invite</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
