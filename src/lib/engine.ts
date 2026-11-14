"use client"

import { createElement } from "react"
import { toast } from "sonner"
import { SignalToast } from "@/components/app/signal-toast"
import { hasPlan } from "./config"
import { assetBySymbol } from "./mock/assets"
import { liveSignal, type Signal } from "./mock/signals"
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

export function executeSignal(sig: Signal, auto: boolean) {
  const price = usePrices.getState().prices[sig.symbol]
  const size = sizeFor(sig.traderId)
  useDemo.getState().openPosition({ traderId: sig.traderId, symbol: sig.symbol, side: sig.side, entry: price, size, auto }, sig.id)
  return size
}

/** A followed trader publishes a signal: alert, then execute according to the plan. */
export function fireSignal() {
  const s = useDemo.getState()
  if (!s.user) return
  const pool = s.following.length ? s.following.map((f) => f.traderId) : TRADERS.slice(0, 3).map((t) => t.id)
  const traderId = pool[Math.floor(Math.random() * pool.length)]
  const t = traderById(traderId)
  const symbol = t.favorites[Math.floor(Math.random() * t.favorites.length)]
  const price = usePrices.getState().prices[symbol]
  const sig = liveSignal(Math.random, traderId, symbol, price)
  s.receiveSignal(sig)

  const follow = s.following.find((f) => f.traderId === traderId)
  const auto = !!follow?.autopilot && hasPlan(s.plan, "auto") && assetBySymbol(symbol) != null
  const channel = s.alerts.telegram ? "telegram" : "email"

  toast.custom((id) => createElement(SignalToast, { id, signal: sig, channel, auto, pro: s.plan === "pro" }), { duration: auto ? 7000 : 12000 })

  if (auto) {
    setTimeout(() => {
      const size = executeSignal(sig, true)
      toast.success(`Autopilot copied ${t.name}`, {
        description: `${sig.side.toUpperCase()} ${symbol} · $${size} at $${price.toLocaleString("en-US", { maximumFractionDigits: 2 })}${s.plan === "pro" ? " · Risk Guard checked" : ""}`,
      })
    }, 1600)
  }
}
