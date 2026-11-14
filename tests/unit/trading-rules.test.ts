import { describe, expect, it } from "vitest"
import { copySize, entryBlocked, levelsFor, pnlOf, returnOf, roundP } from "@/lib/trading-rules"

describe("copySize", () => {
  it("takes 25% of the allocation", () => {
    expect(copySize(1000, "auto", { dailyCap: 500 })).toBe(250)
    expect(copySize(1500, "auto", { dailyCap: 500 })).toBe(375)
  })
  it("never exceeds the daily cap", () => {
    expect(copySize(10_000, "auto", { dailyCap: 500 })).toBe(500)
    expect(copySize(10_000, "pro", { dailyCap: 120, volSizing: true })).toBe(120)
  })
  it("applies volatility sizing only on Pro", () => {
    expect(copySize(1000, "pro", { dailyCap: 500, volSizing: true })).toBe(Math.round(250 * 0.85))
    expect(copySize(1000, "pro", { dailyCap: 500, volSizing: false })).toBe(250)
    expect(copySize(1000, "auto", { dailyCap: 500, volSizing: true })).toBe(250)
  })
  it("defaults the cap to $500 and never returns less than $1", () => {
    expect(copySize(4000, "auto")).toBe(500)
    expect(copySize(1, "auto", { dailyCap: 500 })).toBe(1)
  })
})

describe("entryBlocked", () => {
  it("allows entry between stop and target", () => {
    expect(entryBlocked("long", 100, 102, 98)).toBeNull()
    expect(entryBlocked("short", 100, 98, 102)).toBeNull()
  })
  it("blocks a long at or past its target or stop", () => {
    expect(entryBlocked("long", 102, 102, 98)).toBe("target")
    expect(entryBlocked("long", 103, 102, 98)).toBe("target")
    expect(entryBlocked("long", 98, 102, 98)).toBe("stop")
    expect(entryBlocked("long", 90, 102, 98)).toBe("stop")
  })
  it("blocks a short at or past its target or stop", () => {
    expect(entryBlocked("short", 97, 98, 102)).toBe("target")
    expect(entryBlocked("short", 102.5, 98, 102)).toBe("stop")
  })
})

describe("levelsFor", () => {
  it("puts a long's stop below entry and targets above", () => {
    const l = levelsFor(100, "long", 0.02, 2)
    expect(l.sl).toBeCloseTo(98)
    expect(l.tp1).toBeCloseTo(104)
    expect(l.tp2).toBeCloseTo(107.2)
  })
  it("mirrors the levels for a short", () => {
    const l = levelsFor(100, "short", 0.02, 2)
    expect(l.sl).toBeCloseTo(102)
    expect(l.tp1).toBeCloseTo(96)
    expect(l.tp2).toBeCloseTo(92.8)
  })
  it("always satisfies the database rule (target and stop on the right side)", () => {
    for (const entry of [0.06014, 1.2, 72.33, 1833.5, 65641.8]) {
      for (const side of ["long", "short"] as const) {
        for (const slPct of [0.005, 0.02, 0.08]) {
          for (const rr of [1, 2.5, 5]) {
            const { tp1, sl } = levelsFor(entry, side, slPct, rr)
            if (side === "long") expect(tp1 > entry && sl < entry).toBe(true)
            else expect(tp1 < entry && sl > entry).toBe(true)
          }
        }
      }
    }
  })
})

describe("P&L", () => {
  it("is positive when a long rises and a short falls", () => {
    expect(returnOf("long", 100, 110)).toBeCloseTo(0.1)
    expect(returnOf("short", 100, 90)).toBeCloseTo(100 / 90 - 1)
    expect(returnOf("short", 100, 110)).toBeLessThan(0)
  })
  it("rounds dollars to cents like the database", () => {
    expect(pnlOf("long", 65_000, 66_092, 375)).toBe(6.3)
    expect(pnlOf("long", 100, 95, 250)).toBe(-12.5)
  })
})

describe("roundP", () => {
  it("keeps enough precision for cheap and expensive coins", () => {
    expect(roundP(65641.83219)).toBe(65641.83)
    expect(roundP(0.0601437)).toBe(0.0601437)
    expect(roundP(1833.51234)).toBe(1833.512)
    expect(roundP(72.3349)).toBe(72.3349)
  })
})
