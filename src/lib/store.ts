"use client"

import { toast } from "sonner"
import { create } from "zustand"
import { resetMyData } from "./actions/account"
import { addTxn, createPost, react, removeConnection, removeFollow, saveConnection, saveCourse, saveFollow } from "./actions/social"
import { autopilotCatchUp, closePosition as closePositionAction } from "./actions/trading"
import type { PlanId } from "./config"
import type { Post } from "./mock/feed"
import type { Signal, Side } from "./mock/signals"
import { supabase } from "./supabase/client"

export type Role = "follower" | "trader"

export interface User {
  name: string
  email: string
  role: Role
}

export interface Connection {
  id: string
  mode: "oauth" | "api" | "wallet"
  canTrade: boolean
  balance: number
  connectedAt: number
  address?: string
  simulated?: boolean
  meta?: { sol?: number; usdc?: number; txCount?: number; firstTx?: number | null; solPrice?: number }
}

export interface Follow {
  traderId: string
  autopilot: boolean
  allocation: number
}

export interface Position {
  id: string
  signalId?: string
  traderId: string
  symbol: string
  side: Side
  entry: number
  size: number
  auto: boolean
  openedAt: number
  status: "open" | "closed"
  exit?: number
  pnl?: number
  closedAt?: number
  tp?: number
  sl?: number
  platform?: string
  exitReason?: "target" | "stop" | "manual" | "expired"
}

export interface LogEntry {
  id: string
  at: number
  level: "info" | "success" | "warn" | "loss"
  text: string
  traderId?: string
  symbol?: string
}

export interface Txn {
  id: string
  type: "deposit" | "withdrawal" | "subscription" | "payout"
  amount: number
  method: string
  at: number
}

export interface RiskGuard {
  dailyCap: number
  pauseOnDrawdown: number
  trailing: boolean
  volSizing: boolean
}

interface DemoState {
  hydrated: boolean
  uid: string | null
  isDemo: boolean
  traderId: string | null
  user: User | null
  kyc: "none" | "verified"
  onboarded: boolean
  plan: PlanId | null
  billing: "monthly" | "yearly"
  creatorPlan: boolean
  balance: number
  connections: Connection[]
  following: Follow[]
  alerts: { telegram: boolean; email: boolean; telegramHandle: string }
  positions: Position[]
  /** Signals stored in the database (latest 100, with real outcomes). */
  signals: Signal[]
  liveSignals: Signal[] // active signals (derived)
  executed: string[] // signal ids already copied (derived)
  publishedSignals: Signal[] // my own signals as a seller (derived)
  posts: Post[]
  likes: Record<string, boolean>
  saves: Record<string, boolean>
  votes: Record<string, number>
  courseProgress: Record<string, number[]>
  ownedCourses: string[]
  xp: number
  txns: Txn[]
  riskGuard: RiskGuard
  traderVerified: boolean
  autoLog: LogEntry[]

  setHydrated: () => void
  load: (s: Partial<DemoState>) => void
  setSignals: (s: Signal[]) => void
  setPositions: (p: Position[]) => void
  upsertPosition: (p: Position) => void
  register: (u: User) => void
  login: (u: User) => void
  logout: () => Promise<void>
  setRole: (role: Role) => void
  verifyKyc: () => void
  connect: (c: Omit<Connection, "connectedAt">) => void
  disconnect: (id: string) => void
  deposit: (amount: number, method: string) => void
  setPlan: (plan: PlanId, billing?: "monthly" | "yearly") => void
  setCreatorPlan: (on: boolean) => void
  finishOnboarding: () => void
  follow: (traderId: string) => void
  unfollow: (traderId: string) => void
  setAutopilot: (traderId: string, on: boolean) => void
  setAllocation: (traderId: string, amount: number) => void
  setAlerts: (a: Partial<DemoState["alerts"]>) => void
  closePosition: (id: string) => Promise<void>
  log: (e: Omit<LogEntry, "id" | "at">) => void
  addLog: (e: LogEntry[]) => void
  publishSignal: (s: Signal) => void
  addPost: (p: Post) => void
  toggleLike: (id: string) => void
  toggleSave: (id: string) => void
  vote: (postId: string, option: number) => void
  completeLesson: (course: string, lesson: number, xp: number) => void
  buyCourse: (slug: string) => void
  addXp: (n: number) => void
  setRiskGuard: (r: Partial<RiskGuard>) => void
  setTraderVerified: () => void
  reset: () => Promise<void>
}

const uid = () => Math.random().toString(36).slice(2, 10)

