"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase/client"

export interface TapeEvent {
  id: number
  kind: "copy" | "profit" | "loss"
  maskedUser: string
  traderId: string
  symbol: string
  side: "long" | "short"
  amount: number
  auto: boolean
  at: number
}

const toEvent = (r: Record<string, unknown>): TapeEvent => ({
  id: Number(r.id),
  kind: r.kind as TapeEvent["kind"],
  maskedUser: String(r.masked_user),
  traderId: String(r.trader_id),
  symbol: String(r.symbol),
  side: r.side as TapeEvent["side"],
  amount: Number(r.amount),
  auto: !!r.auto,
  at: Date.parse(String(r.created_at)),
})

/** Public anonymised trade tape (written by database triggers), live via realtime with a polling fallback. */
export function useTape({ limit = 12, traderId, kind }: { limit?: number; traderId?: string; kind?: TapeEvent["kind"] } = {}) {
  const [events, setEvents] = useState<TapeEvent[] | null>(null)
  useEffect(() => {
    let alive = true
    const sb = supabase()
    const load = async () => {
      let q = sb.from("trade_events").select("*").order("id", { ascending: false }).limit(limit)
      if (traderId) q = q.eq("trader_id", traderId)
      if (kind) q = q.eq("kind", kind)
      const { data } = await q
      if (alive && data) setEvents(data.map(toEvent))
    }
    void load()
    const ch = sb
      .channel(`tape-${traderId ?? "all"}-${kind ?? "any"}-${Math.random().toString(36).slice(2, 7)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "trade_events" }, () => void load())
      .subscribe()
    const t = setInterval(load, 15000)
    return () => {
      alive = false
      clearInterval(t)
      void sb.removeChannel(ch)
    }
  }, [limit, traderId, kind])
  return events
}
