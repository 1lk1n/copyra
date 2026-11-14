// Runs against the real Supabase project with throwaway accounts that delete themselves afterwards.
// It never touches the shared demo accounts or the demo sellers' signals.
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { copySize, pnlOf } from "@/lib/trading-rules"
import { account, cleanup, client, ok, type TestAccount } from "./helpers"

let seller: TestAccount
let copier: TestAccount // Autopilot plan, trading connection: gets copies
let noAccount: TestAccount // Autopilot plan, no trading connection: gets a warning
let basePlan: TestAccount // Signals plan: alert only
let traderId: string
const anon = client()

const ENTRY = 65000
const TP = 66000
const SL = 63000

async function publish(extra: Record<string, unknown> = {}) {
  return ok(
    await seller.sb
      .from("signals")
      .insert({ trader_id: traderId, symbol: "BTC", side: "long", entry: ENTRY, tp1: TP, tp2: 67000, sl: SL, timeframe: "1H", note: "test", ...extra })
      .select("*")
      .single(),
  ) as { id: string }
}

const activityFor = async (a: TestAccount, signalId: string) =>
  ok(await a.sb.from("activity").select("level, text").eq("signal_id", signalId).order("id")) as { level: string; text: string }[]

beforeAll(async () => {
  seller = await account("seller", "trader")
  copier = await account("copier")
  noAccount = await account("noaccount")
  basePlan = await account("base")
  traderId = "u" + seller.uid.replace(/-/g, "").slice(0, 10)
  ok(await seller.sb.from("traders").insert({ id: traderId, user_id: seller.uid, slug: `test-seller-${traderId}`, name: seller.name }))

  ok(await copier.sb.from("profiles").update({ plan: "auto", risk_guard: { dailyCap: 500, volSizing: true } }).eq("id", copier.uid))
  ok(await copier.sb.from("follows").insert({ user_id: copier.uid, trader_id: traderId, autopilot: true, allocation: 1500 }))
  ok(await copier.sb.from("connections").insert({ user_id: copier.uid, platform: "binance", mode: "api", can_trade: true, balance: 1000 }))

  ok(await noAccount.sb.from("profiles").update({ plan: "auto" }).eq("id", noAccount.uid))
  ok(await noAccount.sb.from("follows").insert({ user_id: noAccount.uid, trader_id: traderId, autopilot: true, allocation: 1000 }))

  ok(await basePlan.sb.from("profiles").update({ plan: "base" }).eq("id", basePlan.uid))
  ok(await basePlan.sb.from("follows").insert({ user_id: basePlan.uid, trader_id: traderId, autopilot: true, allocation: 1000 }))
  ok(await basePlan.sb.from("connections").insert({ user_id: basePlan.uid, platform: "binance", mode: "api", can_trade: true, balance: 1000 }))
})

afterAll(cleanup)

describe("sign-up", () => {
  it("creates a profile with the chosen role and $10,000 in demo funds", async () => {
    const p = ok(await seller.sb.from("profiles").select("role, balance, name, email").eq("id", seller.uid).single())
    expect(p).toMatchObject({ role: "trader", name: seller.name, email: seller.email })
    expect(Number(p.balance)).toBe(10000)
    const tx = ok(await copier.sb.from("transactions").select("type, amount").eq("user_id", copier.uid))
    expect(tx).toEqual([{ type: "deposit", amount: 10000 }])
  })
  it("rejects bad emails, short passwords and duplicates", async () => {
    const bad = await anon.rpc("register_account", { p_email: "not-an-email", p_password: "secret123", p_name: "x", p_role: "follower" })
    expect(bad.error?.message).toMatch(/valid email/)
    const short = await anon.rpc("register_account", { p_email: "short@example.com", p_password: "123", p_name: "x", p_role: "follower" })
    expect(short.error?.message).toMatch(/at least 6/)
    const dup = await anon.rpc("register_account", { p_email: copier.email, p_password: "secret123", p_name: "x", p_role: "follower" })
    expect(dup.error?.message).toMatch(/already exists/)
  })
  it("signs in with the right password only", async () => {
    const wrong = await client().auth.signInWithPassword({ email: copier.email, password: "wrong-password" })
    expect(wrong.error).toBeTruthy()
  })
})

