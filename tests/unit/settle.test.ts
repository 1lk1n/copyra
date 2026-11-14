import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Candle } from "@/lib/server/market"

const market = vi.hoisted(() => ({ prices: {} as Record<string, { price: number; open: number }>, candles: {} as Record<string, Candle[]> }))
vi.mock("@/lib/server/market", async (orig) => ({
  ...(await orig<typeof import("@/lib/server/market")>()),
  getPrices: vi.fn(async () => market.prices),
  getCandles: vi.fn(async (s: string) => market.candles[s] ?? []),
}))

const { settlePositions } = await import("@/lib/server/settle")

const M = 5 * 60 * 1000
const now = Date.now()
const candle = (openTime: number, low: number, high: number, close = (low + high) / 2): Candle => ({ openTime, open: close, high, low, close })

/** Minimal stand-in for the Supabase query builder used by settlePositions. */
function fakeDb(open: Record<string, unknown>[]) {
  const updates: { id: string; patch: Record<string, unknown> }[] = []
  const db = {
    from: () => ({
      select: () => ({ eq: () => ({ eq: async () => ({ data: open }) }) }),
      update: (patch: Record<string, unknown>) => ({
        eq: (_c: string, id: string) => ({
          eq: async () => {
            updates.push({ id, patch })
            return { error: null }
          },
        }),
      }),
    }),
  }
  return { db: db as never, updates }
}

beforeEach(() => {
  market.prices = { BTC: { price: 100, open: 100 }, ETH: { price: 100, open: 100 } }
  market.candles = {}
})

describe("settlePositions", () => {
  it("closes at the target when real candles reach it", async () => {
    const opened = now - 60 * M
    market.candles.BTC = [candle(opened, 99, 101), candle(opened + M, 99.5, 102.4), candle(opened + 2 * M, 97, 100)]
    const { db, updates } = fakeDb([{ id: "a", symbol: "BTC", side: "long", tp: 102, sl: 98, opened_at: new Date(opened).toISOString() }])
    expect(await settlePositions(db, "u")).toBe(1)
    expect(updates[0].patch).toMatchObject({ status: "closed", exit: 102, exit_reason: "target" })
  })

  it("closes at the stop for a short that moved against it", async () => {
    const opened = now - 60 * M
    market.candles.ETH = [candle(opened, 99, 103)]
    const { db, updates } = fakeDb([{ id: "b", symbol: "ETH", side: "short", tp: 97, sl: 102, opened_at: new Date(opened).toISOString() }])
    await settlePositions(db, "u")
    expect(updates[0].patch).toMatchObject({ exit: 102, exit_reason: "stop" })
  })

  it("leaves a position open while price stays between the levels", async () => {
    const opened = now - 60 * M
    market.candles.BTC = [candle(opened, 99, 101), candle(opened + M, 98.5, 101.5)]
    const { db, updates } = fakeDb([{ id: "c", symbol: "BTC", side: "long", tp: 102, sl: 98, opened_at: new Date(opened).toISOString() }])
    expect(await settlePositions(db, "u")).toBe(0)
    expect(updates).toHaveLength(0)
  })

  it("closes at market as expired after 48 hours", async () => {
    const opened = now - 49 * 3600 * 1000
    market.candles.BTC = Array.from({ length: 600 }, (_, i) => candle(opened + i * M, 99, 101, 100.5))
    const { db, updates } = fakeDb([{ id: "d", symbol: "BTC", side: "long", tp: 102, sl: 98, opened_at: new Date(opened).toISOString() }])
    await settlePositions(db, "u")
    expect(updates[0].patch).toMatchObject({ status: "closed", exit_reason: "expired", exit: 100.5 })
  })

  it("skips symbols without market data (stocks) instead of guessing", async () => {
    const { db, updates } = fakeDb([{ id: "e", symbol: "NVDA", side: "long", tp: 200, sl: 150, opened_at: new Date(now - 60 * M).toISOString() }])
    expect(await settlePositions(db, "u")).toBe(0)
    expect(updates).toHaveLength(0)
  })

  it("does nothing when there are no open positions", async () => {
    const { db } = fakeDb([])
    expect(await settlePositions(db, "u")).toBe(0)
  })
})
