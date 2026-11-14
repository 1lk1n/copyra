import { generateKeyPairSync, sign } from "node:crypto"
import { describe, expect, it } from "vitest"
import { base58Decode, isAddress, verifySignature } from "@/lib/server/solana"

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
function base58Encode(bytes: Uint8Array) {
  let x = BigInt("0x" + (Buffer.from(bytes).toString("hex") || "0"))
  let out = ""
  while (x > BigInt(0)) {
    out = ALPHABET[Number(x % BigInt(58))] + out
    x /= BigInt(58)
  }
  for (const b of bytes) {
    if (b) break
    out = "1" + out
  }
  return out
}

function wallet() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519")
  const raw = publicKey.export({ format: "der", type: "spki" }).subarray(12)
  return { address: base58Encode(raw), raw, sign: (msg: string) => sign(null, Buffer.from(msg, "utf8"), privateKey).toString("base64") }
}

describe("base58", () => {
  it("round-trips a public key", () => {
    const w = wallet()
    expect(Buffer.from(base58Decode(w.address)).equals(Buffer.from(w.raw))).toBe(true)
  })
  it("decodes a known address to 32 bytes", () => {
    expect(base58Decode("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")).toHaveLength(32)
    expect(base58Decode("11111111111111111111111111111111")).toHaveLength(32)
  })
  it("handles keys that start with zero bytes (addresses starting with 1)", () => {
    const raw = new Uint8Array(32)
    raw[2] = 7
    raw[31] = 255
    const addr = base58Encode(raw)
    expect(addr.startsWith("11")).toBe(true)
    expect(Buffer.from(base58Decode(addr)).equals(Buffer.from(raw))).toBe(true)
    expect(isAddress(addr)).toBe(true)
  })
  it("rejects characters outside the alphabet", () => {
    expect(() => base58Decode("0OIl")).toThrow()
  })
})

describe("isAddress", () => {
  it("accepts real Solana addresses", () => {
    expect(isAddress("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")).toBe(true)
    expect(isAddress(wallet().address)).toBe(true)
  })
  it("rejects garbage and Ethereum addresses", () => {
    expect(isAddress("hello")).toBe(false)
    expect(isAddress("0x52908400098527886E0F7030069857D2E4169EE7")).toBe(false)
    expect(isAddress("")).toBe(false)
  })
})

describe("verifySignature", () => {
  const msg = "Copyra wants you to prove you own this Solana wallet.\nNonce: abc123"
  it("accepts a signature from the wallet's own key", () => {
    const w = wallet()
    expect(verifySignature(w.address, msg, w.sign(msg))).toBe(true)
  })
  it("rejects a tampered message", () => {
    const w = wallet()
    expect(verifySignature(w.address, msg + " ", w.sign(msg))).toBe(false)
  })
  it("rejects a signature from a different wallet", () => {
    const a = wallet()
    const b = wallet()
    expect(verifySignature(a.address, msg, b.sign(msg))).toBe(false)
  })
  it("rejects a malformed signature", () => {
    const w = wallet()
    expect(verifySignature(w.address, msg, "bm90IGEgc2lnbmF0dXJl")).toBe(false)
  })
})
