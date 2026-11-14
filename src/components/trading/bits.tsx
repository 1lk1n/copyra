import { BadgeCheck, Crown, TrendingDown, TrendingUp } from "lucide-react"
import { SHOW_DEMO_BADGE } from "@/lib/config"
import { pct, usd } from "@/lib/format"
import type { Level } from "@/lib/mock/traders"
import { cn } from "@/lib/utils"

/** Brand-book gain pill (mint) or loss text. Always pairs colour with a sign. */
export function Delta({ value, pill = false, className, decimals = 1 }: { value: number; pill?: boolean; className?: string; decimals?: number }) {
  const up = value >= 0
  if (pill)
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
          up ? "bg-mint text-navy" : "bg-loss/15 text-loss",
          className,
        )}
      >
        {pct(value, { sign: true, decimals })}
      </span>
    )
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold tabular-nums", up ? "text-mint" : "text-loss", className)}>
      {up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
      {pct(value, { sign: true, decimals })}
    </span>
  )
}

export function Money({ value, sign = true, className, decimals = false }: { value: number; sign?: boolean; className?: string; decimals?: boolean }) {
  return (
    <span className={cn("font-semibold tabular-nums", value >= 0 ? "text-mint" : "text-loss", className)}>
      {usd(value, { sign, decimals })}
    </span>
  )
}

export function Sparkline({
  data,
  width = 96,
  height = 32,
  className,
  stroke,
  fill = true,
}: {
  data: number[]
  width?: number
  height?: number
  className?: string
  stroke?: string
  fill?: boolean
}) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * width, height - 2 - ((v - min) / span) * (height - 4)])
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ")
  const up = data[data.length - 1] >= data[0]
  const color = stroke ?? (up ? "#3EE7A6" : "#FF5C7A")
  const id = `sg-${Math.round(data[0] * 100)}-${data.length}-${Math.round(data[data.length - 1] * 100)}`
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={className} aria-hidden>
      {fill && (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${d} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />
        </>
      )}
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

/** Downsample a series for sparklines. */
export const sample = (arr: number[], n = 40) => {
  if (arr.length <= n) return arr
  const step = (arr.length - 1) / (n - 1)
  return Array.from({ length: n }, (_, i) => arr[Math.round(i * step)])
}

const LEVEL_STYLE: Record<Level, string> = {
  Legend: "border-brand-light/40 bg-brand/15 text-brand-light",
  Elite: "border-mint/30 bg-mint/10 text-mint",
  Pro: "border-white/12 bg-white/5 text-foreground",
  Rising: "border-white/10 bg-white/[0.03] text-muted-foreground",
}

export function LevelBadge({ level, className }: { level: Level; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold", LEVEL_STYLE[level], className)}>
      {level === "Legend" && <Crown className="size-3" />}
      {level}
    </span>
  )
}

export function Verified({ className, label = "Verified" }: { className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold text-mint", className)}>
      <BadgeCheck className="size-3.5" />
      {label}
    </span>
  )
}

export function LiveDot({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-flex size-2", className)}>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-60" />
      <span className="relative inline-flex size-2 rounded-full bg-mint" />
    </span>
  )
}

export function DemoChip({ className }: { className?: string }) {
  if (!SHOW_DEMO_BADGE) return null
  return (
    <span className={cn("rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase", className)}>
      Sample track records · live stats on profiles
    </span>
  )
}

export function SideTag({ side, className }: { side: "long" | "short"; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
        side === "long" ? "bg-mint/15 text-mint" : "bg-loss/15 text-loss",
        className,
      )}
    >
      {side}
    </span>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  className,
  center = true,
}: {
  eyebrow?: string
  title: React.ReactNode
  sub?: React.ReactNode
  className?: string
  center?: boolean
}) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      {eyebrow && <p className="eyebrow mb-4 text-mint">{eyebrow}</p>}
      <h2 className="text-3xl font-bold text-white md:text-5xl md:leading-[1.08]">{title}</h2>
      {sub && <p className="mt-4 text-base text-muted-foreground md:text-lg">{sub}</p>}
    </div>
  )
}

export function Card({ className, children, glow = false, ...rest }: React.ComponentProps<"div"> & { glow?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/8 bg-card transition-[border-color,box-shadow] duration-300",
        glow && "hover:border-brand/40 hover:shadow-glow",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
