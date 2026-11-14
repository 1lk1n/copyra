import { describe, expect, it } from "vitest"
import { draftFrom, type Analysis } from "@/lib/server/signal-gen"

const base: Analysis = { symbol: "BTC", price: 65000, hi24: 67000, lo24: 63000, e20: 64000, e50: 64500, rsi: 40, u: 0.06, score: -3, rangePos: 0.5 }

describe("draftFrom", () => {
  it("follows a down-trend with a short", () => {
    const d = draftFrom(base, "standard")
    expect(d.side).toBe("short")
    expect(d.tp1).toBeLessThan(d.entry)
    expect(d.sl).toBeGreaterThan(d.entry)
  })
  it("follows an up-trend with a long", () => {
    const d = draftFrom({ ...base, e20: 66000, e50: 64000, rsi: 60, score: 3 }, "standard")
    expect(d.side).toBe("long")
    expect(d.tp1).toBeGreaterThan(d.entry)
    expect(d.sl).toBeLessThan(d.entry)
  })
  it("trades back into the range when there is no trend", () => {
    expect(draftFrom({ ...base, score: 0, rangePos: 0.2 }, "standard").side).toBe("long")
    expect(draftFrom({ ...base, score: 0, rangePos: 0.8 }, "standard").side).toBe("short")
  })
  it("does not chase an overstretched move (RSI extreme)", () => {
    // strong down-trend but RSI 20: fade from the lower half of the range
    expect(draftFrom({ ...base, rsi: 20, rangePos: 0.1 }, "standard").side).toBe("long")
  })
  it("places the target closer than the stop, by style", () => {
    for (const style of ["standard", "swing", "scalp"] as const) {
      const d = draftFrom(base, style)
      const tp = Math.abs(d.tp1 / d.entry - 1)
      const sl = Math.abs(d.sl / d.entry - 1)
      expect(tp).toBeLessThan(sl)
      expect(Math.abs(d.tp2 / d.entry - 1)).toBeGreaterThan(tp)
    }
    expect(Math.abs(draftFrom(base, "standard").tp1 / 65000 - 1)).toBeCloseTo(0.28 * 0.06, 3)
    expect(draftFrom(base, "swing").timeframe).toBe("4H")
  })
  it("keeps a minimum target distance on quiet markets (scalp)", () => {
    const d = draftFrom({ ...base, u: 0.012 }, "scalp")
    expect(Math.abs(d.tp1 / d.entry - 1)).toBeGreaterThanOrEqual(0.0015 - 1e-6)
  })
  it("writes a note and Copilot text that match the trade and never promise profit", () => {
    const d = draftFrom(base, "standard")
    expect(d.note).toMatch(/Selling/)
    expect(d.note).toMatch(/Target 1\.68%, stop 4\.80%/)
    expect(d.copilot).toMatch(/smaller reward than risk/)
    expect(`${d.note} ${d.copilot}`).not.toMatch(/guarantee|risk-free/i)
  })
})