const initial = {
  uid: null,
  isDemo: false,
  traderId: null,
  user: null,
  kyc: "none" as const,
  onboarded: false,
  plan: null,
  billing: "monthly" as const,
  creatorPlan: false,
  balance: 0,
  connections: [],
  following: [],
  alerts: { telegram: false, email: false, telegramHandle: "" },
  positions: [] as Position[],
  executed: [] as string[],
  posts: [],
  likes: {},
  saves: {},
  votes: {},
  courseProgress: {},
  ownedCourses: [] as string[],
  xp: 0,
  txns: [],
  riskGuard: { dailyCap: 500, pauseOnDrawdown: 0.12, trailing: true, volSizing: true },
  traderVerified: false,
  autoLog: [] as LogEntry[],
}

type Res = { ok: true } | { ok: false; error: string }

/** Run a server write in the background; on failure tell the user and resync from the database. */
export function bg(p: Promise<Res>) {
  p.then((r) => {
    if (!r.ok) {
      toast.error(r.error)
      window.dispatchEvent(new Event("copyra:resync"))
    }
  }).catch(() => {
    toast.error("Connection problem. Your last change may not be saved.")
    window.dispatchEvent(new Event("copyra:resync"))
  })
}

const allocTimers: Record<string, ReturnType<typeof setTimeout>> = {}

