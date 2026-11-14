import { ASSETS, CRYPTO, STOCKS, assetBySymbol, type Market } from "./assets"
import { between, intBetween, mulberry32, pick, round, type Rand } from "./seed"
import { TRADERS, traderById } from "./traders"

export type Side = "long" | "short"

export interface Signal {
  id: string
  traderId: string
  symbol: string
  market: Market
  side: Side
  /** Entry relative to the asset's reference price (so live prices stay coherent). */
  entryOffset: number
  /** Absolute entry, used for signals created at runtime. */
  entry?: number
  tp1: number // fraction from entry, positive
  tp2: number
  sl: number // fraction from entry, positive
  timeframe: "1H" | "4H" | "1D"
  status: "active" | "closed"
  resultPct?: number
  minutesAgo: number
  createdAt?: number
  note: string
  copilot: string
  /** Set on signals stored in the database. */
  outcome?: "target" | "stop" | "expired"
  exit?: number
  closedAt?: number
  expiresAt?: number
  live?: boolean
}

const NOTES_LONG = [
  "Reclaimed the weekly level with volume. Looking for continuation.",
  "Higher low on the 4H, funding reset. Clean risk below the range.",
  "Breakout retest holding. Invalidation is clear, target is the prior high.",
  "Strong relative strength vs the market. Buying the pullback.",
  "Earnings drift setup with support right under entry.",
]
const NOTES_SHORT = [
  "Rejected at resistance twice. Momentum fading.",
  "Lower high after a failed breakout. Short with a tight stop.",
  "Overextended into a supply zone. Fading the move.",
]
const COPILOT = [
  "The trader is buying after price held a level that has acted as a floor three times this month. Risk is capped at the stop, about {sl} below entry, and the first target pays about {rr}× that risk.",
  "This follows a pullback inside an uptrend. If price closes below the stop, the idea is wrong and the position exits automatically. Position size is scaled to your daily risk cap.",
  "Momentum and volume both support this direction. The setup has a {wr} historical hit rate for this trader on similar patterns. Volatility is normal, so Risk Guard keeps your standard size.",
]

function makeSignal(r: Rand, id: string, traderId: string, status: Signal["status"]): Signal {
  const t = traderById(traderId)
  const market = pick(r, t.markets)
  const symbol = r() < 0.55 ? pick(r, t.favorites.filter((s) => assetBySymbol(s).market === market).concat(market === "crypto" ? CRYPTO.slice(0, 3) : STOCKS.slice(0, 3))) : pick(r, market === "crypto" ? CRYPTO : STOCKS)
  const side: Side = r() < 0.78 ? "long" : "short"
  const vol = market === "crypto" ? 1.4 : 1
  const sl = round(between(r, 0.014, 0.03) * vol, 4)
  const tp1 = round(sl * between(r, 1.5, 2.4), 4)
  const tp2 = round(tp1 * between(r, 1.6, 2.1), 4)
  const won = r() < t.winRate
  const sig: Signal = {
    id,
    traderId,
    symbol,
    market,
    side,
    entryOffset: round(between(r, -0.012, 0.008), 4),
    tp1,
    tp2,
    sl,
    timeframe: pick(r, ["1H", "4H", "4H", "1D"] as const),
    status,
    minutesAgo: status === "active" ? intBetween(r, 4, 600) : intBetween(r, 720, 60 * 24 * 30),
    note: pick(r, side === "long" ? NOTES_LONG : NOTES_SHORT),
    copilot: pick(r, COPILOT)
      .replace("{sl}", `${(sl * 100).toFixed(1)}%`)
      .replace("{rr}", (tp1 / sl).toFixed(1))
      .replace("{wr}", `${Math.round(t.winRate * 100)}%`),
  }
  if (status === "closed") sig.resultPct = won ? round(r() < 0.35 ? tp2 : tp1, 4) : -sl
  return sig
}

function buildSignals() {
  const r = mulberry32(4242)
  const out: Signal[] = []
  let n = 0
  TRADERS.forEach((t, i) => {
    const active = i < 6 ? 2 : i < 14 ? 1 : r() < 0.5 ? 1 : 0
    for (let a = 0; a < active; a++) out.push(makeSignal(r, `s${++n}`, t.id, "active"))
    for (let c = 0; c < 3; c++) out.push(makeSignal(r, `s${++n}`, t.id, "closed"))
  })
  return out
}

export const SIGNALS: Signal[] = buildSignals()

export const signalsByTrader = (traderId: string) => SIGNALS.filter((s) => s.traderId === traderId)

/** Runtime signal factory used by the live engine and the trader studio. */
export function liveSignal(r: () => number, traderId: string, symbol: string, entry: number): Signal {
  const base = makeSignal(r, `live-${Date.now()}-${Math.floor(r() * 1e6)}`, traderId, "active")
  const asset = ASSETS.find((a) => a.symbol === symbol)
  return {
    ...base,
    symbol,
    market: asset?.market ?? base.market,
    entry,
    entryOffset: 0,
    minutesAgo: 0,
    createdAt: Date.now(),
  }
}

export const entryOf = (s: Signal, ref: number) => s.entry ?? ref * (1 + s.entryOffset)
export const targetsOf = (s: Signal, entry: number) => {
  const dir = s.side === "long" ? 1 : -1
  return { tp1: entry * (1 + dir * s.tp1), tp2: entry * (1 + dir * s.tp2), sl: entry * (1 - dir * s.sl) }
}
export const pnlOf = (s: { side: Side }, entry: number, price: number) =>
  s.side === "long" ? price / entry - 1 : entry / price - 1
