"use client"

import { AlertTriangle, ArrowRight, Bot, CheckCircle2, Radio, ShieldCheck, TrendingDown } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import Link from "next/link"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { SideTag } from "@/components/trading/bits"
import { AssetBadge } from "@/components/trading/live"
import { hasPlan, platformById } from "@/lib/config"
import { ago, pct, price as fmtPrice, usd } from "@/lib/format"
import { traderById } from "@/lib/mock/traders"
import { usePrices } from "@/lib/prices"
import { useDemo, type LogEntry, type Position } from "@/lib/store"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

export function useAutopilotState() {
  const plan = useDemo((s) => s.plan)
  const following = useDemo((s) => s.following)
  const active = hasPlan(plan, "auto") ? following.filter((f) => f.autopilot) : []
  return { enabled: hasPlan(plan, "auto"), running: active.length > 0, active }
}

/** Pulsing radar orb: the visual heartbeat of Autopilot. */
export function EngineOrb({ running, size = 96 }: { running: boolean; size?: number }) {
  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {running &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute inset-0 rounded-full border border-mint/50"
            initial={{ scale: 0.5, opacity: 0.7 }}
            animate={{ scale: 1.25, opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
          />
        ))}
      {running && (
        <motion.span
          className="absolute inset-[18%] rounded-full"
          style={{ background: "conic-gradient(from 0deg, rgb(62 231 166 / 0.55), transparent 35%)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "linear" }}
        />
      )}
      <span className={cn("relative flex size-[56%] items-center justify-center rounded-full border", running ? "border-mint/50 bg-navy shadow-glow-mint" : "border-white/10 bg-secondary")}>
        <Bot className={cn("size-[45%]", running ? "text-mint" : "text-muted-foreground")} />
      </span>
    </div>
  )
}

const LEVEL_ICON: Record<LogEntry["level"], typeof Bot> = {
  info: Radio,
  success: CheckCircle2,
  warn: AlertTriangle,
  loss: TrendingDown,
}
const LEVEL_COLOR: Record<LogEntry["level"], string> = {
  info: "text-brand-light",
  success: "text-mint",
  warn: "text-warn",
  loss: "text-loss",
}

export function AutopilotLog({ max = 14, className }: { max?: number; className?: string }) {
  const log = useDemo((s) => s.autoLog)
  const { running } = useAutopilotState()
  const items = log.slice(0, max)
  return (
    <div className={cn("rounded-xl border border-white/6 bg-navy/70 p-3 font-mono text-[12px]", className)}>
      <div className="mb-2 flex items-center gap-2 border-b border-white/6 pb-2 text-[11px] text-muted-foreground">
        <span className={cn("size-1.5 rounded-full", running ? "animate-pulse bg-mint" : "bg-white/30")} />
        {running ? "Watching your traders for new signals…" : "Autopilot paused"}
      </div>
      {!items.length && <p className="py-6 text-center text-muted-foreground">Waiting for the next signal. Use “Simulate a signal” to see a full copy cycle.</p>}
      <ul className="space-y-1">
        <AnimatePresence initial={false}>
          {items.map((e) => {
            const Icon = LEVEL_ICON[e.level]
            return (
              <motion.li
                key={e.id}
                layout
                initial={{ opacity: 0, x: -12, backgroundColor: "rgba(62,231,166,0.12)" }}
                animate={{ opacity: 1, x: 0, backgroundColor: "rgba(62,231,166,0)" }}
                transition={{ duration: 0.5 }}
                className="flex items-start gap-2 rounded-md px-1.5 py-1"
              >
                <span className="shrink-0 text-muted-foreground/70 tabular-nums">{new Date(e.at).toLocaleTimeString("en-US", { hour12: false })}</span>
                <Icon className={cn("mt-0.5 size-3.5 shrink-0", LEVEL_COLOR[e.level])} />
                <span className={cn("min-w-0", e.level === "success" ? "text-white" : "text-white/80")}>{e.text}</span>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </div>
  )
}

/** An open Autopilot trade with a live marker between stop and target. */
export function LivePositionCard({ p }: { p: Position }) {
  const price = usePrices((s) => s.prices[p.symbol])
  const now = useNow()
  const t = traderById(p.traderId)
  const ret = p.side === "long" ? price / p.entry - 1 : p.entry / price - 1
  const pnl = p.size * ret
  const lo = Math.min(p.sl ?? p.entry * 0.97, p.tp ?? p.entry * 1.03)
  const hi = Math.max(p.sl ?? p.entry * 0.97, p.tp ?? p.entry * 1.03)
  const pos = Math.min(1, Math.max(0, (price - lo) / (hi - lo)))
  const entryPos = Math.min(1, Math.max(0, (p.entry - lo) / (hi - lo)))
  const stopLeft = p.side === "long"
  const platform = p.platform ? platformById(p.platform)?.name : undefined
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="rounded-xl border border-white/8 bg-secondary/60 p-3.5">
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <AssetBadge symbol={p.symbol} />
          <TraderAvatar trader={t} size={16} className="absolute -right-1 -bottom-1 ring-2 ring-secondary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
            {p.symbol} <SideTag side={p.side} />
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {usd(p.size)} · {platform ?? "Connected account"} · {ago(Math.max(0, now - p.openedAt) / 1000)}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("text-sm font-semibold tabular-nums", pnl >= 0 ? "text-mint" : "text-loss")}>{usd(pnl, { sign: true, decimals: true })}</p>
          <p className={cn("text-[11px] tabular-nums", pnl >= 0 ? "text-mint/70" : "text-loss/70")}>{pct(ret, { sign: true, decimals: 2 })}</p>
        </div>
      </div>
      <div className="mt-3">
        <div className="relative h-1.5 rounded-full bg-linear-to-r from-loss/50 via-white/10 to-mint/50" style={stopLeft ? undefined : { transform: "scaleX(-1)" }}>
          <span className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-white/40" style={{ left: `${entryPos * 100}%` }} />
          <motion.span
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-navy bg-white shadow-[0_0_10px_2px_rgb(255_255_255/0.5)]"
            animate={{ left: `${pos * 100}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground tabular-nums">
          <span className="text-loss/80">Stop {p.sl ? fmtPrice(p.sl) : "—"}</span>
          <span>Now {fmtPrice(price)}</span>
          <span className="text-mint/80">Target {p.tp ? fmtPrice(p.tp) : "—"}</span>
        </div>
      </div>
    </motion.div>
  )
}

/** Compact status strip for the dashboard. */
export function AutopilotStatusBar() {
  const { enabled, running, active } = useAutopilotState()
  const last = useDemo((s) => s.autoLog[0])
  const openAuto = useDemo((s) => s.positions.filter((p) => p.auto && p.status === "open").length)
  const now = useNow()
  if (!enabled) return null
  return (
    <Link
      href="/autopilot"
      className={cn(
        "group flex flex-wrap items-center gap-4 rounded-2xl border p-3 pr-5 transition-colors",
        running ? "border-mint/30 bg-linear-to-r from-mint/[0.08] to-card hover:border-mint/50" : "border-white/8 bg-card",
      )}
    >
      <EngineOrb running={running} size={52} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-semibold text-white">
          Autopilot {running ? "is running" : "is paused"}
          {running && (
            <span className="flex items-center gap-1 rounded-full bg-mint/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-mint uppercase">
              <ShieldCheck className="size-3" /> Live
            </span>
          )}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={last?.id ?? "none"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="truncate text-sm text-muted-foreground">
            {last ? (
              <>
                <span className={LEVEL_COLOR[last.level]}>●</span> {last.text} · {ago(Math.max(0, now - last.at) / 1000)}
              </>
            ) : running ? (
              `Watching ${active.length} trader${active.length > 1 ? "s" : ""} for the next signal…`
            ) : (
              "Turn it on for any trader you follow."
            )}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="hidden text-right text-xs text-muted-foreground sm:block">
        <p>
          <span className="font-semibold text-white">{active.length}</span> traders · <span className="font-semibold text-white">{openAuto}</span> open trades
        </p>
      </div>
      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}