describe("row-level security", () => {
  it("hides other users' profiles, positions and activity", async () => {
    expect(ok(await copier.sb.from("profiles").select("id").eq("id", seller.uid))).toHaveLength(0)
    expect(ok(await anon.from("profiles").select("id"))).toHaveLength(0)
    expect(ok(await noAccount.sb.from("positions").select("id").eq("user_id", copier.uid))).toHaveLength(0)
    expect(ok(await noAccount.sb.from("activity").select("id").eq("user_id", copier.uid))).toHaveLength(0)
  })
  it("lets anyone read sellers, signals and the anonymised tape", async () => {
    expect(ok(await anon.from("traders").select("id").eq("id", "t1"))).toHaveLength(1)
    expect(ok(await anon.from("signals").select("id").limit(1)).length).toBeGreaterThanOrEqual(0)
    expect((await anon.from("trade_events").select("id").limit(1)).error).toBeNull()
  })
  it("stops users from editing other users' data", async () => {
    await copier.sb.from("profiles").update({ balance: 1 }).eq("id", seller.uid)
    const p = ok(await seller.sb.from("profiles").select("balance").eq("id", seller.uid).single())
    expect(Number(p.balance)).toBe(10000)
    const fake = await copier.sb.from("follows").insert({ user_id: seller.uid, trader_id: "t1" })
    expect(fake.error).toBeTruthy()
  })
  it("only lets a seller profile be created for yourself, never as a demo seller", async () => {
    const forOther = await copier.sb.from("traders").insert({ id: "uxtest-other", user_id: seller.uid, slug: "x-other", name: "x" })
    expect(forOther.error).toBeTruthy()
    const demo = await copier.sb.from("traders").insert({ id: "uxtest-demo", user_id: copier.uid, slug: "x-demo", name: "x", is_demo: true })
    expect(demo.error).toBeTruthy()
  })
  it("only lets a seller publish under their own name", async () => {
    const r = await copier.sb.from("signals").insert({ trader_id: traderId, symbol: "BTC", side: "long", entry: ENTRY, tp1: TP, tp2: 67000, sl: SL })
    expect(r.error).toBeTruthy()
    const asDemo = await copier.sb.from("signals").insert({ trader_id: "t1", symbol: "BTC", side: "long", entry: ENTRY, tp1: TP, tp2: 67000, sl: SL })
    expect(asDemo.error).toBeTruthy()
  })
  it("rejects seed-style signals from regular sellers and the demo trigger for non-demo sellers", async () => {
    const seedLike = await seller.sb.from("signals").insert({ trader_id: traderId, symbol: "BTC", side: "long", entry: ENTRY, tp1: TP, tp2: 67000, sl: SL, source: "market-seed" })
    expect(seedLike.error).toBeTruthy()
    const rpc = await copier.sb.rpc("demo_publish_signal", {
      p_trader: traderId, p_symbol: "BTC", p_side: "long", p_entry: ENTRY, p_tp1: TP, p_tp2: 67000, p_sl: SL, p_timeframe: "1H", p_note: "", p_copilot: "",
    })
    expect(rpc.error?.message).toMatch(/not a demo seller/)
    const anonRpc = await anon.rpc("demo_publish_signal", {
      p_trader: "t1", p_symbol: "BTC", p_side: "long", p_entry: ENTRY, p_tp1: TP, p_tp2: 67000, p_sl: SL, p_timeframe: "1H", p_note: "", p_copilot: "",
    })
    expect(anonRpc.error).toBeTruthy()
  })
  it("rejects signals whose target and stop are on the wrong side", async () => {
    const r = await seller.sb.from("signals").insert({ trader_id: traderId, symbol: "BTC", side: "long", entry: ENTRY, tp1: 64000, tp2: 63000, sl: 66000 })
    expect(r.error).toBeTruthy()
  })
  it("never lets users write to the public tape or open an already-closed position", async () => {
    const tape = await copier.sb.from("trade_events").insert({ kind: "profit", masked_user: "User ••••0000", trader_id: traderId, symbol: "BTC", side: "long", amount: 1_000_000 })
    expect(tape.error).toBeTruthy()
    const closed = await copier.sb
      .from("positions")
      .insert({ user_id: copier.uid, trader_id: traderId, symbol: "BTC", side: "long", entry: 100, size: 100, status: "closed", exit: 1000 })
    expect(closed.error).toBeTruthy()
  })
})

