// Real crypto market data (Binance public REST, Bybit fallback). No next/* imports: scripts use this too.

export const COINS = ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE", "LINK", "AVAX"]

const HOSTS = ["https://api.binance.com", "https://data-api.binance.vision"]

async function binance<T>(path: string): Promise<T> {
  let last: unknown = new Error("Binance unreachable")
  for (const h of HOSTS) {
    try {
      const r = await fetch(h + path, { signal: AbortSignal.timeout(4000), cache: "no-store" })
      if (r.ok) return (await r.json()) as T
      last = new Error(`Binance ${r.status}`)
    } catch (e) {
      last = e
    }
  }
  throw last
}

export type Quote = { price: number; open: number }
let priceCache: { at: number; data: Record<string, Quote> } | null = null

export async function getPrices(): Promise<Record<string, Quote>> {
  if (priceCache && Date.now() - priceCache.at < 2000) return priceCache.data
  let data: Record<string, Quote> = {}
  try {
    const syms = encodeURIComponent(JSON.stringify(COINS.map((c) => `${c}USDT`)))
    const rows = await binance<{ symbol: string; lastPrice: string; openPrice: string }[]>(`/api/v3/ticker/24hr?symbols=${syms}&type=MINI`)
    for (const r of rows) data[r.symbol.replace(/USDT$/, "")] = { price: +r.lastPrice, open: +r.openPrice }
  } catch {
    const r = await fetch("https://api.bybit.com/v5/market/tickers?category=spot", { signal: AbortSignal.timeout(5000), cache: "no-store" })
    const j = (await r.json()) as { result: { list: { symbol: string; lastPrice: string; prevPrice24h: string }[] } }
    data = {}
    for (const c of COINS) {
      const row = j.result.list.find((x) => x.symbol === `${c}USDT`)
      if (row) data[c] = { price: +row.lastPrice, open: +row.prevPrice24h }
    }
  }
  if (!Object.keys(data).length) throw new Error("No market data")
  priceCache = { at: Date.now(), data }
  return data
}

export async function livePrice(symbol: string) {
  const p = (await getPrices())[symbol]?.price
  if (!p) throw new Error(`${symbol} is not supported in the demo version (crypto only)`)
  return p
}

export type Candle = { openTime: number; open: number; high: number; low: number; close: number }
const candleCache = new Map<string, { at: number; data: Candle[] }>()

export async function getCandles(symbol: string, interval: "5m" | "1h" | "4h", limit: number): Promise<Candle[]> {
  const key = `${symbol}-${interval}-${limit}`
  const hit = candleCache.get(key)
  if (hit && Date.now() - hit.at < 30000) return hit.data
  const rows = await binance<[number, string, string, string, string][]>(`/api/v3/klines?symbol=${symbol}USDT&interval=${interval}&limit=${limit}`)
  const data = rows.map((k) => ({ openTime: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4] }))
  candleCache.set(key, { at: Date.now(), data })
  return data
}

const FIVE_MIN = 5 * 60 * 1000

/**
 * Which level did price reach first since `since`? Uses real 5-minute candles.
 * When target and stop fall inside the same candle we count the stop (conservative).
 */
export function firstTouch(side: "long" | "short", tp: number, sl: number, since: number, candles: Candle[], lastPrice?: number) {
  const long = side === "long"
  for (const c of candles) {
    const end = c.openTime + FIVE_MIN
    if (end <= since) continue
    const partial = c.openTime < since
    const hi = partial ? c.close : c.high
    const lo = partial ? c.close : c.low
    const hitTp = long ? hi >= tp : lo <= tp
    const hitSl = long ? lo <= sl : hi >= sl
    if (hitSl) return { hit: "stop" as const, price: sl, at: Math.max(since, Math.min(end, Date.now())) }
    if (hitTp) return { hit: "target" as const, price: tp, at: Math.max(since, Math.min(end, Date.now())) }
  }
  if (lastPrice) {
    if (long ? lastPrice <= sl : lastPrice >= sl) return { hit: "stop" as const, price: sl, at: Date.now() }
    if (long ? lastPrice >= tp : lastPrice <= tp) return { hit: "target" as const, price: tp, at: Date.now() }
  }
  return { hit: null, price: 0, at: 0 }
}

/** Close of the 5m candle that contains `at` (falls back to the last close). */
export function priceAt(candles: Candle[], at: number) {
  for (let i = candles.length - 1; i >= 0; i--) if (candles[i].openTime <= at) return candles[i].close
  return candles[candles.length - 1]?.close ?? 0
}
