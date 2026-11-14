// Solana helpers: base58, ed25519 signature check, read-only mainnet RPC. No next/* imports.
import { createPublicKey, verify } from "node:crypto"

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"

export function base58Decode(s: string): Uint8Array {
  const bytes: number[] = [0]
  for (const ch of s) {
    const v = ALPHABET.indexOf(ch)
    if (v < 0) throw new Error("Invalid wallet address")
    let carry = v
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58
      bytes[i] = carry & 0xff
      carry >>= 8
    }
    while (carry) {
      bytes.push(carry & 0xff)
      carry >>= 8
    }
  }
  for (const ch of s) {
    if (ch !== "1") break
    bytes.push(0)
  }
  return Uint8Array.from(bytes.reverse())
}

export function isAddress(s: string) {
  try {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s) && base58Decode(s).length === 32
  } catch {
    return false
  }
}

/** Ed25519 check that `address` signed `message`. */
export function verifySignature(address: string, message: string, signatureB64: string) {
  const pub = Buffer.from(base58Decode(address))
  if (pub.length !== 32) return false
  const key = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), pub]), format: "der", type: "spki" })
  const sig = Buffer.from(signatureB64, "base64")
  if (sig.length !== 64) return false
  return verify(null, Buffer.from(message, "utf8"), key, sig)
}

const RPCS = [process.env.SOLANA_RPC_URL, "https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"].filter(Boolean) as string[]
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  let last: unknown = new Error("Solana RPC unreachable")
  for (const url of RPCS) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      })
      const j = (await r.json()) as { result?: T; error?: { message: string } }
      if (j.error) throw new Error(j.error.message)
      if (r.ok) return j.result as T
    } catch (e) {
      last = e
    }
  }
  throw last
}

export async function walletSnapshot(address: string) {
  const [bal, tokens, sigs] = await Promise.all([
    rpc<{ value: number }>("getBalance", [address, { commitment: "confirmed" }]),
    rpc<{ value: { account: { data: { parsed: { info: { tokenAmount: { uiAmount: number | null } } } } } }[] }>("getTokenAccountsByOwner", [
      address,
      { mint: USDC },
      { encoding: "jsonParsed", commitment: "confirmed" },
    ]).catch(() => ({ value: [] })),
    rpc<{ blockTime: number | null }[]>("getSignaturesForAddress", [address, { limit: 1000 }]).catch(() => []),
  ])
  const sol = bal.value / 1e9
  const usdc = tokens.value.reduce((s, a) => s + (a.account.data.parsed.info.tokenAmount.uiAmount ?? 0), 0)
  const times = sigs.map((s) => s.blockTime).filter((t): t is number => !!t)
  return { sol, usdc, txCount: sigs.length, firstTx: times.length ? Math.min(...times) * 1000 : null }
}
