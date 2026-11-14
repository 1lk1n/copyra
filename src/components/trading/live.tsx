"use client"

import { AnimatePresence, motion } from "motion/react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { BrandIcon } from "@/components/brand/brand-icon"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Marquee } from "@/components/motion/primitives"
import { useTape, type TapeEvent } from "@/lib/db/tape"
import { ago, price as fmtPrice, usd } from "@/lib/format"
import { ASSETS, assetBySymbol } from "@/lib/mock/assets"
import { traderById } from "@/lib/mock/traders"
import { useChange24, usePrice, usePrices } from "@/lib/prices"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"
import { LiveDot } from "./bits"

/** Live price that flashes mint/rose on each tick. */
export function LivePrice({ symbol, className, prefix = "$" }: { symbol: string; className?: string; prefix?: string }) {
  const p = usePrice(symbol)
  const prev = useRef(p)
  const [flash, setFlash] = useState<"up" | "down" | null>(null)
  useEffect(() => {
    if (p === prev.current) return
    const dir = p > prev.current ? "up" : "down"
    prev.current = p
    setFlash(dir)
    const t = setTimeout(() => setFlash(null), 600)
    return () => clearTimeout(t)
  }, [p])
  return (
    <span
      className={cn(
        "tabular-nums transition-colors duration-500",
        flash === "up" && "text-mint",
        flash === "down" && "text-loss",
        className,
      )}
    >
      {prefix}
      {fmtPrice(p)}
    </span>
  )
}

export function Change24({ symbol, className }: { symbol: string; className?: string }) {
  const c = useChange24(symbol)
  return (
    <span className={cn("text-xs font-semibold tabular-nums", c >= 0 ? "text-mint" : "text-loss", className)}>
      {c >= 0 ? "▲" : "▼"} {Math.abs(c * 100).toFixed(2)}%
    </span>
  )
}

export function AssetBadge({ symbol, className }: { symbol: string; className?: string }) {
  const a = assetBySymbol(symbol)
  return <BrandIcon icon={a.icon} name={a.symbol} color={a.color} className={cn("size-8 rounded-lg", className)} />
}

export function TickerTape({ className }: { className?: string }) {
  const source = usePrices((s) => s.source)
  return (
    <div className={cn("relative border-y border-white/6 bg-white/[0.015] py-3", className)}>
      <Marquee speed={55}>
        {ASSETS.map((a) => (
          <div key={a.symbol} className="mx-5 flex items-center gap-2.5 text-sm">
            <BrandIcon icon={a.icon} name={a.symbol} color={a.color} tile={false} className="size-5" />
            <span className="font-semibold text-white">{a.symbol}</span>
            <LivePrice symbol={a.symbol} className="text-muted-foreground" />
            <Change24 symbol={a.symbol} />
          </div>
        ))}
      </Marquee>
      <span className="absolute top-1/2 right-3 hidden -translate-y-1/2 items-center gap-1.5 rounded-full bg-navy/90 px-2 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase md:inline-flex">
        <LiveDot className="size-1.5" /> {source === "live" ? "Live crypto prices" : "Simulated"}
      </span>
    </div>
  )
}

function eventText(e: TapeEvent) {
  if (e.kind === "copy") return <>{e.auto ? "auto-copied" : "copied"} a {e.side} on <b className="text-white">{e.symbol}</b></>
  if (e.kind === "profit") return <>closed <b className="text-white">{e.symbol}</b> in profit</>
  return <>closed <b className="text-white">{e.symbol}</b> {e.side}</>
}

/** Real "last transactions" feed: anonymised paper trades from the database, live. */
export function LiveTradesFeed({ className, max = 7 }: { className?: string; max?: number; interval?: number }) {
  const events = useTape({ limit: max })
  const now = useNow()

  if (events && !events.length) return <p className={cn("py-8 text-center text-sm text-muted-foreground", className)}>No trades yet. The first copied signal shows up here.</p>
  return (
    <ul className={cn("relative space-y-2", className)}>
      <AnimatePresence initial={false}>
        {(events ?? []).map((e) => {
          const t = traderById(e.traderId)
          return (
            <motion.li
              key={e.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3.5 py-2.5"
            >
              <AssetBadge symbol={e.symbol} className="size-8" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate text-muted-foreground">
                  <span className="font-medium text-foreground">{e.maskedUser}</span> {eventText(e)}
                </p>
                <p className="truncate text-xs text-muted-foreground/80">
                  via <Link href={`/traders/${t.slug}`} className="hover:text-brand-light">{t.name}</Link> · {now ? ago(Math.max(0, now - e.at) / 1000) : "now"} · paper trade
                </p>
              </div>
              <div className="text-right text-sm">
                {e.kind === "copy" ? (
                  <span className="font-semibold text-white tabular-nums">{usd(e.amount)}</span>
                ) : (
                  <span className={cn("font-semibold tabular-nums", e.amount >= 0 ? "text-mint" : "text-loss")}>
                    {usd(e.amount, { sign: true, decimals: true })}
                  </span>
                )}
              </div>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

/** Real anonymised follower wins (closed paper trades in profit). */
export function WinsStrip() {
  const wins = useTape({ limit: 16, kind: "profit" })
  if (!wins) return <div className="h-10" />
  if (!wins.length) return <p className="text-center text-sm text-muted-foreground">Follower wins appear here as soon as copied trades close in profit.</p>
  return (
    <Marquee speed={60}>
      {wins.map((w) => {
        const t = traderById(w.traderId)
        return (
          <div key={w.id} className="mx-2 flex items-center gap-2.5 rounded-full border border-white/8 bg-card py-1.5 pr-4 pl-1.5 text-sm">
            <TraderAvatar trader={t} size={26} />
            <span className="text-muted-foreground">{w.maskedUser}</span>
            <span className="font-semibold text-mint tabular-nums">{usd(w.amount, { sign: true, decimals: true })}</span>
            <span className="whitespace-nowrap text-muted-foreground">
              {w.symbol} via {t.name} · live paper trade
            </span>
          </div>
        )
      })}
    </Marquee>
  )
}

export function MiniTraderRow({ traderId, right }: { traderId: string; right?: React.ReactNode }) {
  const t = traderById(traderId)
  return (
    <div className="flex items-center gap-3">
      <TraderAvatar trader={t} size={32} verified />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{t.name}</p>
        <p className="truncate text-xs text-muted-foreground">{t.style} · {t.markets.join(" & ")}</p>
      </div>
      {right}
    </div>
  )
}
