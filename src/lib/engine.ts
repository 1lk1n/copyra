"use client"

import { toast } from "sonner"
import { demoSignal, executeSignal as executeAction } from "./actions/trading"
import { refreshAll } from "./db/sync"
import type { Signal } from "./mock/signals"
import { traderById } from "./mock/traders"
import { useDemo } from "./store"

/** Size a copied trade from the follower's allocation and Pro Risk Guard settings (mirrors the server). */
export function sizeFor(traderId: string) {
  const s = useDemo.getState()
  const f = s.following.find((x) => x.traderId === traderId)
  let size = Math.round((f?.allocation ?? 1000) * 0.25)
  if (s.plan === "pro" && s.riskGuard.volSizing) size = Math.round(size * 0.85)
  return Math.min(size, s.riskGuard.dailyCap)
}

/** Copy a signal by hand: a paper trade at the live price, stored in the database. */
export async function executeSignal(sig: Signal) {
  const r = await executeAction(sig.id)
  if (!r.ok) {
    toast.error(r.error)
    return null
  }
  useDemo.getState().upsertPosition(r.data.position)
  toast.success(`Executed ${sig.side.toUpperCase()} ${sig.symbol}`, { description: `$${r.data.position.size} paper trade on ${r.data.platform}` })
  refreshAll()
  return r.data.position.size
}

let busy = false

/** A live demo seller you follow publishes a short-term signal from the current market. */
export async function fireSignal() {
  if (busy) return
  busy = true
  const id = toast.loading("Asking a live seller for a fresh signal…")
  try {
    const r = await demoSignal()
    if (!r.ok) {
      toast.error(r.error, { id })
      return
    }
    toast.dismiss(id)
    if (r.data.autoFollowed) {
      const s = useDemo.getState()
      if (!s.following.some((f) => f.traderId === "t1")) useDemo.setState({ following: [...s.following, { traderId: "t1", autopilot: s.plan === "auto" || s.plan === "pro", allocation: 1000 }] })
      toast(`You now follow ${traderById("t1").name}`, { description: "Live signals come from the demo sellers you follow." })
    }
    refreshAll()
  } finally {
    busy = false
  }
}
