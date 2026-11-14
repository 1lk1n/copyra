"use client"

import { verifyWallet, walletChallenge } from "./actions/wallet"

interface SolanaProvider {
  isPhantom?: boolean
  isSolflare?: boolean
  publicKey?: { toString(): string } | null
  connect: () => Promise<{ publicKey: { toString(): string } } | void>
  signMessage: (msg: Uint8Array, display?: string) => Promise<{ signature: Uint8Array } | Uint8Array>
}

declare global {
  interface Window {
    phantom?: { solana?: SolanaProvider }
    solflare?: SolanaProvider
    solana?: SolanaProvider
  }
}

export function walletProvider(id: string): SolanaProvider | null {
  if (typeof window === "undefined") return null
  if (id === "phantom") return window.phantom?.solana ?? (window.solana?.isPhantom ? window.solana : null)
  if (id === "solflare") return window.solflare?.isSolflare ? window.solflare : null
  return null
}

export function installUrl(id: string) {
  return id === "solflare" ? "https://solflare.com/download" : "https://phantom.app/download"
}

/** Opens the current page inside Phantom's in-app browser (phones without the extension). */
export function phantomDeepLink() {
  const url = encodeURIComponent(window.location.href)
  const ref = encodeURIComponent(window.location.origin)
  return `https://phantom.app/ul/browse/${url}?ref=${ref}`
}

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))

/** Connect, sign a one-time ownership message, verify it on the server and store the wallet. */
export async function connectWallet(id: string, onStep?: (step: "approve" | "sign" | "verify") => void) {
  const provider = walletProvider(id)
  if (!provider) throw new Error("NO_WALLET")
  onStep?.("approve")
  const res = await provider.connect()
  const address = (res && "publicKey" in res ? res.publicKey : provider.publicKey)?.toString()
  if (!address) throw new Error("The wallet did not share an address.")
  const ch = await walletChallenge(address)
  if (!ch.ok) throw new Error(ch.error)
  onStep?.("sign")
  const signed = await provider.signMessage(new TextEncoder().encode(ch.data), "utf8")
  const sig = signed instanceof Uint8Array ? signed : signed.signature
  onStep?.("verify")
  const r = await verifyWallet(id, address, toB64(sig))
  if (!r.ok) throw new Error(r.error)
  return r.data
}
