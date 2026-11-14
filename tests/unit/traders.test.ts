import { describe, expect, it } from "vitest"
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo-accounts"
import { extraTraders, registerTraders, traderById, traderBySlug, TRADERS } from "@/lib/mock/traders"

describe("trader registry", () => {
  it("keeps the seeded ids that the database uses", () => {
    expect(TRADERS).toHaveLength(24)
    expect(traderById("t1").slug).toBe("alex-trades")
    expect(traderById("t3").name).toBe("QuantFox")
  })
  it("never returns undefined for an unknown id", () => {
    const t = traderById("does-not-exist")
    expect(t.name).toBeTruthy()
    expect(t.equity).toHaveLength(365)
  })
  it("registers sellers who signed up on the live site with empty stats", () => {
    registerTraders([{ id: "u0123456789", slug: "new-seller-abcd", name: "New Seller" }])
    const t = traderById("u0123456789")
    expect(t.name).toBe("New Seller")
    expect(t.followers).toBe(0)
    expect(t.roi.y1).toBe(0)
    expect(traderBySlug("new-seller-abcd")?.id).toBe("u0123456789")
    registerTraders([{ id: "u0123456789", slug: "x", name: "Duplicate" }])
    expect(traderById("u0123456789").name).toBe("New Seller")
    expect(extraTraders().filter((x) => x.id === "u0123456789")).toHaveLength(1)
  })
  it("does not shadow seeded traders", () => {
    registerTraders([{ id: "t1", slug: "fake", name: "Impostor" }])
    expect(traderById("t1").name).toBe("Alex Trades")
  })
})

describe("demo accounts", () => {
  it("point at the seeded follower and seller", () => {
    expect(DEMO_ACCOUNTS.follower.email).toBe("sam@copyra.demo")
    expect(DEMO_ACCOUNTS.trader.email).toBe("alex@copyra.demo")
    expect(DEMO_PASSWORD).toBe("copyra-demo-2026")
  })
})
