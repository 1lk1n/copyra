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
  let stopped = false
  let restPoll: ReturnType<typeof setInterval> | null = null
  const fallback: ReturnType<typeof setTimeout>[] = []

  // Real prices first from our API (Binance REST), so numbers are right before the stream connects.
  const pull = async () => {
    try {
      const r = await fetch("/api/prices", { cache: "no-store" })
      if (!r.ok) return
      const data = (await r.json()) as Record<string, { price: number; open: number }>
      for (const [sym, q] of Object.entries(data)) {
        buffer[sym] = q.price
        opens[sym] = q.open
      }
    } catch {}
  }
  void pull()

  const streams = CRYPTO.map((s) => `${s.toLowerCase()}usdt@miniTicker`).join("/")
  const URLS = [`wss://stream.binance.com:443/stream?streams=${streams}`, `wss://data-stream.binance.vision/stream?streams=${streams}`]
  const open = (i: number) => {
    if (stopped) return
    if (i >= URLS.length) {
      // websockets blocked: keep real prices flowing over REST
      if (!restPoll) restPoll = setInterval(pull, 4000)
      return
    }
    let opened = false
    try {
      ws = new WebSocket(URLS[i])
    } catch {
      return open(i + 1)
    }
    const sock = ws
    sock.onopen = () => {
      opened = true
      if (restPoll) clearInterval(restPoll)
      restPoll = null
    }
    sock.onmessage = (ev) => {
      try {
        const d = JSON.parse(ev.data).data as { s: string; c: string; o: string }
        const sym = d.s.replace(/USDT$/, "")
        buffer[sym] = parseFloat(d.c)
        opens[sym] = parseFloat(d.o)
      } catch {}
    }
    sock.onerror = () => sock.close()
    sock.onclose = () => {
      if (stopped) return
      fallback.push(setTimeout(() => open(opened ? i : i + 1), opened ? 2000 : 0))
    }
    fallback.push(
      setTimeout(() => {
        if (!opened) sock.close()
      }, 3000),
    )
  }
  open(0)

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
        if (a.market === "crypto") continue // crypto is always real market data
        const vol = 0.0008
        // slight pull back toward the reference so the demo never drifts far
        const pull = (s.ref[a.symbol] - prices[a.symbol]) / s.ref[a.symbol]
        prices[a.symbol] = prices[a.symbol] * (1 + vol * gauss() + pull * 0.01)
      }
      return { prices }
    })
  }, 1500)

  return () => {
    stopped = true
    fallback.forEach(clearTimeout)
    if (restPoll) clearInterval(restPoll)
    clearInterval(flush)
    clearInterval(sim)
    ws?.close()
    usePrices.setState({ started: false })
  }
}