describe("copy engine", () => {
  let signalId: string

  beforeAll(async () => {
    signalId = (await publish()).id
  })

  it("copies the signal for an Autopilot follower with a trading account, sized like the app", async () => {
    const pos = ok(await copier.sb.from("positions").select("*").eq("signal_id", signalId))
    expect(pos).toHaveLength(1)
    expect(pos[0]).toMatchObject({ auto: true, status: "open", symbol: "BTC", side: "long", platform: "binance" })
    expect(Number(pos[0].size)).toBe(copySize(1500, "auto", { dailyCap: 500, volSizing: true }))
    expect(Number(pos[0].entry)).toBe(ENTRY)
    expect(Number(pos[0].tp)).toBe(TP)
    expect(Number(pos[0].sl)).toBe(SL)
  })

  it("logs every step of the copy in order", async () => {
    const log = await activityFor(copier, signalId)
    expect(log.map((l) => l.text)).toEqual([
      `Signal received from ${seller.name}: LONG BTC at $65,000.00`,
      "Risk check passed: $375 within your $500 daily cap",
      "Paper order sent to Binance: LONG $375 of BTC",
      "Filled LONG BTC at $65,000.00. Stop and target attached.",
    ])
    expect(log.at(-1)?.level).toBe("success")
  })

  it("only alerts followers without a trading account, with a warning", async () => {
    expect(ok(await noAccount.sb.from("positions").select("id").eq("signal_id", signalId))).toHaveLength(0)
    const log = await activityFor(noAccount, signalId)
    expect(log).toHaveLength(2)
    expect(log[1]).toMatchObject({ level: "warn" })
    expect(log[1].text).toMatch(/No connected account with trading enabled for BTC/)
  })

  it("only alerts followers on the Signals plan", async () => {
    expect(ok(await basePlan.sb.from("positions").select("id").eq("signal_id", signalId))).toHaveLength(0)
    const log = await activityFor(basePlan, signalId)
    expect(log).toHaveLength(1)
    expect(log[0].text).toMatch(/^Signal received from/)
  })

  it("reports real delivery numbers to the seller", async () => {
    const d = ok(await seller.sb.rpc("signal_delivery", { p_signal: signalId })) as { delivered: number; copied: number }[]
    expect(d[0]).toMatchObject({ delivered: 3, copied: 1 })
  })

  it("adds an anonymised row to the public tape", async () => {
    const tape = ok(await anon.from("trade_events").select("*").eq("trader_id", traderId).eq("kind", "copy"))
    expect(tape).toHaveLength(1)
    expect(tape[0]).toMatchObject({ symbol: "BTC", side: "long", auto: true })
    expect(Number(tape[0].amount)).toBe(375)
    expect(tape[0].masked_user).toMatch(/^User ••••\d{0,4}$/)
    expect(JSON.stringify(tape[0])).not.toContain(copier.uid)
  })

  it("refuses a second copy of the same signal", async () => {
    const dup = await copier.sb
      .from("positions")
      .insert({ user_id: copier.uid, signal_id: signalId, trader_id: traderId, symbol: "BTC", side: "long", entry: ENTRY, size: 100 })
    expect(dup.error?.code).toBe("23505")
  })

  it("sizes Pro copies with volatility sizing and respects the daily cap", async () => {
    ok(await copier.sb.from("profiles").update({ plan: "pro" }).eq("id", copier.uid))
    const pro = await publish()
    const p1 = ok(await copier.sb.from("positions").select("size").eq("signal_id", pro.id).single())
    expect(Number(p1.size)).toBe(copySize(1500, "pro", { dailyCap: 500, volSizing: true }))
    expect((await activityFor(copier, pro.id))[1].text).toMatch(/^Risk Guard: volatility normal, size set to \$319/)

    ok(await copier.sb.from("follows").update({ allocation: 10000 }).eq("user_id", copier.uid).eq("trader_id", traderId))
    const big = await publish()
    const p2 = ok(await copier.sb.from("positions").select("size").eq("signal_id", big.id).single())
    expect(Number(p2.size)).toBe(500)
  })

  it("stops copying when the follower turns Autopilot off", async () => {
    ok(await copier.sb.from("follows").update({ autopilot: false }).eq("user_id", copier.uid).eq("trader_id", traderId))
    const s = await publish()
    expect(ok(await copier.sb.from("positions").select("id").eq("signal_id", s.id))).toHaveLength(0)
    expect(await activityFor(copier, s.id)).toHaveLength(1)
  })
})

