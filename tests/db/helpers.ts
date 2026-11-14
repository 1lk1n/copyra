import { createClient, type SupabaseClient } from "@supabase/supabase-js"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if (!URL || !KEY) throw new Error("Database tests need NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (in .env.local)")

export const client = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })

export interface TestAccount {
  sb: SupabaseClient
  uid: string
  email: string
  name: string
}

const run = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const created: TestAccount[] = []

/** A throwaway account, created through the same sign-up function the app uses. */
export async function account(label: string, role: "follower" | "trader" = "follower"): Promise<TestAccount> {
  const sb = client()
  const email = `test-${label}-${run}@example.com`
  const name = `Test ${label} ${run}`
  const reg = await sb.rpc("register_account", { p_email: email, p_password: "test-password-1", p_name: name, p_role: role })
  if (reg.error) throw new Error(`register ${label}: ${reg.error.message}`)
  const { data, error } = await sb.auth.signInWithPassword({ email, password: "test-password-1" })
  if (error) throw new Error(`sign in ${label}: ${error.message}`)
  const acc = { sb, uid: data.user.id, email, name }
  created.push(acc)
  return acc
}

/** Delete every account this run created (followers first, then sellers), with their data. */
export async function cleanup() {
  const order = [...created].reverse()
  for (const a of order) {
    const { error } = await a.sb.rpc("delete_own_account")
    if (error) console.warn(`cleanup ${a.email}: ${error.message}`)
  }
  created.length = 0
}

/** Unwrap a Supabase result, failing the test with the database's message on error. */
export const ok = <R extends { data: unknown; error: unknown }>(r: R): NonNullable<R["data"]> => {
  if (r.error) throw new Error((r.error as { message?: string }).message ?? String(r.error))
  return r.data as NonNullable<R["data"]>
}
