"use client"

import { Bot, Check } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { SideTag } from "@/components/trading/bits"
import { AssetBadge } from "@/components/trading/live"
import { useSignalLive } from "@/components/trading/signal-card"
import { Button } from "@/components/ui/button"
import { executeSignal } from "@/lib/engine"
import { ago, pct, price as fmtPrice } from "@/lib/format"
import { SIGNALS, type Signal } from "@/lib/mock/signals"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

/** Live signals from runtime + the followed traders' open signals. */
export function useFeedSignals() {
  const live = useDemo((s) => s.liveSignals)
  const following = useDemo((s) => s.following)
  const ids = new Set(following.map((f) => f.traderId))
  const base = SIGNALS.filter((s) => s.status === "active" && (ids.size === 0 || ids.has(s.traderId)))
  return [...live, ...base]
}

export function SignalRow({ signal }: { signal: Signal }) {
  const t = traderById(signal.traderId)
  const live = useSignalLive(signal)
  const executed = useDemo((s) => s.executed.includes(signal.id))
  const auto = useDemo((s) => s.following.find((f) => f.traderId === signal.traderId)?.autopilot)
  const now = useNow()
  const minutes = signal.createdAt ? Math.max(0, now - signal.createdAt) / 60000 : signal.minutesAgo
  return (
    <div className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2.5">
      <div className="relative">
        <AssetBadge symbol={signal.symbol} />
        <TraderAvatar trader={t} size={18} className="absolute -right-1.5 -bottom-1.5 ring-2 ring-secondary" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
          {signal.symbol} <SideTag side={signal.side} />
          {signal.createdAt && <span className="rounded bg-mint/15 px-1 text-[9px] font-bold text-mint">NEW</span>}
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          {t.name} · entry {fmtPrice(live.entry)} · {ago(minutes * 60)}
        </p>
      </div>
      <span className={cn("text-xs font-semibold tabular-nums", live.pnl >= 0 ? "text-mint" : "text-loss")}>{pct(live.pnl, { sign: true, decimals: 2 })}</span>
      {executed ? (
        <span className="flex w-20 items-center justify-end gap-1 text-[11px] font-semibold text-mint">
          <Check className="size-3.5" /> {auto ? "Copied" : "Done"}
        </span>
      ) : (
        <Button
          size="sm"
          variant={auto ? "outline" : "mint"}
          className="w-20"
          onClick={() => {
            const size = executeSignal(signal, false)
            toast.success(`Executed ${signal.side} ${signal.symbol}`, { description: `$${size} on your connected account` })
          }}
        >
          {auto ? <Bot /> : null}
          {auto ? "Copy" : "Execute"}
        </Button>
      )}
    </div>
  )
}

export function SignalList({ max = 6 }: { max?: number }) {
  const signals = useFeedSignals().slice(0, max)
  if (!signals.length) return <p className="py-6 text-center text-sm text-muted-foreground">Follow a trader to start receiving signals.</p>
  return (
    <div className="space-y-2">
      <AnimatePresence initial={false}>
        {signals.map((s) => (
          <motion.div key={s.id} layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <SignalRow signal={s} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
