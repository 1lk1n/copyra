// Read-only checks: safe to run against the live site at any time (BASE_URL=https://copyra-six.vercel.app).
import { expect, test, type Page } from "@playwright/test"

const COINS = ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE", "LINK", "AVAX"]

function watchErrors(page: Page) {
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text())
  })
  return errors
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login")
  await page.locator("input[type=email]").fill(email)
  await page.locator("input[type=password]").fill(password)
  await page.getByRole("button", { name: /^Log in/ }).click()
}

test.describe("API", () => {
  test("prices are real for all 8 coins", async ({ request }) => {
    const r = await request.get("/api/prices")
    expect(r.ok()).toBe(true)
    const body = await r.json()
    for (const c of COINS) {
      expect(body[c].price, c).toBeGreaterThan(0)
      expect(body[c].open, c).toBeGreaterThan(0)
    }
    expect(body.BTC.price).toBeGreaterThan(1000)
  })

  test("signals come with outcomes from real candles", async ({ request }) => {
    const r = await request.get("/api/signals")
    expect(r.ok()).toBe(true)
    const body = (await r.json()) as { status: string; entry: number; tp1: number; sl: number; side: string; exit: number | null }[]
    expect(Array.isArray(body)).toBe(true)
    for (const s of body) {
      expect(["active", "target", "stop", "expired"]).toContain(s.status)
      if (s.side === "long") expect(+s.tp1).toBeGreaterThan(+s.entry)
      else expect(+s.tp1).toBeLessThan(+s.entry)
      if (s.status === "target") expect(+s.exit!).toBe(+s.tp1)
      if (s.status === "stop") expect(+s.exit!).toBe(+s.sl)
    }
  })

  test("candles are real and unknown symbols are refused", async ({ request }) => {
    const r = await request.get("/api/candles?symbol=BTC")
    expect(r.ok()).toBe(true)
    const rows = await r.json()
    expect(rows.length).toBeGreaterThan(100)
    expect(rows[0]).toHaveProperty("openTime")
    expect((await request.get("/api/candles?symbol=NOPE")).status()).toBe(400)
  })
})

test.describe("public pages", () => {
  for (const path of ["/", "/leaderboard", "/pricing", "/traders/alex-trades", "/login", "/register"]) {
    test(`${path} loads cleanly at phone width`, async ({ page }) => {
      const errors = watchErrors(page)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(path)
      await page.waitForLoadState("load")
      await page.waitForTimeout(2500)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
      expect(overflow, "horizontal scroll").toBe(false)
      expect(errors).toEqual([])
    })
  }

  test("the landing page shows the real trade feed", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText("paper trade").first().or(page.getByText("No trades yet"))).toBeVisible()
  })

  test("trader profiles show live stats from the database", async ({ page }) => {
    await page.goto("/traders/alex-trades")
    await expect(page.getByText("Live on Copyra")).toBeVisible()
    await expect(page.getByText("From the database")).toBeVisible()
  })

  test("simulated parts are labelled", async ({ page }) => {
    await page.goto("/pricing")
    await expect(page.getByText(/checkout is simulated/)).toBeVisible()
  })
})

test.describe("accounts", () => {
  test("a wrong password is refused", async ({ page }) => {
    await login(page, "sam@copyra.demo", "definitely-wrong")
    await expect(page.getByText("Wrong email or password.")).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test("the app pages need a session", async ({ page }) => {
    await page.goto("/dashboard")
    await expect(page).toHaveURL(/\/login/)
  })

  test("the demo follower can log in and sees live data", async ({ page }) => {
    const errors = watchErrors(page)
    await login(page, "sam@copyra.demo", "copyra-demo-2026")
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole("heading", { name: "Good to see you, Sam" })).toBeVisible()
    await expect(page.getByText("Live crypto prices · paper trading")).toBeVisible()

    await page.goto("/signals")
    await expect(page.getByRole("tab", { name: /Active \(\d+\)/ })).toBeVisible()

    await page.goto("/autopilot")
    await expect(page.getByText("Live activity")).toBeVisible()
    await expect(page.getByText(/Paper trading: copies run in the database/)).toBeVisible()

    await page.reload()
    await expect(page.getByText("Sam Rivera").first()).toBeVisible() // session survives a reload
    expect(errors).toEqual([])
  })

  test("the demo seller can log in to the Studio", async ({ page }) => {
    await login(page, "alex@copyra.demo", "copyra-demo-2026")
    await expect(page).toHaveURL(/\/studio/)
    await expect(page.getByRole("heading", { name: "Welcome back, Alex" })).toBeVisible()
    await expect(page.getByText("Live on Copyra")).toBeVisible()
  })
})
