import { FlaskConical, Info } from "lucide-react"
import { cn } from "@/lib/utils"

/** One-line notice for parts of the product that are simulated in the demo version. */
export function DemoNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl border border-warn/25 bg-warn/[0.07] px-3 py-2 text-[12px] leading-relaxed text-warn/90", className)}>
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

/** Small chip marking a simulated or sample element. */
export function SimBadge({ children = "Simulation", className }: { children?: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border border-warn/30 bg-warn/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-warn uppercase", className)}>
      <FlaskConical className="size-3" /> {children}
    </span>
  )
}

/** Small chip marking something that is real (stored, live or verified). */
export function LiveBadge({ children = "Live", className }: { children?: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border border-mint/30 bg-mint/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-mint uppercase", className)}>
      <span className="size-1.5 rounded-full bg-mint" /> {children}
    </span>
  )
}
