// Full write flow with throwaway accounts that delete themselves afterwards. Opt-in: E2E_WRITE=1.
// Never uses the shared demo accounts, so it does not change what the demo shows.
import { generateKeyPairSync, sign } from "node:crypto"
import { expect, test, type BrowserContext, type Page } from "@playwright/test"
import { account, cleanup, client, ok, type TestAccount } from "../db/helpers"

test.skip(!process.env.E2E_WRITE, "writes to the database: run with E2E_WRITE=1 (npm run test:e2e:full)")

let seller: TestAccount
let follower: TestAccount

async function login(page: Page, a: TestAccount) {
  await page.goto("/login")
  await page.locator("input[type=email]").fill(a.email)
  await page.locator("input[type=password]").fill("test-password-1")
  await page.getByRole("button", { name: /^Log in/ }).click()
  await page.waitForURL((u) => !u.pathname.startsWith("/login"))
}

/** A stand-in for the Phantom extension that signs with a real ed25519 key. */
async function fakePhantom(context: BrowserContext) {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519")
  const raw = publicKey.export({ format: "der", type: "spki" }).subarray(12)
  const A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
  let x = BigInt("0x" + Buffer.from(raw).toString("hex"))
  let address = ""
  while (x > BigInt(0)) {
    address = A[Number(x % BigInt(58))] + address
    x /= BigInt(58)
  }
  await context.exposeFunction("nodeSign", (b64: string) => sign(null, Buffer.from(b64, "base64"), privateKey).toString("base64"))
  await context.addInitScript((addr: string) => {
    const pk = { toString: () => addr }
    const w = window as unknown as { phantom: unknown; nodeSign: (b64: string) => Promise<string> }
    w.phantom = {
      solana: {
        isPhantom: true,
        publicKey: null,
        connect: async () => ({ publicKey: pk }),
        signMessage: async (msg: Uint8Array) => {
          const sig = await w.nodeSign(btoa(String.fromCharCode(...msg)))
          return { signature: Uint8Array.from(atob(sig), (c) => c.charCodeAt(0)) }
        },
      },
    }
  }, address)
  return address
}

test.beforeAll(async () => {
  seller = await account("e2e-seller", "trader")
  follower = await account("e2e-follower")
  const traderId = "u" + seller.uid.replace(/-/g, "").slice(0, 10)
  ok(await seller.sb.from("traders").insert({ id: traderId, user_id: seller.uid, slug: `e2e-${traderId}`, name: seller.name }))
  ok(await follower.sb.from("profiles").update({ plan: "auto", onboarded: true }).eq("id", follower.uid))
  ok(await follower.sb.from("follows").insert({ user_id: follower.uid, trader_id: traderId, autopilot: true, allocation: 1000 }))
  ok(await follower.sb.from("connections").insert({ user_id: follower.uid, platform: "binance", mode: "api", can_trade: true, balance: 1000 }))
  ok(await seller.sb.from("profiles").update({ onboarded: true }).eq("id", seller.uid))
})

test.afterAll(cleanup)

test("a published signal reaches the follower live and Autopilot copies it", async ({ browser }) => {
  const fctx = await browser.newContext()
  const fpage = await fctx.newPage()
  await login(fpage, follower)
  await fpage.goto("/autopilot")
  await expect(fpage.getByText("Live activity")).toBeVisible()

  const sctx = await browser.newContext()
  const spage = await sctx.newPage()
  await login(spage, seller)
  await spage.goto("/studio/new-signal")
  await spage.getByRole("button", { name: "Publish signal" }).click()
  await expect(spage.getByText("Signal delivered")).toBeVisible()
  // delivery report: one follower reached, one Autopilot copy
  await expect(spage.getByText("Followers reached (in-app)").locator("xpath=..")).toContainText("1")
  await expect(spage.getByText("Auto-copied (paper)").locator("xpath=..")).toContainText("1")

  // the follower sees every step without reloading
  await expect(fpage.getByText(`Signal received from ${seller.name}`)).toBeVisible({ timeout: 30_000 })
  await expect(fpage.getByText(/Paper order sent to Binance: LONG \$250 of BTC/)).toBeVisible()
  await expect(fpage.getByText(/Filled LONG BTC at/)).toBeVisible()
  await expect(fpage.getByText(/Open Autopilot trades \(1\)/)).toBeVisible()

  await fpage.goto("/signals")
  await expect(fpage.getByText("Copied by Autopilot").first()).toBeVisible()

  // the follower closes it at market; the position moves to history with a P&L
  await fpage.goto("/dashboard")
  await fpage.getByRole("button", { name: "Close" }).first().click()
  await expect(fpage.getByText(/Closed BTC at market/)).toBeVisible()
  await fctx.close()
  await sctx.close()
})

