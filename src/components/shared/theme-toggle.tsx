"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Laptop, Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

const options = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
] as const

export function useMounted() {
  const [m, setM] = React.useState(false)
  React.useEffect(() => setM(true), [])
  return m
}

/** Icon button with dropdown — used in headers. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme" className="relative rounded-full">
          <Sun className="size-[18px] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
          <Moon className="absolute size-[18px] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={mounted ? theme : undefined} onValueChange={setTheme}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              <o.icon className="size-4" /> {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Segmented control — used in settings and onboarding. */
export function ThemeSegmented({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()
  return (
    <div role="radiogroup" aria-label="Theme" className={cn("inline-flex bg-surface p-1", iconOnly ? "rounded-full" : "rounded-lg", className)}>
      {options.map((o) => {
        const active = mounted && theme === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(o.value)}
            aria-label={iconOnly ? o.label : undefined}
            title={iconOnly ? o.label : undefined}
            className={cn(
              "inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              iconOnly ? "size-8 justify-center rounded-full" : "rounded-lg px-3 py-1.5",
              active && "bg-elevated text-foreground shadow-soft",
            )}
          >
            <o.icon className="size-4" /> {!iconOnly && o.label}
          </button>
        )
      })}
    </div>
  )
}
