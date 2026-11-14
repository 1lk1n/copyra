"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { PlanId } from "./config"
import { usePrices } from "./prices"
import type { Post } from "./mock/feed"
import type { Signal, Side } from "./mock/signals"

export type Role = "follower" | "trader"

export interface User {
  name: string
  email: string
  role: Role
}

export interface Connection {
  id: string
  mode: "oauth" | "api"
  canTrade: boolean
  balance: number
  connectedAt: number
}

export interface Follow {
  traderId: string
  autopilot: boolean
  allocation: number
}

export interface Position {
  id: string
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
  exitReason?: "target" | "stop" | "manual"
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
  liveSignals: Signal[]
  executed: string[] // signal ids already acted on
  publishedSignals: Signal[]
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
  register: (u: User) => void
  login: (u: User) => void
  enterDemo: (role: Role) => void
  logout: () => void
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
  openPosition: (p: Omit<Position, "id" | "openedAt" | "status">, signalId?: string) => void
  closePosition: (id: string, exit: number, reason?: Position["exitReason"]) => void
  log: (e: Omit<LogEntry, "id" | "at">) => void
  receiveSignal: (s: Signal) => void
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
  reset: () => void
}

const uid = () => Math.random().toString(36).slice(2, 10)

const initial = {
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
  positions: [],
  liveSignals: [],
  executed: [],
  publishedSignals: [],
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

const DEMO_PERSONA = {
  follower: { name: "Sam Rivera", email: "sam@copyra.demo", role: "follower" as const },
  trader: { name: "Alex Trades", email: "alex@copyra.demo", role: "trader" as const },
}

export const useDemo = create<DemoState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ...initial,

      setHydrated: () => set({ hydrated: true }),
      register: (user) => set({ ...initial, user, xp: 0 }),
      login: (user) => set({ user }),
      enterDemo: (role) => {
        const now = Date.now()
        const ref = usePrices.getState().prices
        set({
          ...initial,
          user: DEMO_PERSONA[role],
          kyc: "verified",
          onboarded: true,
          plan: "auto",
          creatorPlan: role === "trader",
          traderVerified: role === "trader",
          balance: 2500,
          connections: [
            { id: "binance", mode: "api", canTrade: true, balance: 8420, connectedAt: now },
            { id: "alpaca", mode: "api", canTrade: true, balance: 5150, connectedAt: now },
          ],
          following: [
            { traderId: "t1", autopilot: true, allocation: 1500 },
            { traderId: "t2", autopilot: true, allocation: 1000 },
            { traderId: "t5", autopilot: false, allocation: 800 },
          ],
          alerts: { telegram: true, email: true, telegramHandle: "@sam_trades" },
          positions: [
            { id: uid(), traderId: "t1", symbol: "BTC", side: "long", entry: ref.BTC * 0.986, size: 600, auto: true, openedAt: now - 3600e3 * 5, status: "open", tp: ref.BTC * 1.012, sl: ref.BTC * 0.965, platform: "binance" },
            { id: uid(), traderId: "t2", symbol: "NVDA", side: "long", entry: ref.NVDA * 0.978, size: 400, auto: true, openedAt: now - 3600e3 * 26, status: "open", tp: ref.NVDA * 1.015, sl: ref.NVDA * 0.96, platform: "alpaca" },
            { id: uid(), traderId: "t1", symbol: "ETH", side: "long", entry: 3310, size: 500, auto: true, openedAt: now - 86400e3 * 6, status: "closed", exit: 3455, pnl: 21.9, closedAt: now - 86400e3 * 3 },
            { id: uid(), traderId: "t5", symbol: "SOL", side: "long", entry: 178, size: 300, auto: false, openedAt: now - 86400e3 * 9, status: "closed", exit: 189.5, pnl: 19.38, closedAt: now - 86400e3 * 7 },
            { id: uid(), traderId: "t2", symbol: "TSLA", side: "short", entry: 351, size: 350, auto: true, openedAt: now - 86400e3 * 12, status: "closed", exit: 356.2, pnl: -5.18, closedAt: now - 86400e3 * 11 },
          ],
          autoLog: [
            { id: uid(), at: now - 3600e3 * 5 + 2000, level: "success", text: "Filled LONG BTC on Binance in 131ms. Stop and target attached.", traderId: "t1", symbol: "BTC" },
            { id: uid(), at: now - 3600e3 * 5 + 1300, level: "info", text: "Market order sent to Binance: LONG $600 of BTC", traderId: "t1", symbol: "BTC" },
            { id: uid(), at: now - 3600e3 * 5 + 700, level: "info", text: "Risk check passed: $600 within your daily cap", traderId: "t1", symbol: "BTC" },
            { id: uid(), at: now - 3600e3 * 5, level: "info", text: "Signal received from Alex Trades: LONG BTC", traderId: "t1", symbol: "BTC" },
          ],
          xp: 650,
          courseProgress: { "market-basics": [0, 1, 2, 3, 4, 5] },
          txns: [
            { id: uid(), type: "deposit", amount: 2500, method: "Visa •• 4242", at: now - 86400e3 * 14 },
            { id: uid(), type: "subscription", amount: -49, method: "Autopilot plan", at: now - 86400e3 * 14 },
          ],
        })
      },
      logout: () => set({ ...initial }),
      setRole: (role) => {
        const u = get().user
        if (u) set({ user: { ...u, role }, creatorPlan: role === "trader" ? true : get().creatorPlan, traderVerified: role === "trader" ? true : get().traderVerified })
      },
      verifyKyc: () => set((s) => ({ kyc: "verified", xp: s.xp + 50 })),
      connect: (c) =>
        set((s) => ({
          connections: [...s.connections.filter((x) => x.id !== c.id), { ...c, connectedAt: Date.now() }],
        })),
      disconnect: (id) => set((s) => ({ connections: s.connections.filter((c) => c.id !== id) })),
      deposit: (amount, method) =>
        set((s) => ({
          balance: s.balance + amount,
          txns: [{ id: uid(), type: "deposit", amount, method, at: Date.now() }, ...s.txns],
        })),
      setPlan: (plan, billing) =>
        set((s) => ({ plan, billing: billing ?? s.billing })),
      setCreatorPlan: (on) => set({ creatorPlan: on }),
      finishOnboarding: () => set((s) => ({ onboarded: true, xp: s.xp + 50 })),
      follow: (traderId) =>
        set((s) =>
          s.following.some((f) => f.traderId === traderId)
            ? s
            : { following: [...s.following, { traderId, autopilot: s.plan === "auto" || s.plan === "pro", allocation: 1000 }] },
        ),
      unfollow: (traderId) => set((s) => ({ following: s.following.filter((f) => f.traderId !== traderId) })),
      setAutopilot: (traderId, on) =>
        set((s) => ({ following: s.following.map((f) => (f.traderId === traderId ? { ...f, autopilot: on } : f)) })),
      setAllocation: (traderId, amount) =>
        set((s) => ({ following: s.following.map((f) => (f.traderId === traderId ? { ...f, allocation: amount } : f)) })),
      setAlerts: (a) => set((s) => ({ alerts: { ...s.alerts, ...a } })),
      openPosition: (p, signalId) =>
        set((s) => ({
          positions: [{ ...p, id: uid(), openedAt: Date.now(), status: "open" }, ...s.positions],
          executed: signalId ? [...s.executed, signalId] : s.executed,
        })),
      log: (e) => set((s) => ({ autoLog: [{ ...e, id: uid(), at: Date.now() }, ...s.autoLog].slice(0, 60) })),
      closePosition: (id, exit, reason = "manual") =>
        set((s) => ({
          positions: s.positions.map((p) => {
            if (p.id !== id) return p
            const ret = p.side === "long" ? exit / p.entry - 1 : p.entry / exit - 1
            return { ...p, status: "closed", exit, exitReason: reason, pnl: Math.round(p.size * ret * 100) / 100, closedAt: Date.now() }
          }),
        })),
      receiveSignal: (sig) => set((s) => ({ liveSignals: [sig, ...s.liveSignals].slice(0, 30) })),
      publishSignal: (sig) => set((s) => ({ publishedSignals: [sig, ...s.publishedSignals], xp: s.xp + 25 })),
      addPost: (p) => set((s) => ({ posts: [p, ...s.posts] })),
      toggleLike: (id) => set((s) => ({ likes: { ...s.likes, [id]: !s.likes[id] } })),
      toggleSave: (id) => set((s) => ({ saves: { ...s.saves, [id]: !s.saves[id] } })),
      vote: (postId, option) => set((s) => ({ votes: { ...s.votes, [postId]: option } })),
      completeLesson: (course, lesson, xp) =>
        set((s) => {
          const done = s.courseProgress[course] ?? []
          if (done.includes(lesson)) return s
          return { courseProgress: { ...s.courseProgress, [course]: [...done, lesson] }, xp: s.xp + xp }
        }),
      buyCourse: (slug) => set((s) => ({ ownedCourses: [...s.ownedCourses, slug] })),
      addXp: (n) => set((s) => ({ xp: s.xp + n })),
      setRiskGuard: (r) => set((s) => ({ riskGuard: { ...s.riskGuard, ...r } })),
      setTraderVerified: () => set({ traderVerified: true }),
      reset: () => set({ ...initial }),
    }),
    {
      name: "copyra-demo-v1",
      skipHydration: true,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      partialize: ({ hydrated, ...rest }) => rest,
    },
  ),
)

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
