import { ASSETS } from "./assets"
import { between, intBetween, mulberry32, pick, type Rand } from "./seed"
import { TRADERS } from "./traders"

export interface LiveEvent {
  id: string
  user: number // masked user id seed
  traderId: string
  symbol: string
  side: "long" | "short"
  kind: "copied" | "closed" | "target"
  amount: number
  pnl: number
  secondsAgo: number
}

export function makeEvent(r: Rand, id: string, secondsAgo = 0): LiveEvent {
  const trader = TRADERS[Math.min(TRADERS.length - 1, Math.floor(r() * r() * TRADERS.length))]
  const asset = pick(
    r,
    ASSETS.filter((a) => trader.markets.includes(a.market)),
  )
  const kind = pick(r, ["copied", "closed", "target", "closed", "target"] as const)
  const amount = Math.round(between(r, 150, 6000) / 10) * 10
  const won = r() < 0.82
  const pnl = kind === "copied" ? 0 : Math.round(amount * between(r, 0.01, 0.12) * (won ? 1 : -0.45) * 100) / 100
  return {
    id,
    user: intBetween(r, 1000, 9999),
    traderId: trader.id,
    symbol: asset.symbol,
    side: r() < 0.8 ? "long" : "short",
    kind,
    amount,
    pnl,
    secondsAgo,
  }
}

const r0 = mulberry32(777)
export const INITIAL_EVENTS: LiveEvent[] = Array.from({ length: 8 }, (_, i) => makeEvent(r0, `e${i}`, 6 + i * 23))

export const FOLLOWER_WINS = (() => {
  const r = mulberry32(31337)
  return Array.from({ length: 14 }, (_, i) => {
    const t = TRADERS[intBetween(r, 0, 11)]
    return { id: `w${i}`, user: intBetween(r, 1000, 9999), traderId: t.id, amount: Math.round(between(r, 180, 4200)), days: intBetween(r, 5, 90) }
  })
})()