test("switching Autopilot on copies the seller's signals that are still open", async ({ browser, request }) => {
  const traderId = "u" + seller.uid.replace(/-/g, "").slice(0, 10)
  ok(await follower.sb.from("follows").update({ autopilot: false }).eq("user_id", follower.uid).eq("trader_id", traderId))
  // an open signal published while the follower's Autopilot was off: alert only, no copy
  const price = (await (await request.get("/api/prices")).json()).ETH.price as number
  const sig = ok(
    await seller.sb
      .from("signals")
      .insert({ trader_id: traderId, symbol: "ETH", side: "short", entry: price, tp1: price * 0.95, tp2: price * 0.9, sl: price * 1.1, timeframe: "4H", note: "catch-up test" })
      .select("id")
      .single(),
  )
  expect(ok(await follower.sb.from("positions").select("id").eq("signal_id", sig.id))).toHaveLength(0)

  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await login(page, follower)
  await page.goto("/autopilot")
  await page.getByRole("switch", { name: `Autopilot ${seller.name}` }).click()
  await expect(page.getByText("Autopilot copied 1 open signal")).toBeVisible()
  await expect(page.getByText(/Autopilot on for .*: copying open signal SHORT ETH/)).toBeVisible()

  const pos = ok(await follower.sb.from("positions").select("auto, status, side, tp, sl").eq("signal_id", sig.id).single())
  expect(pos).toMatchObject({ auto: true, status: "open", side: "short" })
  expect(Number(pos.tp)).toBeCloseTo(price * 0.95, 2)
  await ctx.close()
})

test("Phantom connects with a signed ownership proof and real balances", async ({ browser }) => {
  const ctx = await browser.newContext()
  const address = await fakePhantom(ctx)
  const page = await ctx.newPage()
  await login(page, follower)
  await page.goto("/wallet")
  await page.getByRole("button", { name: /Connect platform/ }).click()
  await page.getByRole("button").filter({ hasText: "Phantom" }).filter({ hasText: "sign to connect" }).click()
  await page.getByRole("button", { name: "Connect Phantom" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText("Ownership verified")).toBeVisible({ timeout: 30_000 })
  await expect(dialog.getByText(address)).toBeVisible()
  await dialog.getByRole("button", { name: "Done" }).click()
  // the wallet list now shows it as verified, not simulated
  await expect(page.locator("main").getByText("Ownership verified")).toBeVisible()

  const conn = ok(await follower.sb.from("connections").select("*").eq("platform", "phantom").single())
  expect(conn).toMatchObject({ address, mode: "wallet", simulated: false, can_trade: true })
  expect(conn.verified_at).toBeTruthy()
  await ctx.close()
})

test("registering through the form creates a working account", async ({ browser }) => {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  const email = `test-e2e-register-${Date.now()}@example.com`
  await page.goto("/register")
  await page.getByPlaceholder("Sam Rivera").fill("E2E Register")
  await page.locator("input[type=email]").fill(email)
  await page.locator("input[type=password]").fill("test-password-1")
  await page.getByRole("button", { name: /Continue to verification/ }).click()
  await expect(page).toHaveURL(/\/onboarding/)
  await page.goto("/wallet")
  await expect(page.getByText("$10,000.00").first()).toBeVisible()
  await ctx.close()

  const sb = client()
  ok(await sb.auth.signInWithPassword({ email, password: "test-password-1" }))
  ok(await sb.rpc("delete_own_account"))
})
