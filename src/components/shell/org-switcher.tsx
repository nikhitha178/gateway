"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { toast } from "sonner"
import { useAppState } from "@/providers/app-state"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FormField } from "@/components/shared/form-field"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export function OrgSwitcher({ className }: { className?: string }) {
  const { org, orgs, setOrgId, createOrg } = useAppState()
  const [open, setOpen] = React.useState(false)
  const [dialog, setDialog] = React.useState(false)
  const [name, setName] = React.useState("")
  const [error, setError] = React.useState("")

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return setError("Organization name must be at least 2 characters.")
    createOrg(name.trim())
    toast.success(`Created “${name.trim()}”`, { description: "Switched to your new organization." })
    setName("")
    setError("")
    setDialog(false)
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label="Switch organization"
            className={cn("flex w-full items-center gap-2.5 rounded-lg border bg-background px-2.5 py-2 text-left transition-colors hover:bg-surface", className)}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-gold-soft text-[11px] font-semibold text-warning">{initials(org.name)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{org.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{org.plan} plan</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0" align="start">
          <Command>
            <CommandInput placeholder="Find organization…" />
            <CommandList>
              <CommandEmpty>No organization found.</CommandEmpty>
              <CommandGroup heading="Organizations">
                {orgs.map((o) => (
                  <CommandItem
                    key={o.id}
                    value={o.name}
                    onSelect={() => {
                      setOrgId(o.id)
                      setOpen(false)
                      toast(`Switched to ${o.name}`)
                    }}
                  >
                    <span className="grid size-6 place-items-center rounded-md bg-surface text-[10px] font-semibold">{initials(o.name)}</span>
                    <span className="flex-1 truncate">{o.name}</span>
                    {o.id === org.id && <Check className="size-4" />}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  onSelect={() => {
                    setOpen(false)
                    setDialog(true)
                  }}
                >
                  <Plus className="size-4" /> Create organization
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit} className="space-y-6">
            <DialogHeader>
              <DialogTitle>Create organization</DialogTitle>
              <DialogDescription>Organizations keep billing, API keys and members separate.</DialogDescription>
            </DialogHeader>
            <FormField id="new-org" label="Organization name" placeholder="Acme Inc." value={name} onChange={(e) => { setName(e.target.value); setError("") }} error={error} autoFocus />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialog(false)}>Cancel</Button>
              <Button type="submit">Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
