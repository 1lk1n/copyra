// Database row <-> app type mappers (shared by client and server).
import type { Signal } from "@/lib/mock/signals"
import type { Connection, LogEntry, Position, Txn } from "@/lib/store"

const n = (v: unknown) => (v == null ? undefined : Number(v))
const t = (v: unknown) => (v ? Date.parse(String(v)) : undefined)

export interface SignalRow {
  id: string
  trader_id: string
  symbol: string
  side: "long" | "short"
  entry: number | string
  tp1: number | string
  tp2: number | string
  sl: number | string
  timeframe: string
  note: string
  copilot: string
  source: string
  created_at: string
  expires_at: string
  status?: "active" | "target" | "stop" | "expired"
  exit?: number | null
  closed_at?: string | null
}

export function toSignal(r: SignalRow): Signal {
  const entry = Number(r.entry)
  const frac = (v: number | string) => Math.abs(Number(v) / entry - 1)
  const closed = r.status && r.status !== "active"
  const exit = n(r.exit)
  const resultPct = closed && exit ? (r.side === "long" ? exit / entry - 1 : entry / exit - 1) : undefined
  return {
    id: r.id,
    traderId: r.trader_id,
    symbol: r.symbol,
    market: "crypto",
    side: r.side,
    entryOffset: 0,
    entry,
    tp1: frac(r.tp1),
    tp2: frac(r.tp2),
    sl: frac(r.sl),
    timeframe: (["1H", "4H", "1D"].includes(r.timeframe) ? r.timeframe : "4H") as Signal["timeframe"],
    status: closed ? "closed" : "active",
    resultPct,
    minutesAgo: 0,
    createdAt: t(r.created_at),
    expiresAt: t(r.expires_at),
    note: r.note,
    copilot: r.copilot,
    outcome: closed ? (r.status as Signal["outcome"]) : undefined,
    exit,
    closedAt: t(r.closed_at),
    live: true,
  }
}

export function toPosition(r: Record<string, unknown>): Position {
  return {
    id: String(r.id),
    signalId: (r.signal_id as string) ?? undefined,
    traderId: String(r.trader_id),
    symbol: String(r.symbol),
    side: r.side as Position["side"],
    entry: Number(r.entry),
    size: Number(r.size),
    auto: !!r.auto,
    openedAt: t(r.opened_at)!,
    status: r.status as Position["status"],
    exit: n(r.exit),
    pnl: n(r.pnl),
    closedAt: t(r.closed_at),
    tp: n(r.tp),
    sl: n(r.sl),
    platform: (r.platform as string) ?? undefined,
    exitReason: (r.exit_reason as Position["exitReason"]) ?? undefined,
  }
}

export function toConnection(r: Record<string, unknown>): Connection {
  return {
    id: String(r.platform),
    mode: r.mode as Connection["mode"],
    canTrade: !!r.can_trade,
    balance: Number(r.balance),
    connectedAt: t(r.created_at)!,
    address: (r.address as string) ?? undefined,
    simulated: r.simulated !== false,
    meta: (r.meta as Connection["meta"]) ?? undefined,
  }
}

export function toLog(r: Record<string, unknown>): LogEntry {
  return {
    id: String(r.id),
    at: t(r.created_at)!,
    level: r.level as LogEntry["level"],
    text: String(r.text),
    traderId: (r.trader_id as string) ?? undefined,
    symbol: (r.symbol as string) ?? undefined,
  }
}

export function toTxn(r: Record<string, unknown>): Txn {
  return { id: String(r.id), type: r.type as Txn["type"], amount: Number(r.amount), method: String(r.method), at: t(r.created_at)! }
}