describe("closing positions", () => {
  let posId: string
  let signalId: string

  beforeAll(async () => {
    ok(await copier.sb.from("profiles").update({ plan: "auto" }).eq("id", copier.uid))
    ok(await copier.sb.from("follows").update({ autopilot: true, allocation: 1500 }).eq("user_id", copier.uid).eq("trader_id", traderId))
    signalId = (await publish()).id
    posId = (ok(await copier.sb.from("positions").select("id").eq("signal_id", signalId).single()) as { id: string }).id
  })

  it("does not let users change the entry or size of an open position", async () => {
    await copier.sb.from("positions").update({ entry: 1, size: 99999 }).eq("id", posId)
    const p = ok(await copier.sb.from("positions").select("entry, size").eq("id", posId).single())
    expect(Number(p.entry)).toBe(ENTRY)
    expect(Number(p.size)).toBe(375)
  })

  it("computes P&L in the database when a position closes", async () => {
    const closed = ok(await copier.sb.from("positions").update({ status: "closed", exit: TP, exit_reason: "target", pnl: 999999 }).eq("id", posId).select("*").single())
    expect(Number(closed.pnl)).toBe(pnlOf("long", ENTRY, TP, 375))
    expect(closed.closed_at).toBeTruthy()
  })

  it("writes the win to the tape and the activity log", async () => {
    const wins = ok(await anon.from("trade_events").select("amount").eq("trader_id", traderId).eq("kind", "profit"))
    expect(wins.map((w) => Number(w.amount))).toContain(pnlOf("long", ENTRY, TP, 375))
    const log = await activityFor(copier, signalId)
    expect(log.at(-1)?.text).toBe(`Target hit on BTC: closed +$${pnlOf("long", ENTRY, TP, 375).toFixed(2)}`)
  })

  it("freezes a closed position", async () => {
    await copier.sb.from("positions").update({ status: "open", exit: 1, pnl: 1000 }).eq("id", posId)
    const p = ok(await copier.sb.from("positions").select("status, pnl").eq("id", posId).single())
    expect(p.status).toBe("closed")
    expect(Number(p.pnl)).toBe(pnlOf("long", ENTRY, TP, 375))
  })

  it("records a stop-out as a loss", async () => {
    const s = await publish()
    const pos = ok(await copier.sb.from("positions").select("id").eq("signal_id", s.id).single()) as { id: string }
    const closed = ok(await copier.sb.from("positions").update({ status: "closed", exit: SL, exit_reason: "stop" }).eq("id", pos.id).select("pnl").single())
    expect(Number(closed.pnl)).toBe(pnlOf("long", ENTRY, SL, 375))
    expect(Number(closed.pnl)).toBeLessThan(0)
    const log = await activityFor(copier, s.id)
    expect(log.at(-1)).toMatchObject({ level: "loss" })
    expect(log.at(-1)?.text).toMatch(/^Stop hit on BTC: closed -\$\d+\.\d\d, loss capped as planned$/)
  })

  it("shows the seller real live stats", async () => {
    const stats = ok(await anon.rpc("trader_stats")) as { trader_id: string; followers: number; autopilot: number; copied: number; realized: number }[]
    const mine = stats.find((s) => s.trader_id === traderId)!
    expect(Number(mine.followers)).toBe(3)
    expect(Number(mine.copied)).toBeGreaterThanOrEqual(4)
    expect(Number(mine.realized)).toBeCloseTo(pnlOf("long", ENTRY, TP, 375) + pnlOf("long", ENTRY, SL, 375), 2)
  })
})

describe("account deletion", () => {
  it("removes a seller with their signals, copies and tape rows", async () => {
    const extra = await account("temp-seller", "trader")
    const id = "u" + extra.uid.replace(/-/g, "").slice(0, 10)
    ok(await extra.sb.from("traders").insert({ id, user_id: extra.uid, slug: `temp-${id}`, name: extra.name }))
    ok(await extra.sb.from("signals").insert({ trader_id: id, symbol: "ETH", side: "short", entry: 2000, tp1: 1950, tp2: 1900, sl: 2100 }))
    ok(await extra.sb.rpc("delete_own_account"))
    expect(ok(await anon.from("traders").select("id").eq("id", id))).toHaveLength(0)
    expect(ok(await anon.from("signals").select("id").eq("trader_id", id))).toHaveLength(0)
    const relogin = await client().auth.signInWithPassword({ email: extra.email, password: "test-password-1" })
    expect(relogin.error).toBeTruthy()
  })
})
