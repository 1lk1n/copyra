// Pure trading rules shared by the client, server actions and tests.
// The database copy engine (copy_signal in supabase/migrations) mirrors copySize; tests/db checks they agree.

export type Side = "long" | "short"
export type PlanId = "base" | "auto" | "pro"

/** Round a price to a sensible number of significant digits. */
export const roundP = (p: number) => Number(p.toPrecision(p >= 1000 ? 7 : 6))

/** Size of a copied trade: 25% of the allocation, ×0.85 on Pro with volatility sizing, capped by the daily cap, at least $1. */
export function copySize(allocation: number, plan: PlanId | null | undefined, risk: { dailyCap?: number; volSizing?: boolean } = {}) {
  let size = Math.round(allocation * 0.25)
  if (plan === "pro" && risk.volSizing) size = Math.round(size * 0.85)
  return Math.max(1, Math.min(size, risk.dailyCap ?? 500))
}

/** Why a signal can no longer be entered at this price, or null if it still can. */
export function entryBlocked(side: Side, price: number, tp: number, sl: number): "target" | "stop" | null {
  const long = side === "long"
  if (long ? price >= tp : price <= tp) return "target"
  if (long ? price <= sl : price >= sl) return "stop"
  return null
}

/** Levels for a seller's signal from a stop distance (fraction of entry) and reward-to-risk. */
export function levelsFor(entry: number, side: Side, slPct: number, rr: number) {
  const dir = side === "long" ? 1 : -1
  return {
    sl: roundP(entry * (1 - dir * slPct)),
    tp1: roundP(entry * (1 + dir * slPct * rr)),
    tp2: roundP(entry * (1 + dir * slPct * rr * 1.8)),
  }
}

/** Return of a position as a fraction (positive = profit). */
export const returnOf = (side: Side, entry: number, exit: number) => (side === "long" ? exit / entry - 1 : entry / exit - 1)

/** P&L in dollars, rounded to cents, exactly as the database computes it. */
export const pnlOf = (side: Side, entry: number, exit: number, size: number) => Math.round(size * returnOf(side, entry, exit) * 100) / 100
