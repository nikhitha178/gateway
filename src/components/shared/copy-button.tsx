"use client"

import * as React from "react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function CopyButton({ value, label = "Copied to clipboard", className, size = "icon-sm" }: { value: string; label?: string; className?: string; size?: "icon-sm" | "icon" | "icon-xs" }) {
  const [copied, setCopied] = React.useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      // Clipboard can be blocked (insecure context); still give feedback in the demo.
    }
    setCopied(true)
    toast.success(label)
    setTimeout(() => setCopied(false), 1600)
  }
  return (
    <Button type="button" variant="ghost" size={size} onClick={copy} aria-label="Copy to clipboard" className={cn("text-muted-foreground", className)}>
      {copied ? <Check className="text-success" /> : <Copy />}
    </Button>
  )
}
