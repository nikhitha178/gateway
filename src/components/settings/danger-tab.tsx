"use client"

import * as React from "react"
import { ArrowRightLeft, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { useAppState } from "@/providers/app-state"
import { members } from "@/lib/gateway-data"

export function DangerTab() {
  const { org } = useAppState()
  const [transferOpen, setTransferOpen] = React.useState(false)
  const [newOwner, setNewOwner] = React.useState("")
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [confirm, setConfirm] = React.useState("")
  const candidates = members.filter((m) => m.role !== "Owner")

  return (
    <section className="rounded-2xl border border-danger/30 bg-card shadow-soft" aria-labelledby="danger-title">
      <header className="px-6 pt-5">
        <h2 id="danger-title" className="text-[15px] font-semibold tracking-tight text-danger">Danger zone</h2>
        <p className="text-sm text-muted-foreground">These actions affect everyone in {org.name}.</p>
      </header>
      <div className="divide-y px-6 pb-2">
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">Transfer ownership</p>
            <p className="text-[13px] text-muted-foreground">Make another member the owner. You’ll become an Admin.</p>
          </div>
          <Button variant="outline" onClick={() => { setNewOwner(""); setTransferOpen(true) }}><ArrowRightLeft /> Transfer</Button>
        </div>
        <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">Delete organization</p>
            <p className="text-[13px] text-muted-foreground">Permanently delete keys, logs, and billing history. This can’t be undone.</p>
          </div>
          <Button variant="destructive" onClick={() => { setConfirm(""); setDeleteOpen(true) }}><Trash2 /> Delete organization</Button>
        </div>
      </div>

      <AlertDialog open={transferOpen} onOpenChange={setTransferOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Transfer ownership</AlertDialogTitle>
            <AlertDialogDescription>The new owner gets full control over billing, members and deletion.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="new-owner" className="text-[13px] font-medium">New owner</Label>
            <Select value={newOwner} onValueChange={setNewOwner}>
              <SelectTrigger id="new-owner" className="h-11 w-full rounded-xl"><SelectValue placeholder="Select a member" /></SelectTrigger>
              <SelectContent>
                {candidates.map((m) => <SelectItem key={m.email} value={m.email}>{m.name} · {m.role}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!newOwner}
              onClick={() => toast.success("Ownership transfer requested", { description: `Demo — ${candidates.find((m) => m.email === newOwner)?.name} would receive a confirmation email.` })}
            >
              Transfer ownership
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {org.name}?</AlertDialogTitle>
            <AlertDialogDescription>All API keys stop working immediately and data is permanently removed after 30 days.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-delete" className="text-[13px]">
              Type <span className="font-mono font-semibold">{org.slug}</span> to confirm
            </Label>
            <Input id="confirm-delete" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" className="h-11 rounded-xl font-mono" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={confirm !== org.slug}
              onClick={() => toast("Deletion not performed", { description: "This is a demo — your organization is safe." })}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
