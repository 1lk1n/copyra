// Drafts a signal from the live market: trend, momentum and the last 24 hours' range.
import { getCandles, getPrices } from "./market"

export type Style = "standard" | "swing" | "scalp"

export interface Draft {
  symbol: string
  side: "long" | "short"
  entry: number
  tp1: number
  tp2: number
  sl: number
  timeframe: "1H" | "4H" | "1D"
  note: string
  copilot: string
  score: number
}

const MULT: Record<Style, [number, number, number]> = {
  standard: [0.28, 0.6, 0.8],
  swing: [0.45, 0.9, 1.1],
  scalp: [0.1, 0.25, 0.35],
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const roundP = (p: number) => Number(p.toPrecision(p >= 1000 ? 7 : 6))
const pctS = (v: number) => `${(v * 100).toFixed(2)}%`
const money = (p: number) => `$${p >= 1000 ? p.toLocaleString("en-US", { maximumFractionDigits: 0 }) : p >= 1 ? p.toFixed(2) : p.toFixed(4)}`

function ema(values: number[], period: number) {
  const k = 2 / (period + 1)
  let e = values[0]
  for (let i = 1; i < values.length; i++) e = values[i] * k + e * (1 - k)
  return e
}

function rsi(closes: number[], period = 14) {
  let gain = 0
  let loss = 0
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1]
    if (d > 0) gain += d
    else loss -= d
  }
  gain /= period
  loss /= period
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1]
    gain = (gain * (period - 1) + Math.max(d, 0)) / period
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period
  }
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)
}

export async function analyze(symbol: string) {
  const [candles, prices] = await Promise.all([getCandles(symbol, "1h", 200), getPrices()])
  const closes = candles.map((c) => c.close)
  const price = prices[symbol]?.price ?? closes[closes.length - 1]
  const last24 = candles.slice(-24)
  const hi24 = Math.max(...last24.map((c) => c.high))
  const lo24 = Math.min(...last24.map((c) => c.low))
  const e20 = ema(closes, 20)
  const e50 = ema(closes, 50)
  const r = rsi(closes)
  const u = clamp((hi24 - lo24) / price, 0.012, 0.06)
  const score = Math.sign(e20 - e50) + Math.sign(price - e50) + (r > 55 ? 1 : r < 45 ? -1 : 0)
  const rangePos = (price - lo24) / Math.max(hi24 - lo24, price * 0.001)
  return { symbol, price, hi24, lo24, e20, e50, rsi: r, u, score, rangePos }
}

export type Analysis = Awaited<ReturnType<typeof analyze>>

/** Turn an analysis into concrete levels. `mode` "trend" follows the score, "fade" trades back into the range. */
export function draftFrom(a: Analysis, style: Style, mode: "auto" | "fade" = "auto"): Draft {
  const extreme = a.rsi > 75 || a.rsi < 25
  const fade = mode === "fade" || a.score === 0 || extreme
  const side: "long" | "short" = fade ? (a.rangePos < 0.5 ? "long" : "short") : a.score > 0 ? "long" : "short"
  const [m1, m2, ms] = MULT[style]
  const dir = side === "long" ? 1 : -1
  const t1 = style === "scalp" ? Math.max(m1 * a.u, 0.0015) : m1 * a.u
  const entry = roundP(a.price)
  const tp1 = roundP(entry * (1 + dir * t1))
  const tp2 = roundP(entry * (1 + dir * m2 * a.u))
  const sl = roundP(entry * (1 - dir * ms * a.u))
  const tpPct = Math.abs(tp1 / entry - 1)
  const slPct = Math.abs(sl / entry - 1)
  const vsAvg = a.price / a.e50 - 1
  const trendWord = a.e20 > a.e50 ? "up" : "down"
  const note = fade
    ? `${a.symbol} is ${a.rangePos < 0.5 ? "in the lower" : "in the upper"} half of its 24h range (${money(a.lo24)}–${money(a.hi24)}) with RSI ${a.rsi.toFixed(0)}. ${side === "long" ? "Buying" : "Selling"} for a move back toward the middle. Target ${pctS(tpPct)}, stop ${pctS(slPct)}.`
    : `Short-term trend is ${trendWord}: price is ${pctS(Math.abs(vsAvg))} ${vsAvg >= 0 ? "above" : "below"} its 50-hour average, RSI ${a.rsi.toFixed(0)}. ${side === "long" ? "Buying" : "Selling"} with the trend. Target ${pctS(tpPct)}, stop ${pctS(slPct)}.`
  const copilot = `The last 24 hours ranged ${money(a.lo24)}–${money(a.hi24)} (${pctS(a.u)}). The first target sits about ${Math.round((t1 / a.u) * 100)}% of that range away and the stop about ${Math.round(ms * 100)}%, so this setup aims for a high hit rate with a smaller reward than risk (${(tpPct / slPct).toFixed(2)}× per trade). Outcomes are never certain: the stop caps the loss if the idea is wrong.`
  return { symbol: a.symbol, side, entry, tp1, tp2, sl, timeframe: style === "swing" ? "4H" : "1H", note, copilot, score: a.score }
}

export async function draftSignal(symbol: string, style: Style, mode: "auto" | "fade" = "auto") {
  return draftFrom(await analyze(symbol), style, mode)
}
