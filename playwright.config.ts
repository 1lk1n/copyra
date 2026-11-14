import { defineConfig } from "@playwright/test"

// .env.local holds the public Supabase URL and key used to set up test accounts
try {
  process.loadEnvFile(".env.local")
} catch {}

const baseURL = process.env.BASE_URL ?? "http://localhost:3000"

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    channel: "chrome", // uses the installed Google Chrome, no browser download needed
    viewport: { width: 1400, height: 900 },
    trace: "retain-on-failure",
  },
  // against localhost, start the production build unless a server is already running
  webServer: process.env.BASE_URL
    ? undefined
    : { command: "npm run start", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
})
