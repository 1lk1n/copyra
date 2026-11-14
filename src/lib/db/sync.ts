"use client"

import type { RealtimeChannel } from "@supabase/supabase-js"
import { createElement } from "react"
import { toast } from "sonner"
import { SignalToast } from "@/components/app/signal-toast"
import { ensureTrader, loadState, saveProfile } from "@/lib/actions/account"
import { syncPositions } from "@/lib/actions/trading"
import { hasPlan } from "@/lib/config"
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts"
import type { Signal } from "@/lib/mock/signals"
import { registerTraders, traderById } from "@/lib/mock/traders"
import { useDemo, type LogEntry, type Position, type Role } from "@/lib/store"
import { supabase } from "@/lib/supabase/client"
import { toLog, toPosition, toSignal, type SignalRow } from "./map"

const FRESH = 90_000
let booted = false
let hydrating: Promise<void> | null = null
let hydratedUid: string | null = null
let channel: RealtimeChannel | null = null
let poll: ReturnType<typeof setInterval> | null = null
let lastProfile = ""
let quiet = true // no toasts until the first load is done

/* ---------------- public signals + sellers (no login needed) ---------------- */

export async function refreshSignals() {
  try {
    const r = await fetch("/api/signals", { cache: "no-store" })
    if (!r.ok) return
    const rows = (await r.json()) as SignalRow[]
    applySignals(rows.map(toSignal))
  } catch {}
}

export async function loadTraders() {
  const { data } = await supabase().from("traders").select("id, slug, name, bio, style, markets")
  if (data) registerTraders(data as Parameters<typeof registerTraders>[0])
}

function applySignals(list: Signal[]) {
  const s = useDemo.getState()
  const known = new Set(s.signals.map((x) => x.id))
  const fresh = list.filter((x) => !known.has(x.id) && x.status === "active" && Date.now() - (x.createdAt ?? 0) < FRESH)
  s.setSignals(list)
  if (quiet || !s.uid || !s.signals.length) return
  for (const sig of fresh.slice(0, 2)) {
    const f = s.following.find((x) => x.traderId === sig.traderId)
    if (!f) continue
    const auto = f.autopilot && hasPlan(s.plan, "auto") && s.connections.some((c) => c.canTrade)
    toast.custom((id) => createElement(SignalToast, { id, signal: sig, channel: s.alerts.telegram ? "telegram" : "email", auto, pro: s.plan === "pro" }), {
      duration: auto ? 7000 : 12000,
    })
  }
}

/* ---------------- user data ---------------- */

async function refreshPositions() {
  const uid = useDemo.getState().uid
  if (!uid) return
  const { data } = await supabase().from("positions").select("*").eq("user_id", uid).order("opened_at", { ascending: false }).limit(200)
  if (data) applyPositions(data.map(toPosition))
}

function applyPositions(list: Position[]) {
  const s = useDemo.getState()
  const prev = new Map(s.positions.map((p) => [p.id, p]))
  s.setPositions(list)
  if (quiet) return
  for (const p of list) {
    const before = prev.get(p.id)
    const t = traderById(p.traderId)
    if (!before && p.auto && p.status === "open" && Date.now() - p.openedAt < FRESH) {
      toast.success(`Autopilot copied ${t.name}`, { description: `${p.side.toUpperCase()} ${p.symbol} · $${p.size} paper trade` })
    } else if (before?.status === "open" && p.status === "closed" && p.exitReason !== "manual") {
      const pnl = p.pnl ?? 0
      const money = `${pnl >= 0 ? "+" : "−"}$${Math.abs(pnl).toFixed(2)}`
      if (p.exitReason === "target") toast.success(`Target hit on ${p.symbol}`, { description: `${money} · copied from ${t.name}` })
      else toast(`${p.exitReason === "stop" ? "Stop hit" : "Closed"} on ${p.symbol}`, { description: `${money} · the stop did its job` })
    }
  }
}

const logQueue: LogEntry[] = []
let logTimer: ReturnType<typeof setInterval> | null = null

async function refreshActivity() {
  const uid = useDemo.getState().uid
  if (!uid) return
  const { data } = await supabase().from("activity").select("*").eq("user_id", uid).order("id", { ascending: false }).limit(60)
  if (!data) return
  const s = useDemo.getState()
  const known = new Set([...s.autoLog.map((l) => l.id), ...logQueue.map((l) => l.id)])
  const fresh = data.map(toLog).filter((l) => !known.has(l.id)).reverse() // oldest first
  if (!fresh.length) return
  if (quiet) return s.addLog(fresh.reverse())
  // release one line at a time so the copy pipeline reads step by step
  logQueue.push(...fresh)
  if (!logTimer)
    logTimer = setInterval(() => {
      const next = logQueue.shift()
      if (next) useDemo.getState().addLog([next])
      if (!logQueue.length && logTimer) {
        clearInterval(logTimer)
        logTimer = null
      }
    }, 450)
}

const timers: Record<string, ReturnType<typeof setTimeout>> = {}
function soon(key: string, fn: () => unknown, ms = 300) {
  clearTimeout(timers[key])
  timers[key] = setTimeout(fn, ms)
}

/** Pull everything that may have changed (after a server action or on the poll). */
export function refreshAll() {
  soon("sig", refreshSignals, 0)
  soon("pos", refreshPositions, 0)
  soon("act", refreshActivity, 0)
}

