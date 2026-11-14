import { BadgeCheck } from "lucide-react"
import type { Trader } from "@/lib/mock/traders"
import { cn } from "@/lib/utils"

export function TraderAvatar({
  trader,
  size = 40,
  className,
  verified = false,
}: {
  trader: Pick<Trader, "initials" | "gradient" | "name">
  size?: number
  className?: string
  verified?: boolean
}) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      <span
        className="flex size-full items-center justify-center rounded-full font-display font-bold text-white ring-1 ring-white/10"
        style={{
          backgroundImage: `linear-gradient(135deg, ${trader.gradient[0]}, ${trader.gradient[1]})`,
          fontSize: size * 0.36,
        }}
        aria-label={trader.name}
      >
        {trader.initials}
      </span>
      {verified && (
        <BadgeCheck
          className="absolute -right-0.5 -bottom-0.5 rounded-full bg-navy text-mint"
          style={{ width: Math.max(14, size * 0.36), height: Math.max(14, size * 0.36) }}
        />
      )}
    </span>
  )
}

export function UserAvatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-mint/80 to-brand font-display font-bold text-navy"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  )
}
