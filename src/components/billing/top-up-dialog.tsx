"use client"

import * as React from "react"
import { Building, CreditCard, Info, Loader2, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useAppState } from "@/providers/app-state"
import { usd } from "@/lib/format"
import { cn } from "@/lib/utils"

const PRESETS = [100, 250, 500, 1000, 2500]
const MIN = 10
const MAX = 50_000

export interface PaymentMethodOption {
  id: string
  label: string
  detail: string
  kind: "card" | "bank"
}

export function TopUpDialog({ open, onOpenChange, methods }: { open: boolean; onOpenChange: (o: boolean) => void; methods: PaymentMethodOption[] }) {
  const { balance, topUp } = useAppState()
  const [amount, setAmount] = React.useState("500")
  const [method, setMethod] = React.useState(methods[0]?.id ?? "bank")
  const [touched, setTouched] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setAmount("500")
      setTouched(false)
      setLoading(false)
      setMethod(methods[0]?.id ?? "bank")
    }
  }, [open, methods])

  const value = Number(amount)
  const error = !amount.trim()
    ? "Enter an amount."
    : !Number.isFinite(value)
      ? "Enter a valid number."
      : value < MIN
        ? `Minimum top-up is ${usd(MIN, 0)}.`
        : value > MAX
          ? `Maximum top-up is ${usd(MAX, 0)}.`
          : !/^\d+(\.\d{1,2})?$/.test(amount.trim())
            ? "Use at most two decimal places."
            : ""
  const valid = !error
  const selected = methods.find((m) => m.id === method)

  const confirm = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid || !selected) return
    setLoading(true)
    setTimeout(() => {
      topUp(value, selected.label === "Bank transfer" ? "Bank transfer" : `${selected.label} ${selected.detail}`)
      setLoading(false)
      onOpenChange(false)
      toast.success(`${usd(value)} added to your wallet`, { description: "Simulated payment — no charge was made." })
    }, 1000)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !loading && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={confirm} className="space-y-6">
          <DialogHeader>
            <DialogTitle>Top up wallet</DialogTitle>
            <DialogDescription>Add prepaid credit to cover model usage across your organization.</DialogDescription>
          </DialogHeader>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-[13px] font-medium">Amount</legend>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(String(p))}
                  aria-pressed={value === p}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm font-medium tabular transition-colors hover:bg-surface",
                    value === p && "border-navy bg-navy-soft text-navy hover:bg-navy-soft",
                  )}
                >
                  {usd(p, 0)}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="topup-amount" className="text-[13px] text-muted-foreground">Custom amount (USD)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="topup-amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                  onBlur={() => setTouched(true)}
                  aria-invalid={touched && !valid}
                  aria-describedby="topup-amount-msg"
                  className="h-11 rounded-lg pl-7 text-[15px] tabular"
                />
              </div>
              <p id="topup-amount-msg" className={cn("text-[13px]", touched && error ? "text-danger" : "text-muted-foreground")} role={touched && error ? "alert" : undefined}>
                {touched && error ? error : `Between ${usd(MIN, 0)} and ${usd(MAX, 0)}.`}
              </p>
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-3 text-[13px] font-medium">Payment method</legend>
            <RadioGroup value={method} onValueChange={setMethod} className="gap-2">
              {methods.map((m) => (
                <Label
                  key={m.id}
                  htmlFor={`pm-${m.id}`}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-normal transition-colors hover:bg-surface", method === m.id && "border-navy bg-navy-soft/50")}
                >
                  <RadioGroupItem id={`pm-${m.id}`} value={m.id} />
                  <span className="grid size-8 place-items-center rounded-lg bg-surface text-muted-foreground">
                    {m.kind === "bank" ? <Building className="size-4" /> : <CreditCard className="size-4" />}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{m.label}</span>
                    <span className="block text-xs text-muted-foreground">{m.detail}</span>
                  </span>
                </Label>
              ))}
            </RadioGroup>
          </fieldset>

          <div className="space-y-2 rounded-lg bg-surface p-4 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Top-up amount</span><span className="tabular">{valid ? usd(value) : "—"}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Processing fee</span><span className="tabular">{usd(0)}</span></div>
            <div className="flex justify-between border-t pt-2 font-medium"><span>New balance</span><span className="tabular">{valid ? usd(balance + value) : usd(balance)}</span></div>
          </div>

          <p className="flex items-start gap-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Simulated payment — no charge is made and no card details are processed.
          </p>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading || (touched && !valid)}>
              {loading ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
              {loading ? "Processing…" : `Confirm ${valid ? usd(value) : ""}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
