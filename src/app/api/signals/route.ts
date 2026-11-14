import type { SignalRow } from "@/lib/db/map"
import { firstTouch, getCandles, getPrices, priceAt } from "@/lib/server/market"
import { publicClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

/** Latest signals with their real outcome, judged on Binance 5-minute candles. */
export async function GET() {
  const { data, error } = await publicClient().from("signals").select("*").order("created_at", { ascending: false }).limit(100)
  if (error) return Response.json({ error: error.message }, { status: 500 })
  const rows = (data ?? []) as SignalRow[]
  const prices = await getPrices().catch(() => ({}) as Record<string, { price: number }>)
  const symbols = [...new Set(rows.map((r) => r.symbol))]
  const candles = Object.fromEntries(await Promise.all(symbols.map(async (s) => [s, await getCandles(s, "5m", 1000).catch(() => [])] as const)))
  const now = Date.now()
  const out = rows.map((r) => {
    const c = candles[r.symbol] ?? []
    const since = Date.parse(r.created_at)
    const expires = Date.parse(r.expires_at)
    const window = c.filter((k) => k.openTime < expires)
    const t = firstTouch(r.side, +r.tp1, +r.sl, since, window, now < expires ? prices[r.symbol]?.price : undefined)
    if (t.hit) return { ...r, status: t.hit, exit: t.price, closed_at: new Date(t.at).toISOString() }
    if (now >= expires && c.length) return { ...r, status: "expired", exit: priceAt(c, expires), closed_at: r.expires_at }
    return { ...r, status: "active", exit: null, closed_at: null }
  })
  return Response.json(out, { headers: { "Cache-Control": "no-store" } })
}
