"use client"

import { Activity } from "lucide-react"
import { useEffect, useState } from "react"
import { LiveBadge } from "@/components/app/demo-note"
import { useDemo } from "@/lib/store"
import { supabase } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

type Stats = { followers: number; autopilot: number; copied: number; realized: number }

/** Real numbers from the database for one seller: followers, copies, realized P&L and signal hit rate. */
export function useLiveStats(traderId: string) {
  const [stats, setStats] = useState<Stats | null>(null)
  const signals = useDemo((s) => s.signals)
  useEffect(() => {
    let alive = true
    const load = () =>
      supabase()
        .rpc("trader_stats")
        .then(({ data }) => {
          const row = (data as ({ trader_id: string } & Record<string, unknown>)[] | null)?.find((r) => r.trader_id === traderId)
          if (alive && row) setStats({ followers: Number(row.followers), autopilot: Number(row.autopilot), copied: Number(row.copied), realized: Number(row.realized) })
        })
    void load()
    const t = setInterval(load, 20000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [traderId])
  const mine = signals.filter((s) => s.traderId === traderId)
  const settled = mine.filter((s) => s.outcome === "target" || s.outcome === "stop")
  const hits = settled.filter((s) => s.outcome === "target").length
  return { stats, total: mine.length, active: mine.filter((s) => s.status === "active").length, settled: settled.length, hitRate: settled.length ? hits / settled.length : null }
}

export function LiveStats({ traderId, className }: { traderId: string; className?: string }) {
  const { stats, total, active, settled, hitRate } = useLiveStats(traderId)
  const items = [
    ["Followers on Copyra", stats ? String(stats.followers) : "…"],
    ["Autopilot on", stats ? String(stats.autopilot) : "…"],
    ["Live signals", `${total} (${active} open)`],
    ["Hit rate (settled)", hitRate == null ? "—" : `${Math.round(hitRate * 100)}% of ${settled}`],
    ["Trades copied", stats ? String(stats.copied) : "…"],
    ["Followers' realized P&L", stats ? `${stats.realized >= 0 ? "+" : "−"}$${Math.abs(stats.realized).toFixed(2)}` : "…"],
  ]
  return (
    <div className={cn("rounded-2xl border border-mint/25 bg-mint/[0.04] p-4", className)}>
      <div className="mb-3 flex items-center gap-2">
        <Activity className="size-4 text-mint" />
        <p className="text-sm font-semibold text-white">Live on Copyra</p>
        <LiveBadge className="ml-auto">From the database</LiveBadge>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-secondary/70 px-3 py-2">
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">{k}</p>
            <p className="mt-0.5 font-semibold text-white tabular-nums">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Outcomes are judged on real Binance candles. Copies are paper trades at live prices.</p>
    </div>
  )
}
