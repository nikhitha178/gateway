import { cn } from "@/lib/utils"

/**
 * Continuously scrolling row (logo-wall style). Children are rendered twice; the second
 * copy is aria-hidden and the track slides by exactly one copy, so the loop is seamless.
 *
 * - Pauses on hover and while anything inside has keyboard focus.
 * - Edges fade out with a mask so items glide in and out.
 * - prefers-reduced-motion: no animation; the row becomes a normal horizontal scroller.
 */
export function Marquee({
  children,
  reverse = false,
  duration = 40,
  gap = "2.5rem",
  className,
  label,
}: {
  children: React.ReactNode
  reverse?: boolean
  /** seconds for one full loop */
  duration?: number
  /** space between items (any CSS length) */
  gap?: string
  className?: string
  /** accessible name for the list */
  label?: string
}) {
  const copy = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      aria-label={hidden ? undefined : label}
      className="flex shrink-0 items-stretch"
      style={{ gap, paddingRight: gap }}
      {...(hidden ? { inert: true } : {})}
    >
      {children}
    </ul>
  )
  return (
    <div
      className={cn(
        "group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] motion-reduce:overflow-x-auto",
        className,
      )}
    >
      <div
        className={cn(
          "flex w-max",
          reverse ? "animate-marquee-reverse" : "animate-marquee",
          "group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none",
        )}
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
      >
        {copy(false)}
        {copy(true)}
      </div>
    </div>
  )
}
