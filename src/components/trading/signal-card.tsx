"use client"

import { Clock, Target } from "lucide-react"
import Link from "next/link"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { ago, pct, price as fmtPrice } from "@/lib/format"
import { assetBySymbol } from "@/lib/mock/assets"
import { entryOf, pnlOf, targetsOf, type Signal } from "@/lib/mock/signals"
import { traderById } from "@/lib/mock/traders"
import { usePrices } from "@/lib/prices"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"
import { SideTag } from "./bits"
import { AssetBadge, LivePrice } from "./live"

export function useSignalLive(s: Signal) {
  const ref = usePrices((st) => st.ref[s.symbol])
  const price = usePrices((st) => st.prices[s.symbol])
  const entry = entryOf(s, ref)
  const t = targetsOf(s, entry)
  const pnl = s.status === "closed" ? (s.resultPct ?? 0) : pnlOf(s, entry, price)
  return { entry, ...t, price, pnl }
}

export function SignalCard({
  signal,
  className,
  action,
  locked = false,
  showTrader = true,
  footer,
}: {
  signal: Signal
  className?: string
  action?: React.ReactNode
  locked?: boolean
  showTrader?: boolean
  footer?: React.ReactNode
}) {
  const s = signal
  const trader = traderById(s.traderId)
  const live = useSignalLive(s)
  const asset = assetBySymbol(s.symbol)
  // where the price sits between stop (0) and target 1 (1)
  const span = Math.abs(live.tp1 - live.sl)
  const progress = Math.min(1, Math.max(0, Math.abs(live.price - live.sl) / span))
  const now = useNow()
  const minutes = s.createdAt ? (now ? Math.max(0, now - s.createdAt) / 60000 : 0) : s.minutesAgo
  const outcome = s.outcome === "target" ? "Target hit" : s.outcome === "stop" ? "Stop hit" : s.outcome === "expired" ? "Expired" : "closed"

  return (
    <div className={cn("relative overflow-hidden rounded-2xl border border-white/8 bg-card p-4", className)}>
      {showTrader && (
        <div className="mb-3 flex items-center gap-2.5">
          <TraderAvatar trader={trader} size={28} verified />
          <Link href={`/traders/${trader.slug}`} className="truncate text-sm font-semibold text-white hover:text-brand-light">
            {trader.name}
          </Link>
          <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" /> {s.status === "active" ? ago(minutes * 60) : outcome}
          </span>
        </div>
      )}
      <div className="flex items-center gap-3">
        <AssetBadge symbol={s.symbol} className="size-10 rounded-xl" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-bold text-white">{s.symbol}</span>
            <SideTag side={s.side} />
            <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">{s.timeframe}</span>
          </div>
          <p className="text-xs text-muted-foreground">{asset.name}</p>
        </div>
        <div className="ml-auto text-right">
          {s.status === "active" ? (
            <>
              <LivePrice symbol={s.symbol} className="text-sm font-semibold text-white" />
              <p className={cn("text-xs font-semibold tabular-nums", live.pnl >= 0 ? "text-mint" : "text-loss")}>
                {pct(live.pnl, { sign: true, decimals: 2 })}
              </p>
            </>
          ) : (
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
                live.pnl >= 0 ? "bg-mint text-navy" : "bg-loss/15 text-loss",
              )}
            >
              {pct(live.pnl, { sign: true })}
            </span>
          )}
        </div>
      </div>

      <div className={cn("mt-4 grid grid-cols-4 gap-2 text-center", locked && "blur-sm select-none")}>
        {[
          ["Entry", live.entry, "text-white"],
          ["Target 1", live.tp1, "text-mint"],
          ["Target 2", live.tp2, "text-mint"],
          ["Stop", live.sl, "text-loss"],
        ].map(([label, v, c]) => (
          <div key={label as string} className="rounded-lg bg-secondary px-1.5 py-2">
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">{label as string}</p>
            <p className={cn("text-xs font-semibold tabular-nums", c as string)}>{fmtPrice(v as number)}</p>
          </div>
        ))}
      </div>

      {s.status === "active" && !locked && (
        <div className="mt-3">
          <div className="relative h-1.5 rounded-full bg-secondary">
            <div className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-loss/60 via-brand-light to-mint" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
            <span>Stop</span>
            <span className="flex items-center gap-1">
              <Target className="size-3" /> R:R {(s.tp1 / s.sl).toFixed(1)}
            </span>
            <span>Target 1</span>
          </div>
        </div>
      )}

      {locked && (
        <div className="absolute inset-x-4 bottom-4 rounded-xl border border-brand/30 bg-navy/80 p-3 text-center text-xs backdrop-blur">
          <span className="text-muted-foreground">Follow {trader.name.split(" ")[0]} to unlock live entries</span>
        </div>
      )}

      {(action || footer) && <div className="mt-4 flex items-center gap-2">{action}{footer}</div>}
    </div>
  )
}
