// Closes open positions whose target or stop was reached, judged on real candles. No next/* imports.
import type { SupabaseClient } from "@supabase/supabase-js"
import { firstTouch, getCandles, getPrices, priceAt } from "./market"

const MAX_AGE = 48 * 3600 * 1000

export async function settlePositions(sb: SupabaseClient, uid: string) {
  const { data: open } = await sb
    .from("positions")
    .select("id, symbol, side, tp, sl, opened_at")
    .eq("user_id", uid)
    .eq("status", "open")
  if (!open?.length) return 0
  const prices = await getPrices().catch(() => ({}) as Record<string, { price: number }>)
  const symbols = [...new Set(open.map((p) => p.symbol as string))].filter((s) => prices[s])
  const candles = Object.fromEntries(
    await Promise.all(symbols.map(async (s) => [s, await getCandles(s, "5m", 1000).catch(() => [])] as const)),
  )
  let changed = 0
  await Promise.all(
    open.map(async (p) => {
      const c = candles[p.symbol]
      if (!c) return
      const since = Date.parse(p.opened_at)
      let patch: Record<string, unknown> | null = null
      if (p.tp && p.sl) {
        const t = firstTouch(p.side, +p.tp, +p.sl, since, c, prices[p.symbol]?.price)
        if (t.hit) patch = { status: "closed", exit: t.price, exit_reason: t.hit, closed_at: new Date(t.at).toISOString() }
      }
      if (!patch && Date.now() - since > MAX_AGE) {
        patch = { status: "closed", exit: priceAt(c, since + MAX_AGE), exit_reason: "expired", closed_at: new Date(since + MAX_AGE).toISOString() }
      }
      if (!patch) return
      const { error } = await sb.from("positions").update(patch).eq("id", p.id).eq("status", "open")
      if (!error) changed++
    }),
  )
  return changed
}
