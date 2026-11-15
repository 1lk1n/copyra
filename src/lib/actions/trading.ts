"use server"

import { PLATFORMS } from "@/lib/config"
import { toPosition, toSignal, type SignalRow } from "@/lib/db/map"
import { traderById } from "@/lib/mock/traders"
import { COINS, firstTouch, getCandles, getPrices, livePrice } from "@/lib/server/market"
import { settlePositions } from "@/lib/server/settle"
import { draftSignal, roundP } from "@/lib/server/signal-gen"
import { requireUser, run } from "@/lib/supabase/server"
import { copySize, entryBlocked, levelsFor } from "@/lib/trading-rules"

const DEMO_SELLERS = ["t1", "t3", "t5", "t8", "t10"]
const fmt = (p: number) => `$${p >= 1000 ? p.toLocaleString("en-US", { maximumFractionDigits: 2 }) : p >= 1 ? p.toFixed(2) : p.toFixed(4)}`

async function telegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chat = process.env.TELEGRAM_CHAT_ID
  if (!token || !chat) return false
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(4000),
    })
    return r.ok
  } catch {
    return false
  }
}

const tgText = (trader: string, s: { side: string; symbol: string; entry: number; tp1: number; sl: number; note: string }) =>
  `📡 ${trader} on Copyra\n${s.side.toUpperCase()} ${s.symbol} at ${fmt(s.entry)}\nTarget ${fmt(s.tp1)} · Stop ${fmt(s.sl)}\n\n${s.note}\n\nPaper-trading demo. Not financial advice.`

/** A seller publishes a signal at the live market price. */
export async function publishSignal(input: { symbol: string; side: "long" | "short"; slPct: number; rr: number; timeframe: string; note: string; toFeed: boolean }) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { data: trader } = await sb.from("traders").select("id, name").eq("user_id", uid).maybeSingle()
    if (!trader) throw new Error("Switch to a seller account to publish signals.")
    if (!COINS.includes(input.symbol)) throw new Error("Stocks are not available in the demo version. Pick a crypto pair.")
    const slPct = Math.min(0.15, Math.max(0.002, input.slPct))
    const rr = Math.min(6, Math.max(0.2, input.rr))
    const entry = roundP(await livePrice(input.symbol))
    const row = {
      trader_id: trader.id,
      symbol: input.symbol,
      side: input.side,
      entry,
      ...levelsFor(entry, input.side, slPct, rr),
      timeframe: ["1H", "4H", "1D"].includes(input.timeframe) ? input.timeframe : "4H",
      note: input.note.trim().slice(0, 600),
      copilot: `Risk is capped at ${(slPct * 100).toFixed(1)}% below entry and the first target pays ${rr.toFixed(1)}× that risk. Entry was taken at the live market price when the signal was published.`,
      source: "manual",
    }
    const { data, error } = await sb.from("signals").insert(row).select("*").single()
    if (error) throw error
    if (input.toFeed && row.note) {
      await sb.from("posts").insert({ user_id: uid, author_name: trader.name, trader_id: trader.id, kind: "signal", body: row.note, signal_id: data.id, tags: [input.symbol] })
    }
    const [{ data: d }, sent] = await Promise.all([sb.rpc("signal_delivery", { p_signal: data.id }), telegram(tgText(trader.name, row))])
    const delivery = Array.isArray(d) ? d[0] : d
    return { signal: toSignal({ ...(data as SignalRow), status: "active" }), delivered: Number(delivery?.delivered ?? 0), copied: Number(delivery?.copied ?? 0), telegram: sent }
  })
}

