import { describe, expect, it } from "vitest"
import { firstTouch, priceAt, type Candle } from "@/lib/server/market"

const M = 5 * 60 * 1000
const t0 = Date.UTC(2026, 10, 14, 12, 0, 0)
const c = (i: number, low: number, high: number, close = 100): Candle => ({ openTime: t0 + i * M, open: 100, high, low, close })

describe("firstTouch", () => {
  it("finds a long's target when it is hit first", () => {
    const r = firstTouch("long", 102, 98, t0, [c(0, 99, 101), c(1, 99.5, 102.5), c(2, 97, 100)])
    expect(r.hit).toBe("target")
    expect(r.price).toBe(102)
    expect(r.at).toBe(t0 + 2 * M)
  })
  it("finds a long's stop when it is hit first", () => {
    expect(firstTouch("long", 102, 98, t0, [c(0, 97.5, 101), c(1, 99, 103)]).hit).toBe("stop")
  })
  it("counts the stop when both levels fall in one candle (conservative)", () => {
    expect(firstTouch("long", 102, 98, t0, [c(0, 97, 103)]).hit).toBe("stop")
    expect(firstTouch("short", 98, 102, t0, [c(0, 97, 103)]).hit).toBe("stop")
  })
  it("returns nothing while price stays between the levels", () => {
    expect(firstTouch("long", 102, 98, t0, [c(0, 99, 101), c(1, 98.5, 101.9)]).hit).toBeNull()
  })
  it("handles shorts", () => {
    expect(firstTouch("short", 98, 102, t0, [c(0, 97.9, 101)]).hit).toBe("target")
    expect(firstTouch("short", 98, 102, t0, [c(0, 99, 102.1)]).hit).toBe("stop")
  })
  it("ignores candles that closed before the signal", () => {
    expect(firstTouch("long", 102, 98, t0 + 2 * M, [c(0, 90, 110), c(1, 90, 110), c(2, 99, 101)]).hit).toBeNull()
  })
  it("uses only the close of the candle the signal was published in", () => {
    // the wick above the target happened before the signal; the close did not reach it
    const since = t0 + 2 * 60 * 1000
    expect(firstTouch("long", 102, 98, since, [c(0, 97, 105, 100)]).hit).toBeNull()
    expect(firstTouch("long", 102, 98, since, [c(0, 97, 105, 102.5)]).hit).toBe("target")
  })
  it("falls back to the live price when candles have not caught up", () => {
    expect(firstTouch("long", 102, 98, t0, [c(0, 99, 101)], 102.3).hit).toBe("target")
    expect(firstTouch("long", 102, 98, t0, [c(0, 99, 101)], 97.9).hit).toBe("stop")
    expect(firstTouch("long", 102, 98, t0, [c(0, 99, 101)], 100).hit).toBeNull()
  })
})

describe("priceAt", () => {
  it("returns the close of the candle containing the time", () => {
    const candles = [c(0, 0, 0, 10), c(1, 0, 0, 11), c(2, 0, 0, 12)]
    expect(priceAt(candles, t0 + M + 1000)).toBe(11)
    expect(priceAt(candles, t0 + 10 * M)).toBe(12)
  })
})
