"use client"

import { createElement } from "react"
import { toast } from "sonner"
import { SignalToast } from "@/components/app/signal-toast"
import { hasPlan, platformById, PLATFORMS } from "./config"
import { price as fmtPrice } from "./format"
import { assetBySymbol } from "./mock/assets"
import { liveSignal, targetsOf, type Signal } from "./mock/signals"
import { TRADERS, traderById } from "./mock/traders"
import { usePrices } from "./prices"
import { useDemo } from "./store"

/** Size a copied trade from the follower's allocation and Pro Risk Guard settings. */
export function sizeFor(traderId: string) {
  const s = useDemo.getState()
  const f = s.following.find((x) => x.traderId === traderId)
  let size = Math.round((f?.allocation ?? 1000) * 0.25)
  if (s.plan === "pro" && s.riskGuard.volSizing) size = Math.round(size * 0.85)
  return Math.min(size, s.riskGuard.dailyCap)
}

/** The connected account that can trade this asset, if any. */
export function accountFor(symbol: string) {
  const market = assetBySymbol(symbol).market
  const s = useDemo.getState()
  return s.connections.find((c) => c.canTrade && PLATFORMS.find((p) => p.id === c.id)?.market === market)
}

export function executeSignal(sig: Signal, auto: boolean) {
  const price = usePrices.getState().prices[sig.symbol]
  const size = sizeFor(sig.traderId)
  const t = targetsOf(sig, price)
  useDemo.getState().openPosition(
    { traderId: sig.traderId, symbol: sig.symbol, side: sig.side, entry: price, size, auto, tp: t.tp1, sl: t.sl, platform: accountFor(sig.symbol)?.id },
    sig.id,
  )
  return size
}

const after = (ms: number, fn: () => void) => setTimeout(fn, ms)

/** A followed trader publishes a signal: alert, then (on Autopilot) copy it step by step. */
export function fireSignal() {
  const s = useDemo.getState()
  if (!s.user) return
  const autoOn = hasPlan(s.plan, "auto") ? s.following.filter((f) => f.autopilot) : []
  // Prefer Autopilot traders so the demo shows copying most of the time.
  const pool = autoOn.length && Math.random() < 0.8 ? autoOn.map((f) => f.traderId) : s.following.length ? s.following.map((f) => f.traderId) : TRADERS.slice(0, 3).map((t) => t.id)
  const traderId = pool[Math.floor(Math.random() * pool.length)]
  const t = traderById(traderId)
  const symbol = t.favorites[Math.floor(Math.random() * t.favorites.length)]
  const price = usePrices.getState().prices[symbol]
  const sig = liveSignal(Math.random, traderId, symbol, price)
  s.receiveSignal(sig)

  const follow = s.following.find((f) => f.traderId === traderId)
  const account = accountFor(symbol)
  const wantsAuto = !!follow?.autopilot && hasPlan(s.plan, "auto")
  const auto = wantsAuto && !!account
  const channel = s.alerts.telegram ? "telegram" : "email"
  const log = useDemo.getState().log
  const side = sig.side.toUpperCase()

  log({ level: "info", text: `Signal received from ${t.name}: ${side} ${symbol} at ${fmtPrice(price)}`, traderId, symbol })
  toast.custom((id) => createElement(SignalToast, { id, signal: sig, channel, auto, pro: s.plan === "pro" }), { duration: auto ? 7000 : 12000 })

  if (wantsAuto && !account) {
    log({ level: "warn", text: `No ${assetBySymbol(symbol).market === "crypto" ? "exchange" : "broker"} with trading enabled for ${symbol}. Alert sent instead.`, traderId, symbol })
    return
  }
  if (!auto) return

  const size = sizeFor(traderId)
  const platform = platformById(account!.id)!.name
  after(700, () =>
    log({
      level: "info",
      text:
        s.plan === "pro"
          ? `Risk Guard: volatility normal, size set to $${size} (cap $${s.riskGuard.dailyCap}/day)`
          : `Risk check passed: $${size} within your $${s.riskGuard.dailyCap} daily cap`,
      traderId,
      symbol,
    }),
  )
  after(1300, () => log({ level: "info", text: `Market order sent to ${platform}: ${side} $${size} of ${symbol}`, traderId, symbol }))
  after(2000, () => {
    executeSignal(sig, true)
    const fill = usePrices.getState().prices[symbol]
    const ms = 90 + Math.floor(Math.random() * 180)
    log({ level: "success", text: `Filled ${side} ${symbol} at ${fmtPrice(fill)} in ${ms}ms. Stop and target attached.`, traderId, symbol })
    toast.success(`Autopilot copied ${t.name}`, { description: `${side} ${symbol} · $${size} on ${platform}` })
  })
}

/** Manage open Autopilot positions: close at target or stop after a while. */
export function manageTick() {
  const s = useDemo.getState()
  const now = Date.now()
  for (const p of s.positions) {
    if (p.status !== "open" || !p.auto || !p.tp || !p.sl) continue
    if (now - p.openedAt < 30000 || Math.random() > 0.22) continue
    const t = traderById(p.traderId)
    const win = Math.random() < Math.max(0.74, t.winRate)
    const exit = win ? p.tp : p.sl
    useDemo.getState().closePosition(p.id, exit, win ? "target" : "stop")
    const closed = useDemo.getState().positions.find((x) => x.id === p.id)!
    const pnl = closed.pnl ?? 0
    const money = `${pnl >= 0 ? "+" : "−"}$${Math.abs(pnl).toFixed(2)}`
    useDemo.getState().log({
      level: win ? "success" : "loss",
      text: win ? `Target hit on ${p.symbol}: closed ${money}` : `Stop hit on ${p.symbol}: closed ${money}, loss capped as planned`,
      traderId: p.traderId,
      symbol: p.symbol,
    })
    if (win) toast.success(`Autopilot took profit on ${p.symbol}`, { description: `${money} · copied from ${t.name}` })
    else toast(`Autopilot stopped out of ${p.symbol}`, { description: `${money} · the stop did its job` })
    return // at most one close per tick so events stay readable
  }
}
