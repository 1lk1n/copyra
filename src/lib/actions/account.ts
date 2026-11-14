"use server"

import { toConnection, toLog, toPosition, toTxn } from "@/lib/db/map"
import { requireUser, run, serverClient } from "@/lib/supabase/server"

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

/** Everything the app needs for the signed-in user, in one round trip. null when signed out. */
export async function loadState() {
  return run(async () => {
    const sb = await serverClient()
    const { data: claims } = await sb.auth.getClaims()
    const uid = claims?.claims?.sub as string | undefined
    if (!uid) return null
    const email = (claims?.claims?.email as string | undefined) ?? ""
    const [profile, trader, conns, follows, positions, activity, txns, reactions, courses] = await Promise.all([
      sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      sb.from("traders").select("id, slug, name, bio, style, markets").eq("user_id", uid).maybeSingle(),
      sb.from("connections").select("*").order("created_at"),
      sb.from("follows").select("trader_id, autopilot, allocation").order("created_at"),
      sb.from("positions").select("*").order("opened_at", { ascending: false }).limit(200),
      sb.from("activity").select("*").order("id", { ascending: false }).limit(60),
      sb.from("transactions").select("*").order("created_at", { ascending: false }).limit(50),
      sb.from("reactions").select("post_id, kind, value"),
      sb.from("course_progress").select("course, lessons, owned"),
    ])
    let p = profile.data
    if (!p) {
      const ins = await sb.from("profiles").insert({ id: uid, email, name: email.split("@")[0] || "New user" }).select("*").single()
      if (ins.error) throw ins.error
      p = ins.data
    }
    const likes: Record<string, boolean> = {}
    const saves: Record<string, boolean> = {}
    const votes: Record<string, number> = {}
    for (const r of reactions.data ?? []) {
      if (r.kind === "like") likes[r.post_id] = true
      else if (r.kind === "save") saves[r.post_id] = true
      else votes[r.post_id] = r.value
    }
    const courseProgress: Record<string, number[]> = {}
    const ownedCourses: string[] = []
    for (const c of courses.data ?? []) {
      courseProgress[c.course] = c.lessons ?? []
      if (c.owned) ownedCourses.push(c.course)
    }
    return {
      uid,
      isDemo: !!p.is_demo,
      user: { name: p.name as string, email: (p.email as string) ?? email, role: p.role as "follower" | "trader" },
      kyc: p.kyc as "none" | "verified",
      onboarded: !!p.onboarded,
      plan: (p.plan as "base" | "auto" | "pro" | null) ?? null,
      billing: p.billing as "monthly" | "yearly",
      creatorPlan: !!p.creator_plan,
      traderVerified: !!p.trader_verified,
      balance: Number(p.balance),
      alerts: p.alerts,
      riskGuard: p.risk_guard,
      xp: p.xp as number,
      trader: trader.data ?? null,
      connections: (conns.data ?? []).map(toConnection),
      following: (follows.data ?? []).map((f) => ({ traderId: f.trader_id as string, autopilot: !!f.autopilot, allocation: Number(f.allocation) })),
      positions: (positions.data ?? []).map(toPosition),
      autoLog: (activity.data ?? []).map(toLog),
      txns: (txns.data ?? []).map(toTxn),
      likes,
      saves,
      votes,
      courseProgress,
      ownedCourses,
    }
  })
}

export type LoadedState = NonNullable<Extract<Awaited<ReturnType<typeof loadState>>, { ok: true }>["data"]>

const PROFILE_FIELDS: Record<string, string> = {
  name: "name",
  role: "role",
  kyc: "kyc",
  onboarded: "onboarded",
  plan: "plan",
  billing: "billing",
  creatorPlan: "creator_plan",
  traderVerified: "trader_verified",
  balance: "balance",
  alerts: "alerts",
  riskGuard: "risk_guard",
  xp: "xp",
}

export async function saveProfile(patch: Record<string, unknown>) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const row: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(patch)) if (PROFILE_FIELDS[k] && v !== undefined) row[PROFILE_FIELDS[k]] = v
    if (typeof row.name === "string") row.name = row.name.slice(0, 60) || "New user"
    if (typeof row.balance === "number") row.balance = Math.max(0, Math.min(10_000_000, row.balance))
    if (!Object.keys(row).length) return true
    const { error } = await sb.from("profiles").update(row).eq("id", uid)
    if (error) throw error
    if (row.role === "trader") await ensureTraderRow(uid)
    return true
  })
}

async function ensureTraderRow(uid: string) {
  const sb = await serverClient()
  const existing = await sb.from("traders").select("id, slug, name, bio, style, markets").eq("user_id", uid).maybeSingle()
  if (existing.data) return existing.data
  const { data: p } = await sb.from("profiles").select("name").eq("id", uid).single()
  const name = (p?.name as string) || "New Trader"
  const row = {
    id: "u" + uid.replace(/-/g, "").slice(0, 10),
    user_id: uid,
    slug: `${slugify(name) || "trader"}-${uid.replace(/-/g, "").slice(-4)}`,
    name,
    bio: "",
    style: "Swing",
    markets: ["crypto"],
  }
  const ins = await sb.from("traders").insert(row).select("id, slug, name, bio, style, markets").single()
  if (ins.error) throw ins.error
  return ins.data
}

/** Seller profile for the signed-in user (created on first use). */
export async function ensureTrader() {
  return run(async () => {
    const { uid } = await requireUser()
    return ensureTraderRow(uid)
  })
}

export async function resetMyData() {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { data: p } = await sb.from("profiles").select("is_demo").eq("id", uid).single()
    const tables = ["positions", "activity", "transactions", "reactions", "course_progress", "posts"]
    if (!p?.is_demo) tables.push("follows", "connections")
    await Promise.all(tables.map((t) => sb.from(t).delete().eq("user_id", uid)))
    if (!p?.is_demo) {
      await sb
        .from("profiles")
        .update({ kyc: "none", onboarded: false, plan: null, creator_plan: false, trader_verified: false, balance: 10000, xp: 0 })
        .eq("id", uid)
      await sb.from("transactions").insert({ user_id: uid, type: "deposit", amount: 10000, method: "Demo funds (paper trading)" })
    }
    return true
  })
}
