"use server"

import { randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { toConnection } from "@/lib/db/map"
import { getPrices } from "@/lib/server/market"
import { isAddress, verifySignature, walletSnapshot } from "@/lib/server/solana"
import { requireUser, run } from "@/lib/supabase/server"

const COOKIE = "copyra-wallet-nonce"
const WALLETS = ["phantom", "solflare"]

const message = (address: string, nonce: string, issued: string) =>
  `Copyra wants you to prove you own this Solana wallet.\n\nWallet: ${address}\nNonce: ${nonce}\nIssued: ${issued}\n\nSigning only proves ownership. It cannot move funds or approve any transaction.`

/** Step 1: a one-time message for the wallet to sign. */
export async function walletChallenge(address: string) {
  return run(async () => {
    await requireUser()
    if (!isAddress(address)) throw new Error("That does not look like a Solana address.")
    const nonce = randomBytes(12).toString("hex")
    const issued = new Date().toISOString()
    ;(await cookies()).set(COOKIE, JSON.stringify({ address, nonce, issued }), { httpOnly: true, sameSite: "lax", secure: true, maxAge: 600, path: "/" })
    return message(address, nonce, issued)
  })
}

async function snapshotToRow(address: string) {
  const [snap, prices] = await Promise.all([walletSnapshot(address), getPrices().catch(() => ({}) as Record<string, { price: number }>)])
  const sp = prices.SOL?.price ?? 0
  return { balance: Math.round((snap.sol * sp + snap.usdc) * 100) / 100, meta: { ...snap, solPrice: sp } }
}

/** Step 2: check the signature, read real balances, store the connection. */
export async function verifyWallet(platform: string, address: string, signatureB64: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    if (!WALLETS.includes(platform)) throw new Error("Unsupported wallet")
    const jar = await cookies()
    const raw = jar.get(COOKIE)?.value
    jar.delete(COOKIE)
    if (!raw) throw new Error("The request expired. Try connecting again.")
    const c = JSON.parse(raw) as { address: string; nonce: string; issued: string }
    if (c.address !== address) throw new Error("Wallet changed during sign-in. Try again.")
    if (!verifySignature(address, message(address, c.nonce, c.issued), signatureB64)) throw new Error("Signature check failed.")
    const { balance, meta } = await snapshotToRow(address)
    const { data, error } = await sb
      .from("connections")
      .upsert(
        { user_id: uid, platform, mode: "wallet", address, can_trade: true, simulated: false, balance, meta, verified_at: new Date().toISOString() },
        { onConflict: "user_id,platform" },
      )
      .select("*")
      .single()
    if (error) throw error
    return toConnection(data)
  })
}

/** Re-read balances of a connected wallet. */
export async function refreshWallet(platform: string) {
  return run(async () => {
    const { sb, uid } = await requireUser()
    const { data: c } = await sb.from("connections").select("address").eq("user_id", uid).eq("platform", platform).single()
    if (!c?.address) throw new Error("No wallet connected")
    const { balance, meta } = await snapshotToRow(c.address)
    const { data, error } = await sb.from("connections").update({ balance, meta }).eq("user_id", uid).eq("platform", platform).select("*").single()
    if (error) throw error
    return toConnection(data)
  })
}
