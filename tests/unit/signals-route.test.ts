import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SignalRow } from "@/lib/db/map"
import type { Candle } from "@/lib/server/market"

const state = vi.hoisted(() => ({ rows: [] as SignalRow[], prices: {} as Record<string, { price: number; open: number }>, candles: {} as Record<string, Candle[]> }))

vi.mock("@/lib/supabase/server", () => ({
  publicClient: () => ({ from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: state.rows, error: null }) }) }) }) }),
}))
vi.mock("@/lib/server/market", async (orig) => ({
  ...(await orig<typeof import("@/lib/server/market")>()),
  getPrices: vi.fn(async () => state.prices),
  getCandles: vi.fn(async (s: string) => state.candles[s] ?? []),
}))

const { GET } = await import("@/app/api/signals/route")

const M = 5 * 60 * 1000
const now = Date.now()
const iso = (t: number) => new Date(t).toISOString()
const sig = (id: string, symbol: string, side: "long" | "short", created: number, expires: number, tp1 = 102, sl = 98): SignalRow => ({
  id, trader_id: "t1", symbol, side, entry: 100, tp1, tp2: side === "long" ? 104 : 96, sl, timeframe: "1H", note: "", copilot: "", source: "manual", created_at: iso(created), expires_at: iso(expires),
})

beforeEach(() => {
  state.prices = { BTC: { price: 100, open: 100 }, ETH: { price: 100, open: 100 }, SOL: { price: 100, open: 100 } }
})

describe("GET /api/signals", () => {
  it("reports target, stop, expired and active from real candles", async () => {
    const created = now - 3600 * 1000
    state.rows = [
      sig("target", "BTC", "long", created, now + 3600e3),
      sig("stop", "ETH", "short", created, now + 3600e3, 98, 102),
      sig("expired", "SOL", "long", now - 50 * 3600e3, now - 2 * 3600e3),
      sig("active", "SOL", "long", created, now + 3600e3, 150, 50),
    ]
    state.candles = {
      BTC: [{ openTime: created + M, open: 100, high: 102.5, low: 99, close: 101 }],
      ETH: [{ openTime: created + M, open: 100, high: 102.5, low: 99.5, close: 101 }],
      SOL: Array.from({ length: 10 }, (_, i) => ({ openTime: now - 3 * 3600e3 + i * M, open: 100, high: 101, low: 99, close: 100.2 })),
    }
    const res = await GET()
    expect(res.headers.get("Cache-Control")).toBe("no-store")
    const body = (await res.json()) as (SignalRow & { status: string; exit: number | null })[]
    const by = Object.fromEntries(body.map((r) => [r.id, r]))
    expect(by.target).toMatchObject({ status: "target", exit: 102 })
    expect(by.stop).toMatchObject({ status: "stop", exit: 102 })
    expect(by.expired).toMatchObject({ status: "expired" })
    expect(by.expired.exit).toBeCloseTo(100.2)
    expect(by.active).toMatchObject({ status: "active", exit: null })
  })

  it("does not count price moves after a signal expired", async () => {
    const created = now - 50 * 3600e3
    const expires = now - 2 * 3600e3
    state.rows = [sig("late", "BTC", "long", created, expires)]
    state.candles = { BTC: [{ openTime: expires + M, open: 100, high: 110, low: 99, close: 105 }] }
    state.prices = { BTC: { price: 105, open: 100 } }
    const body = (await (await GET()).json()) as { status: string }[]
    expect(body[0].status).toBe("expired")
  })
})
