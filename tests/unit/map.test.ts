import { describe, expect, it } from "vitest"
import { toConnection, toLog, toPosition, toSignal, type SignalRow } from "@/lib/db/map"
import { entryOf, pnlOf, targetsOf } from "@/lib/mock/signals"

const row: SignalRow = {
  id: "11111111-1111-4111-8111-111111111111",
  trader_id: "t1",
  symbol: "BTC",
  side: "long",
  entry: "65000",
  tp1: "66092",
  tp2: "67000",
  sl: "61880",
  timeframe: "1H",
  note: "n",
  copilot: "c",
  source: "market-seed",
  created_at: "2026-11-14T19:00:00Z",
  expires_at: "2026-11-16T19:00:00Z",
}

describe("toSignal", () => {
  it("stores levels as fractions of entry so the card shows the original prices", () => {
    const s = toSignal({ ...row, status: "active" })
    expect(s.entry).toBe(65000)
    expect(s.tp1).toBeCloseTo(0.0168)
    expect(s.sl).toBeCloseTo(0.048)
    const t = targetsOf(s, entryOf(s, 1)) // the reference price is ignored when entry is set
    expect(t.tp1).toBeCloseTo(66092)
    expect(t.sl).toBeCloseTo(61880)
    expect(s.status).toBe("active")
    expect(s.createdAt).toBe(Date.parse("2026-11-14T19:00:00Z"))
  })
  it("maps short levels the same way", () => {
    const s = toSignal({ ...row, side: "short", tp1: "63908", sl: "68120", status: "active" })
    const t = targetsOf(s, s.entry!)
    expect(t.tp1).toBeCloseTo(63908)
    expect(t.sl).toBeCloseTo(68120)
  })
  it("marks closed signals with their real outcome and result", () => {
    const s = toSignal({ ...row, status: "target", exit: 66092, closed_at: "2026-11-15T01:00:00Z" })
    expect(s.status).toBe("closed")
    expect(s.outcome).toBe("target")
    expect(s.resultPct).toBeCloseTo(pnlOf(s, 65000, 66092))
    const stop = toSignal({ ...row, status: "stop", exit: 61880 })
    expect(stop.resultPct).toBeLessThan(0)
  })
  it("falls back to 4H for unknown timeframes", () => {
    expect(toSignal({ ...row, timeframe: "15m" }).timeframe).toBe("4H")
  })
})

describe("toPosition", () => {
  it("converts numeric strings and timestamps", () => {
    const p = toPosition({ id: "p1", signal_id: "s1", trader_id: "t1", symbol: "ETH", side: "short", entry: "1830.91", size: "375", auto: true, opened_at: "2026-11-14T19:00:00Z", status: "closed", exit: "1800.151", pnl: "6.41", exit_reason: "target", closed_at: "2026-11-15T00:00:00Z", tp: "1800.151", sl: "1918.794", platform: "binance" })
    expect(p.entry).toBe(1830.91)
    expect(p.size).toBe(375)
    expect(p.pnl).toBe(6.41)
    expect(p.exitReason).toBe("target")
    expect(p.signalId).toBe("s1")
    expect(p.closedAt).toBe(Date.parse("2026-11-15T00:00:00Z"))
  })
  it("leaves exit fields empty for open positions", () => {
    const p = toPosition({ id: "p2", trader_id: "t1", symbol: "BTC", side: "long", entry: 1, size: 1, auto: false, opened_at: "2026-11-14T19:00:00Z", status: "open", exit: null, pnl: null })
    expect(p.exit).toBeUndefined()
    expect(p.pnl).toBeUndefined()
    expect(p.signalId).toBeUndefined()
  })
})

describe("toConnection and toLog", () => {
  it("treats a connection as simulated unless the server verified it", () => {
    expect(toConnection({ platform: "binance", mode: "api", can_trade: true, balance: "8420", created_at: "2026-11-14T19:00:00Z" }).simulated).toBe(true)
    const w = toConnection({ platform: "phantom", mode: "wallet", can_trade: true, simulated: false, balance: "12.5", address: "abc", meta: { sol: 0.1 }, created_at: "2026-11-14T19:00:00Z" })
    expect(w.simulated).toBe(false)
    expect(w.id).toBe("phantom")
    expect(w.balance).toBe(12.5)
  })
  it("turns activity ids into strings", () => {
    expect(toLog({ id: 42, created_at: "2026-11-14T19:00:00Z", level: "success", text: "Filled" }).id).toBe("42")
  })
})