async function tick() {
  const r = await syncPositions().catch(() => null)
  void r
  refreshAll()
}

function startLive(uid: string) {
  stopLive()
  const sb = supabase()
  channel = sb
    .channel(`user-${uid}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "signals" }, () => soon("sig", refreshSignals))
    .on("postgres_changes", { event: "*", schema: "public", table: "positions", filter: `user_id=eq.${uid}` }, () => soon("pos", refreshPositions))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "activity", filter: `user_id=eq.${uid}` }, () => soon("act", refreshActivity))
    .subscribe()
  poll = setInterval(tick, 20_000)
  void tick()
}

function stopLive() {
  if (channel) void supabase().removeChannel(channel)
  channel = null
  if (poll) clearInterval(poll)
  poll = null
}

/* ---------------- hydrate + profile write-behind ---------------- */

const profileOf = () => {
  const s = useDemo.getState()
  return {
    name: s.user?.name,
    role: s.user?.role,
    kyc: s.kyc,
    onboarded: s.onboarded,
    plan: s.plan,
    billing: s.billing,
    creatorPlan: s.creatorPlan,
    traderVerified: s.traderVerified,
    balance: s.balance,
    alerts: s.alerts,
    riskGuard: s.riskGuard,
    xp: s.xp,
  }
}

export function hydrate(): Promise<void> {
  if (hydrating) return hydrating
  hydrating = (async () => {
    quiet = true
    const r = await loadState().catch(() => null)
    if (!r || !r.ok || !r.data) {
      if (r && !r.ok) toast.error(r.error)
      hydratedUid = null
      stopLive()
      useDemo.getState().load({ uid: null, user: null })
      return
    }
    const d = r.data
    if (d.trader) registerTraders([d.trader as Parameters<typeof registerTraders>[0][number]])
    useDemo.getState().load({
      uid: d.uid,
      isDemo: d.isDemo,
      traderId: d.trader?.id ?? null,
      user: d.user,
      kyc: d.kyc,
      onboarded: d.onboarded,
      plan: d.plan,
      billing: d.billing,
      creatorPlan: d.creatorPlan,
      traderVerified: d.traderVerified,
      balance: d.balance,
      alerts: d.alerts,
      riskGuard: d.riskGuard,
      xp: d.xp,
      connections: d.connections,
      following: d.following,
      positions: d.positions,
      autoLog: d.autoLog,
      txns: d.txns,
      likes: d.likes,
      saves: d.saves,
      votes: d.votes,
      courseProgress: d.courseProgress,
      ownedCourses: d.ownedCourses,
    })
    lastProfile = JSON.stringify(profileOf())
    hydratedUid = d.uid
    await refreshSignals()
    startLive(d.uid)
    setTimeout(() => (quiet = false), 1500)
  })().finally(() => {
    hydrating = null
  })
  return hydrating
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
function watchProfile() {
  useDemo.subscribe(() => {
    const s = useDemo.getState()
    if (!s.uid || hydrating) return
    const j = JSON.stringify(profileOf())
    if (j === lastProfile) return
    const becameTrader = JSON.parse(lastProfile || "{}").role !== "trader" && s.user?.role === "trader"
    lastProfile = j
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(async () => {
      const r = await saveProfile(profileOf())
      if (!r.ok) toast.error(r.error)
      if (becameTrader && !useDemo.getState().traderId) {
        const t = await ensureTrader()
        if (t.ok) {
          registerTraders([t.data as Parameters<typeof registerTraders>[0][number]])
          useDemo.getState().load({ traderId: t.data.id })
        }
      }
    }, 400)
  })
}

/** Start-up: restore the session, load data, keep it live. Safe to call once. */
export async function bootstrap() {
  if (booted) return
  booted = true
  try {
    localStorage.removeItem("copyra-demo-v1")
  } catch {}
  watchProfile()
  window.addEventListener("copyra:resync", () => void hydrate())
  window.addEventListener("copyra:refresh", () => refreshAll())
  const sb = supabase()
  void loadTraders()
  const { data } = await sb.auth.getSession()
  if (data.session) await hydrate()
  else void refreshSignals()
  useDemo.getState().setHydrated()
  sb.auth.onAuthStateChange((event, session) => {
    // never await Supabase inside this callback
    if (event === "SIGNED_OUT") {
      hydratedUid = null
      stopLive()
    } else if (session && session.user.id !== hydratedUid && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED")) {
      setTimeout(() => void hydrate(), 0)
    }
  })
}

/* ---------------- sign-in helpers ---------------- */

export async function signIn(email: string, password: string) {
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message)
  hydratedUid = null
  await hydrate()
}

export async function signUp(name: string, email: string, password: string, role: Role) {
  const { error } = await supabase().rpc("register_account", { p_email: email, p_password: password, p_name: name, p_role: role })
  if (error) throw new Error(error.message)
  await signIn(email, password)
  if (role === "trader") {
    const t = await ensureTrader()
    if (t.ok) {
      registerTraders([t.data as Parameters<typeof registerTraders>[0][number]])
      useDemo.getState().load({ traderId: t.data.id })
    }
  }
}

/** Sign in to one of the shared demo accounts. */
export async function enterDemo(role: Role) {
  const a = DEMO_ACCOUNTS[role]
  if (useDemo.getState().uid) await supabase().auth.signOut()
  await signIn(a.email, a.password)
}
