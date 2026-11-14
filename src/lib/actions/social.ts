"use server"

import { requireUser, run } from "@/lib/supabase/server"

export async function saveFollow(traderId: string, autopilot: boolean, allocation: number) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { error } = await sb
      .from("follows")
      .upsert({ user_id: uid, trader_id: traderId, autopilot, allocation: Math.max(50, Math.min(100000, Math.round(allocation))) })
    if (error) throw error
    return true
  })
}

export async function removeFollow(traderId: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { error } = await sb.from("follows").delete().eq("user_id", uid).eq("trader_id", traderId)
    if (error) throw error
    return true
  })
}

/** Simulated exchange/broker connection (not available in the demo version). */
export async function saveConnection(c: { id: string; mode: string; canTrade: boolean; balance: number }) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { error } = await sb.from("connections").upsert(
      { user_id: uid, platform: c.id, mode: c.mode, can_trade: c.canTrade, simulated: true, balance: Math.round(c.balance) },
      { onConflict: "user_id,platform" },
    )
    if (error) throw error
    return true
  })
}

export async function removeConnection(platform: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { error } = await sb.from("connections").delete().eq("user_id", uid).eq("platform", platform)
    if (error) throw error
    return true
  })
}

export async function addTxn(type: "deposit" | "withdrawal" | "subscription" | "payout", amount: number, method: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { data, error } = await sb.from("transactions").insert({ user_id: uid, type, amount, method: method.slice(0, 80) }).select("id").single()
    if (error) throw error
    return data.id as string
  })
}

export async function createPost(p: { kind: string; body: string; traderId?: string | null; signalId?: string | null; tags?: string[] }) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const body = p.body.trim().slice(0, 1000)
    if (!body) throw new Error("Write something first")
    const { data: prof } = await sb.from("profiles").select("name").eq("id", uid).single()
    const { data, error } = await sb
      .from("posts")
      .insert({
        user_id: uid,
        author_name: prof?.name ?? "Copyra member",
        trader_id: p.traderId ?? null,
        kind: p.kind === "signal" ? "signal" : "text",
        body,
        signal_id: p.signalId ?? null,
        tags: (p.tags ?? []).slice(0, 5),
      })
      .select("id, created_at")
      .single()
    if (error) throw error
    return data
  })
}

export async function react(postId: string, kind: "like" | "save" | "vote", value: number | null) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    if (value === null) {
      const { error } = await sb.from("reactions").delete().eq("user_id", uid).eq("post_id", postId).eq("kind", kind)
      if (error) throw error
    } else {
      const { error } = await sb.from("reactions").upsert({ user_id: uid, post_id: postId, kind, value })
      if (error) throw error
    }
    return true
  })
}

export async function saveCourse(course: string, lessons: number[], owned: boolean) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { error } = await sb.from("course_progress").upsert({ user_id: uid, course, lessons, owned })
    if (error) throw error
    return true
  })
}