/** "Simulate a signal": one of the live demo sellers you follow publishes a short-term setup from the current market. */
export async function demoSignal() {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const [{ data: follows }, { data: prof }] = await Promise.all([
      sb.from("follows").select("trader_id, autopilot").eq("user_id", uid),
      sb.from("profiles").select("plan").eq("id", uid).single(),
    ])
    let pool = (follows ?? []).filter((f) => DEMO_SELLERS.includes(f.trader_id))
    let autoFollowed = false
    if (!pool.length) {
      const autopilot = prof?.plan === "auto" || prof?.plan === "pro"
      const { error } = await sb.from("follows").upsert({ user_id: uid, trader_id: "t1", autopilot, allocation: 1000 })
      if (error) throw error
      pool = [{ trader_id: "t1", autopilot }]
      autoFollowed = true
    }
    const auto = pool.filter((f) => f.autopilot)
    const from = auto.length ? auto : pool
    const traderId = from[Math.floor(Math.random() * from.length)].trader_id as string
    const favs = traderById(traderId).favorites.filter((s) => COINS.includes(s))
    const { data: recent } = await sb
      .from("signals")
      .select("symbol")
      .eq("trader_id", traderId)
      .gte("created_at", new Date(Date.now() - 30 * 60 * 1000).toISOString())
    const used = new Set((recent ?? []).map((r) => r.symbol))
    const choices = [...favs, ...COINS.slice(0, 5)].filter((s) => !used.has(s))
    const symbol = (choices.length ? choices : COINS)[Math.floor(Math.random() * Math.min(4, (choices.length ? choices : COINS).length))]
    const d = await draftSignal(symbol, "scalp")
    const { data, error } = await sb.rpc("demo_publish_signal", {
      p_trader: traderId,
      p_symbol: d.symbol,
      p_side: d.side,
      p_entry: d.entry,
      p_tp1: d.tp1,
      p_tp2: d.tp2,
      p_sl: d.sl,
      p_timeframe: d.timeframe,
      p_note: d.note,
      p_copilot: d.copilot,
      p_source: "demo-trigger",
    })
    if (error) throw error
    const row = (Array.isArray(data) ? data[0] : data) as SignalRow
    void telegram(tgText(traderById(traderId).name, d))
    return { signal: toSignal({ ...row, status: "active" }), autoFollowed, traderId }
  })
}

/** Copy a signal by hand (paper trade at the live price). */
export async function executeSignal(signalId: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { data: s, error: se } = await sb.from("signals").select("*").eq("id", signalId).single()
    if (se || !s) throw new Error("This signal is no longer available.")
    const [{ data: p }, { data: f }, { data: conns }] = await Promise.all([
      sb.from("profiles").select("plan, risk_guard").eq("id", uid).single(),
      sb.from("follows").select("allocation").eq("user_id", uid).eq("trader_id", s.trader_id).maybeSingle(),
      sb.from("connections").select("platform").eq("user_id", uid).eq("can_trade", true).order("created_at"),
    ])
    const conn = (conns ?? []).find((c) => PLATFORMS.find((x) => x.id === c.platform)?.market === "crypto")
    if (!conn) throw new Error("Connect a crypto account with trading enabled first (Phantom works).")
    const price = roundP(await livePrice(s.symbol))
    const blocked = entryBlocked(s.side, price, +s.tp1, +s.sl)
    if (blocked === "target") throw new Error("This signal already reached its target.")
    if (blocked === "stop") throw new Error("This signal already hit its stop.")
    const size = copySize(Number(f?.allocation ?? 1000), p?.plan, (p?.risk_guard ?? {}) as { dailyCap?: number; volSizing?: boolean })
    const { data: pos, error } = await sb
      .from("positions")
      .insert({ user_id: uid, signal_id: s.id, trader_id: s.trader_id, symbol: s.symbol, side: s.side, entry: price, size, tp: s.tp1, sl: s.sl, platform: conn.platform, auto: false })
      .select("*")
      .single()
    if (error) throw new Error(error.code === "23505" ? "You already copied this signal." : error.message)
    const name = PLATFORMS.find((x) => x.id === conn.platform)?.name ?? conn.platform
    await sb.from("activity").insert([
      { user_id: uid, level: "info", text: `Paper order sent to ${name}: ${s.side.toUpperCase()} $${size} of ${s.symbol}`, trader_id: s.trader_id, symbol: s.symbol, signal_id: s.id },
      { user_id: uid, level: "success", text: `Filled ${s.side.toUpperCase()} ${s.symbol} at ${fmt(price)}. Stop and target attached.`, trader_id: s.trader_id, symbol: s.symbol, signal_id: s.id },
    ])
    return { position: toPosition(pos), platform: name }
  })
}

