import { createServerClient } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!

/** Supabase client acting as the signed-in user (cookie session). One per request. */
export async function serverClient() {
  const store = await cookies()
  return createServerClient(URL, KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options)
        } catch {
          // called from a context that cannot write cookies; the browser client refreshes the session
        }
      },
    },
  })
}

/** Anonymous client for public reads in route handlers. */
export function publicClient() {
  return createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
}

export class AuthError extends Error {}

export async function requireUser() {
  const sb = await serverClient()
  const { data } = await sb.auth.getClaims()
  const uid = data?.claims?.sub
  if (!uid) throw new AuthError("Please log in again.")
  return { sb, uid: uid as string }
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

/** Wrap an action body so expected failures come back as { ok: false } instead of throwing. */
export async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "Something went wrong"
    return { ok: false, error: msg }
  }
}
