import Link from "next/link"
import { cn } from "@/lib/utils"

/** Peafox mark: a geometric fox face built from two ears and a chevron, with a gold "pea". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" className="fill-[#172B4D] dark:fill-[#F5F5F7]" />
      <path d="M8 9.5 L13 14 L16 12.6 L19 14 L24 9.5 L23 18.5 L16 24 L9 18.5 Z" className="fill-white dark:fill-[#172B4D]" />
      <path d="M12.2 17.2 L16 20.2 L19.8 17.2" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#172B4D] dark:stroke-[#F5F5F7]" />
      <circle cx="24.5" cy="23.5" r="3" fill="#D6A94D" />
    </svg>
  )
}

export function Logo({ className, href = "/", showWord = true }: { className?: string; href?: string; showWord?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="Peafox home">
      <LogoMark />
      {showWord && <span className="text-[17px] font-semibold tracking-tight">Peafox</span>}
    </Link>
  )
}
