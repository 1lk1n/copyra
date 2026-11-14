"use client"

import { create } from "zustand"
import { ASSETS, CRYPTO } from "./mock/assets"

type Map = Record<string, number>

interface PriceState {
  prices: Map
  ref: Map // reference price signals are anchored to (rebased once when live data arrives)
  open: Map // 24h open
  source: "sim" | "live"
  started: boolean
}

const seed: Map = Object.fromEntries(ASSETS.map((a) => [a.symbol, a.base]))
const seedOpen: Map = Object.fromEntries(ASSETS.map((a, i) => [a.symbol, a.base * (1 - (((i * 37) % 9) - 3) / 100)]))

export const usePrices = create<PriceState>(() => ({
  prices: seed,
  ref: seed,
  open: seedOpen,
  source: "sim",
  started: false,
}))

export const usePrice = (symbol: string) => usePrices((s) => s.prices[symbol] ?? 0)
export const useRef_ = (symbol: string) => usePrices((s) => s.ref[symbol] ?? 0)
export const useChange24 = (symbol: string) =>
  usePrices((s) => (s.open[symbol] ? s.prices[symbol] / s.open[symbol] - 1 : 0))

const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.577

/** Starts live crypto prices (Binance public stream) with a simulator fallback. Safe to call repeatedly. */
export function startPriceFeed() {
  if (usePrices.getState().started) return () => {}
  usePrices.setState({ started: true })

  const liveSymbols = new Set<string>()
  const buffer: Map = {}
  const opens: Map = {}
  let ws: WebSocket | null = null
  let opened = false

  try {
    const streams = CRYPTO.map((s) => `${s.toLowerCase()}usdt@miniTicker`).join("/")
    ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`)
    ws.onopen = () => (opened = true)
    ws.onmessage = (ev) => {
      try {
        const d = JSON.parse(ev.data).data as { s: string; c: string; o: string }
        const sym = d.s.replace(/USDT$/, "")
        buffer[sym] = parseFloat(d.c)
        opens[sym] = parseFloat(d.o)
      } catch {}
    }
    ws.onerror = () => ws?.close()
    ws.onclose = () => {
      liveSymbols.clear()
      usePrices.setState({ source: "sim" })
    }
  } catch {
    ws = null
  }

  const fallback = setTimeout(() => {
    if (!opened) ws?.close()
  }, 3000)

  const flush = setInterval(() => {
    const syms = Object.keys(buffer)
    if (!syms.length) return
    usePrices.setState((s) => {
      const prices = { ...s.prices }
      const ref = { ...s.ref }
      const open = { ...s.open }
      for (const sym of syms) {
        if (!liveSymbols.has(sym)) {
          liveSymbols.add(sym)
          ref[sym] = buffer[sym] // rebase signal anchors onto the real market once
        }
        prices[sym] = buffer[sym]
        open[sym] = opens[sym]
        delete buffer[sym]
      }
      return { prices, ref, open, source: "live" }
    })
  }, 1000)

  const sim = setInterval(() => {
    usePrices.setState((s) => {
      const prices = { ...s.prices }
      for (const a of ASSETS) {
        if (liveSymbols.has(a.symbol)) continue
        const vol = a.market === "crypto" ? 0.0016 : 0.0008
        // slight pull back toward the reference so the demo never drifts far
        const pull = (s.ref[a.symbol] - prices[a.symbol]) / s.ref[a.symbol]
        prices[a.symbol] = prices[a.symbol] * (1 + vol * gauss() + pull * 0.01)
      }
      return { prices }
    })
  }, 1500)

  return () => {
    clearTimeout(fallback)
    clearInterval(flush)
    clearInterval(sim)
    ws?.close()
    usePrices.setState({ started: false })
  }
}
