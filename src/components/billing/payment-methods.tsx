"use client"

import * as React from "react"
import { CreditCard, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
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
import { FormField } from "@/components/shared/form-field"

export interface Card {
  id: string
  brand: string
  last4: string
  expiry: string
  default: boolean
}

function detectBrand(num: string) {
  if (/^4/.test(num)) return "Visa"
  if (/^(5[1-5]|2[2-7])/.test(num)) return "Mastercard"
  if (/^3[47]/.test(num)) return "Amex"
  return "Card"
}

function AddCardDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (o: boolean) => void; onAdd: (c: Card) => void }) {
  const [form, setForm] = React.useState({ name: "", number: "", expiry: "", cvc: "" })
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (open) {
      setForm({ name: "", number: "", expiry: "", cvc: "" })
      setErrors({})
    }
  }, [open])

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value
    if (k === "number") v = v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ")
    if (k === "expiry") {
      v = v.replace(/\D/g, "").slice(0, 4)
      if (v.length > 2) v = `${v.slice(0, 2)}/${v.slice(2)}`
    }
    if (k === "cvc") v = v.replace(/\D/g, "").slice(0, 4)
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((er) => ({ ...er, [k]: "" }))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    const digits = form.number.replace(/\s/g, "")
    if (form.name.trim().length < 2) er.name = "Enter the name on the card."
    if (!/^\d{15,16}$/.test(digits)) er.number = "Card number must be 15–16 digits."
    const m = form.expiry.match(/^(\d{2})\/(\d{2})$/)
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) er.expiry = "Use MM/YY format."
    else if (Number(m[2]) < 26) er.expiry = "Card has expired."
    if (!/^\d{3,4}$/.test(form.cvc)) er.cvc = "CVC must be 3–4 digits."
    setErrors(er)
    if (Object.keys(er).length) return
    onAdd({ id: `pm_${digits.slice(-4)}_${form.expiry.replace("/", "")}`, brand: detectBrand(digits), last4: digits.slice(-4), expiry: form.expiry, default: false })
    onOpenChange(false)
    toast.success("Card added", { description: "Demo only — card details were not stored or sent anywhere." })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>Add payment card</DialogTitle>
            <DialogDescription>Demo form — nothing you enter leaves this browser tab.</DialogDescription>
          </DialogHeader>
          <FormField id="card-name" label="Name on card" value={form.name} onChange={set("name")} error={errors.name} autoComplete="off" />
          <FormField id="card-number" label="Card number" inputMode="numeric" placeholder="4242 4242 4242 4242" value={form.number} onChange={set("number")} error={errors.number} autoComplete="off" />
          <div className="grid grid-cols-2 gap-4">
            <FormField id="card-expiry" label="Expiry" placeholder="MM/YY" inputMode="numeric" value={form.expiry} onChange={set("expiry")} error={errors.expiry} autoComplete="off" />
            <FormField id="card-cvc" label="CVC" placeholder="123" inputMode="numeric" value={form.cvc} onChange={set("cvc")} error={errors.cvc} autoComplete="off" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Add card</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function PaymentMethods({ cards, setCards }: { cards: Card[]; setCards: React.Dispatch<React.SetStateAction<Card[]>> }) {
  const [adding, setAdding] = React.useState(false)
  const [removing, setRemoving] = React.useState<Card | null>(null)

  return (
    <SectionCard
      title="Payment methods"
      icon={CreditCard}
      description="Used for top-ups and auto-recharge."
      action={
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          <Plus /> Add card
        </Button>
      }
    >
      {cards.length === 0 ? (
        <p className="text-sm text-muted-foreground">No cards on file. Bank transfer is still available.</p>
      ) : (
        <ul className="space-y-2">
          {cards.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
              <span className="grid size-10 place-items-center rounded-lg bg-navy-soft text-navy">
                <CreditCard className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {c.brand} •••• {c.last4}
                </p>
                <p className="text-xs text-muted-foreground">Expires {c.expiry}</p>
              </div>
              {c.default ? (
                <StatusBadge tone="navy" dot={false}>Default</StatusBadge>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCards((cs) => cs.map((x) => ({ ...x, default: x.id === c.id })))
                    toast.success(`${c.brand} •••• ${c.last4} is now your default`)
                  }}
                >
                  Set default
                </Button>
              )}
              <Button size="icon-sm" variant="ghost" aria-label={`Remove ${c.brand} ending ${c.last4}`} onClick={() => setRemoving(c)} className="text-muted-foreground hover:text-danger">
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <AddCardDialog open={adding} onOpenChange={setAdding} onAdd={(c) => setCards((cs) => [...cs, { ...c, default: cs.length === 0 }])} />

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this card?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.brand} •••• {removing?.last4} will no longer be available for top-ups or auto-recharge.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!removing) return
                setCards((cs) => {
                  const rest = cs.filter((x) => x.id !== removing.id)
                  if (removing.default && rest.length) rest[0] = { ...rest[0], default: true }
                  return rest
                })
                toast("Card removed")
                setRemoving(null)
              }}
            >
              Remove card
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SectionCard>
  )
}