export const useDemo = create<DemoState>()((set, get) => {
  const derive = (signals: Signal[], positions: Position[], traderId: string | null) => ({
    liveSignals: signals.filter((s) => s.status === "active"),
    publishedSignals: traderId ? signals.filter((s) => s.traderId === traderId) : [],
    executed: positions.map((p) => p.signalId).filter((x): x is string => !!x),
  })
  const saveF = (traderId: string, catchUp = false) => {
    const f = get().following.find((x) => x.traderId === traderId)
    if (!f) return
    const saved = saveFollow(f.traderId, f.autopilot, f.allocation)
    bg(saved)
    // switching Autopilot on also copies the trader's signals that are still open
    if (catchUp && f.autopilot && (get().plan === "auto" || get().plan === "pro"))
      saved.then(async (r) => {
        if (!r.ok) return
        const c = await autopilotCatchUp(traderId)
        if (!c.ok) return toast.error(c.error)
        if (c.data.reason === "no-account") return toast("Autopilot is on", { description: "Connect an account with trading enabled to start copying." })
        if (c.data.copied > 0) {
          toast.success(`Autopilot copied ${c.data.copied} open signal${c.data.copied > 1 ? "s" : ""}`, { description: "Paper trades at the live price, stop and target attached." })
          window.dispatchEvent(new Event("copyra:refresh"))
        }
      })
  }
  return {
    hydrated: false,
    ...initial,
    signals: [],
    liveSignals: [],
    publishedSignals: [],

    setHydrated: () => set({ hydrated: true }),
    load: (s) => {
      const st = { ...get(), ...s }
      set({ ...s, ...derive(st.signals, st.positions, st.traderId) })
    },
    setSignals: (signals) => set((s) => ({ signals, ...derive(signals, s.positions, s.traderId) })),
    setPositions: (positions) => set((s) => ({ positions, ...derive(s.signals, positions, s.traderId) })),
    upsertPosition: (p) =>
      set((s) => {
        const positions = s.positions.some((x) => x.id === p.id) ? s.positions.map((x) => (x.id === p.id ? p : x)) : [p, ...s.positions]
        return { positions, ...derive(s.signals, positions, s.traderId) }
      }),
    register: (user) => set({ user }),
    login: (user) => set({ user }),
    logout: async () => {
      await supabase().auth.signOut()
      set({ ...initial, ...derive(get().signals, [], null) })
    },
    setRole: (role) => {
      const u = get().user
      if (u) set({ user: { ...u, role }, creatorPlan: role === "trader" ? true : get().creatorPlan })
    },
    verifyKyc: () => set((s) => ({ kyc: "verified", xp: s.xp + 50 })),
    connect: (c) => {
      set((s) => ({ connections: [...s.connections.filter((x) => x.id !== c.id), { ...c, connectedAt: Date.now() }] }))
      if (c.mode !== "wallet") bg(saveConnection({ id: c.id, mode: c.mode, canTrade: c.canTrade, balance: c.balance }))
    },
    disconnect: (id) => {
      set((s) => ({ connections: s.connections.filter((c) => c.id !== id) }))
      bg(removeConnection(id))
    },
    deposit: (amount, method) => {
      set((s) => ({ balance: s.balance + amount, txns: [{ id: uid(), type: "deposit", amount, method, at: Date.now() }, ...s.txns] }))
      bg(addTxn("deposit", amount, `${method} (simulated)`))
    },
    setPlan: (plan, billing) => set((s) => ({ plan, billing: billing ?? s.billing })),
    setCreatorPlan: (on) => set({ creatorPlan: on }),
    finishOnboarding: () => set((s) => ({ onboarded: true, xp: s.xp + 50 })),
    follow: (traderId) => {
      if (get().following.some((f) => f.traderId === traderId)) return
      const s = get()
      set({ following: [...s.following, { traderId, autopilot: s.plan === "auto" || s.plan === "pro", allocation: 1000 }] })
      saveF(traderId, true)
    },
    unfollow: (traderId) => {
      set((s) => ({ following: s.following.filter((f) => f.traderId !== traderId) }))
      bg(removeFollow(traderId))
    },
    setAutopilot: (traderId, on) => {
      set((s) => ({ following: s.following.map((f) => (f.traderId === traderId ? { ...f, autopilot: on } : f)) }))
      saveF(traderId, on)
    },
    setAllocation: (traderId, amount) => {
      set((s) => ({ following: s.following.map((f) => (f.traderId === traderId ? { ...f, allocation: amount } : f)) }))
      clearTimeout(allocTimers[traderId])
      allocTimers[traderId] = setTimeout(() => saveF(traderId), 500)
    },
    setAlerts: (a) => set((s) => ({ alerts: { ...s.alerts, ...a } })),
    closePosition: async (id) => {
      const r = await closePositionAction(id)
      if (!r.ok) {
        toast.error(r.error)
        return
      }
      get().upsertPosition(r.data)
      const pnl = r.data.pnl ?? 0
      toast(`Closed ${r.data.symbol} at market`, { description: `${pnl >= 0 ? "+" : "−"}$${Math.abs(pnl).toFixed(2)} · paper trade` })
      window.dispatchEvent(new Event("copyra:refresh"))
    },
    log: (e) => set((s) => ({ autoLog: [{ ...e, id: uid(), at: Date.now() }, ...s.autoLog].slice(0, 60) })),
    addLog: (e) => set((s) => ({ autoLog: [...e, ...s.autoLog].slice(0, 60) })),
    publishSignal: (sig) =>
      set((s) => {
        const signals = [sig, ...s.signals.filter((x) => x.id !== sig.id)]
        return { signals, xp: s.xp + 25, ...derive(signals, s.positions, s.traderId) }
      }),
    addPost: (p) => {
      set((s) => ({ posts: [p, ...s.posts] }))
      if (p.kind === "text") bg(createPost({ kind: "text", body: p.text, traderId: get().traderId, tags: p.tags }).then((r) => (r.ok ? { ok: true as const } : r)))
    },
    toggleLike: (id) => {
      const on = !get().likes[id]
      set((s) => ({ likes: { ...s.likes, [id]: on } }))
      bg(react(id, "like", on ? 1 : null))
    },
    toggleSave: (id) => {
      const on = !get().saves[id]
      set((s) => ({ saves: { ...s.saves, [id]: on } }))
      bg(react(id, "save", on ? 1 : null))
    },
    vote: (postId, option) => {
      set((s) => ({ votes: { ...s.votes, [postId]: option } }))
      bg(react(postId, "vote", option))
    },
    completeLesson: (course, lesson, xp) => {
      const done = get().courseProgress[course] ?? []
      if (done.includes(lesson)) return
      const lessons = [...done, lesson]
      set((s) => ({ courseProgress: { ...s.courseProgress, [course]: lessons }, xp: s.xp + xp }))
      bg(saveCourse(course, lessons, get().ownedCourses.includes(course)))
    },
    buyCourse: (slug) => {
      set((s) => ({ ownedCourses: [...s.ownedCourses, slug] }))
      bg(saveCourse(slug, get().courseProgress[slug] ?? [], true))
    },
    addXp: (n) => set((s) => ({ xp: s.xp + n })),
    setRiskGuard: (r) => set((s) => ({ riskGuard: { ...s.riskGuard, ...r } })),
    setTraderVerified: () => set({ traderVerified: true }),
    reset: async () => {
      await resetMyData()
      await get().logout()
    },
  }
})

export const LEVELS = [
  { name: "Newcomer", at: 0 },
  { name: "Explorer", at: 300 },
  { name: "Strategist", at: 800 },
  { name: "Market Pro", at: 1600 },
  { name: "Legend", at: 3000 },
]

export function levelOf(xp: number) {
  let i = 0
  while (i < LEVELS.length - 1 && xp >= LEVELS[i + 1].at) i++
  const cur = LEVELS[i]
  const next = LEVELS[i + 1]
  return {
    index: i + 1,
    name: cur.name,
    next: next?.name,
    progress: next ? (xp - cur.at) / (next.at - cur.at) : 1,
    toNext: next ? next.at - xp : 0,
  }
}