/**
 * Autopilot was just switched on for a trader: also copy that trader's signals that are still open
 * (not expired, target and stop not yet touched on real candles, live price still between them).
 */
export async function autopilotCatchUp(traderId: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const [{ data: p }, { data: f }, { data: conns }, { data: sigs }, { data: mine }] = await Promise.all([
      sb.from("profiles").select("plan, risk_guard").eq("id", uid).single(),
      sb.from("follows").select("allocation, autopilot").eq("user_id", uid).eq("trader_id", traderId).maybeSingle(),
      sb.from("connections").select("platform").eq("user_id", uid).eq("can_trade", true).order("created_at"),
      sb.from("signals").select("*").eq("trader_id", traderId).gt("expires_at", new Date().toISOString()).order("created_at"),
      sb.from("positions").select("signal_id").eq("user_id", uid).not("signal_id", "is", null),
    ])
    if (!f?.autopilot || (p?.plan !== "auto" && p?.plan !== "pro")) return { copied: 0, reason: "off" as const }
    const conn = (conns ?? []).find((c) => PLATFORMS.find((x) => x.id === c.platform)?.market === "crypto")
    if (!conn) return { copied: 0, reason: "no-account" as const }
    const taken = new Set((mine ?? []).map((m) => m.signal_id))
    const open = (sigs ?? []).filter((s) => !taken.has(s.id) && COINS.includes(s.symbol))
    if (!open.length) return { copied: 0, reason: "none" as const }

    const prices = await getPrices()
    const candles = Object.fromEntries(await Promise.all([...new Set(open.map((s) => s.symbol as string))].map(async (sym) => [sym, await getCandles(sym, "5m", 1000).catch(() => [])] as const)))
    const name = PLATFORMS.find((x) => x.id === conn.platform)?.name ?? conn.platform
    const trader = traderById(traderId).name
    const size = copySize(Number(f.allocation ?? 1000), p?.plan, (p?.risk_guard ?? {}) as { dailyCap?: number; volSizing?: boolean })
    let copied = 0
    for (const s of open) {
      const price = prices[s.symbol]?.price
      if (!price) continue
      if (firstTouch(s.side, +s.tp1, +s.sl, Date.parse(s.created_at), candles[s.symbol] ?? []).hit) continue // already resolved
      if (entryBlocked(s.side, price, +s.tp1, +s.sl)) continue
      const entry = roundP(price)
      const { error } = await sb
        .from("positions")
        .insert({ user_id: uid, signal_id: s.id, trader_id: traderId, symbol: s.symbol, side: s.side, entry, size, tp: s.tp1, sl: s.sl, platform: conn.platform, auto: true })
      if (error) continue
      copied++
      const side = String(s.side).toUpperCase()
      await sb.from("activity").insert([
        { user_id: uid, level: "info", text: `Autopilot on for ${trader}: copying open signal ${side} ${s.symbol}`, trader_id: traderId, symbol: s.symbol, signal_id: s.id },
        { user_id: uid, level: "info", text: `Paper order sent to ${name}: ${side} $${size} of ${s.symbol}`, trader_id: traderId, symbol: s.symbol, signal_id: s.id },
        { user_id: uid, level: "success", text: `Filled ${side} ${s.symbol} at ${fmt(entry)} (live price). Stop and target attached.`, trader_id: traderId, symbol: s.symbol, signal_id: s.id },
      ])
    }
    return { copied, reason: copied ? ("ok" as const) : ("none" as const) }
  })
}

/** Close an open position at the live market price. */
export async function closePosition(id: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { data: p } = await sb.from("positions").select("symbol, status").eq("id", id).eq("user_id", uid).single()
    if (!p || p.status !== "open") throw new Error("Position is already closed.")
    const exit = roundP(await livePrice(p.symbol))
    const { data, error } = await sb.from("positions").update({ status: "closed", exit, exit_reason: "manual" }).eq("id", id).select("*").single()
    if (error) throw error
    return toPosition(data)
  })
}

/** Settle open positions against real candles. */
export async function syncPositions() {
  return run(async () => {
    const { sb, uid } = await requireUser()
    return settlePositions(sb, uid)
  })
}
