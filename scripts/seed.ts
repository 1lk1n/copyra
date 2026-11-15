// Restores the demo accounts, settles open trades and publishes fresh market-based signals.
// Usage: npm run seed            (10 signals on the first run, 3 afterwards)
//        npm run seed -- --signals 5
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { analyze, draftFrom, type Analysis, type Style } from "../src/lib/server/signal-gen"
import { settlePositions } from "../src/lib/server/settle"

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
const PASSWORD = "copyra-demo-2026"

const FOLLOWERS: Record<string, [string, boolean, number][]> = {
  "sam@copyra.demo": [["t1", true, 1500], ["t3", true, 1000], ["t5", true, 800], ["t8", false, 800], ["t10", false, 800]],
  "mia@copyra.demo": [["t1", true, 2000], ["t8", true, 1200], ["t10", true, 600]],
  "omar@copyra.demo": [["t3", true, 900], ["t5", true, 1500], ["t10", true, 1000]],
  "lena@copyra.demo": [["t1", true, 700], ["t5", true, 500], ["t8", true, 2500]],
}
const CONN: Record<string, number> = { "sam@copyra.demo": 8420, "mia@copyra.demo": 5100, "omar@copyra.demo": 12900, "lena@copyra.demo": 3300 }

const PLAN: [string, string, string, Style][] = [
  ["t1", "Alex Trades", "BTC", "standard"],
  ["t1", "Alex Trades", "ETH", "standard"],
  ["t3", "QuantFox", "SOL", "standard"],
  ["t3", "QuantFox", "BTC", "swing"],
  ["t5", "Luna Satori", "BNB", "standard"],
  ["t5", "Luna Satori", "AVAX", "standard"],
  ["t8", "BlockSage", "LINK", "standard"],
  ["t8", "BlockSage", "XRP", "standard"],
  ["t10", "Nadia Rahimova", "DOGE", "standard"],
  ["t10", "Nadia Rahimova", "ETH", "swing"],
]

async function login(email: string) {
  const sb = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PASSWORD })
  if (error) throw new Error(`${email}: ${error.message}`)
  return { sb, uid: data.user.id }
}

async function restore(sb: SupabaseClient, uid: string, email: string) {
  await sb.from("follows").upsert(FOLLOWERS[email].map(([trader_id, autopilot, allocation]) => ({ user_id: uid, trader_id, autopilot: MANUAL ? false : autopilot, allocation })))
  await sb.from("connections").upsert({ user_id: uid, platform: "binance", mode: "api", can_trade: true, simulated: true, balance: CONN[email] }, { onConflict: "user_id,platform" })
  await sb.from("profiles").update({ plan: "auto", onboarded: true, kyc: "verified" }).eq("id", uid)
  return settlePositions(sb, uid)
}

// --manual: switch off Autopilot for the demo followers first, so new signals are not copied (execute by hand or switch Autopilot on in the app)
const MANUAL = process.argv.includes("--manual")
// --style standard|swing|scalp: one style for every signal instead of the plan default
const STYLE_ARG = process.argv.indexOf("--style")
const STYLE = STYLE_ARG > 0 ? (process.argv[STYLE_ARG + 1] as Style) : null
// --no-balance: follow the trend on every coin instead of capping one direction at 60%
const NO_BALANCE = process.argv.includes("--no-balance")

async function main() {
  const arg = process.argv.indexOf("--signals")
  const sessions = await Promise.all(Object.keys(FOLLOWERS).map(async (e) => ({ email: e, ...(await login(e)) })))
  for (const s of sessions) console.log(`restored ${s.email}: settled ${await restore(s.sb, s.uid, s.email)} positions`)

  const sam = sessions[0].sb
  const { count } = await sam.from("signals").select("id", { count: "exact", head: true }).eq("source", "market-seed")
  const n = arg > 0 ? Number(process.argv[arg + 1]) : count ? 3 : 10
  const offset = count ? (count % PLAN.length) : 0
  const picks = Array.from({ length: Math.min(n, PLAN.length) }, (_, i) => PLAN[(offset + i) % PLAN.length])

  const analyses = new Map<string, Analysis>()
  for (const sym of new Set(picks.map((p) => p[2]))) analyses.set(sym, await analyze(sym))
  const drafts = picks.map(([traderId, name, sym, planStyle]) => {
    const style = STYLE ?? planStyle
    return { traderId, name, style, a: analyses.get(sym)!, d: draftFrom(analyses.get(sym)!, style) }
  })

  // Balance the book: at most 60% in one direction, flipping the weakest-conviction ones to range trades.
  const maxSame = NO_BALANCE ? drafts.length : Math.ceil(drafts.length * 0.6)
  for (const side of ["long", "short"] as const) {
    const same = drafts.filter((x) => x.d.side === side).sort((x, y) => Math.abs(x.a.score) - Math.abs(y.a.score))
    let excess = same.length - maxSame
    for (const x of same) {
      if (excess <= 0) break
      // only flip when the real 24h range supports the other direction, so the note stays true
      const fade = draftFrom(x.a, x.style, "fade")
      if (fade.side !== side) {
        x.d = fade
        excess--
      }
    }
  }

  const rows: Record<string, string>[] = []
  for (const x of drafts) {
    const { data, error } = await sam.rpc("demo_publish_signal", {
      p_trader: x.traderId,
      p_symbol: x.d.symbol,
      p_side: x.d.side,
      p_entry: x.d.entry,
      p_tp1: x.d.tp1,
      p_tp2: x.d.tp2,
      p_sl: x.d.sl,
      p_timeframe: x.d.timeframe,
      p_note: x.d.note,
      p_copilot: x.d.copilot,
      p_source: "market-seed",
    })
    if (error) throw new Error(`${x.name} ${x.d.symbol}: ${error.message}`)
    const id = (Array.isArray(data) ? data[0] : data).id
    const { data: del } = await sam.rpc("signal_delivery", { p_signal: id })
    const d = Array.isArray(del) ? del[0] : del
    rows.push({
      seller: x.name,
      coin: x.d.symbol,
      side: x.d.side.toUpperCase(),
      entry: String(x.d.entry),
      target: `${x.d.tp1} (${((Math.abs(x.d.tp1 / x.d.entry - 1)) * 100).toFixed(2)}%)`,
      stop: `${x.d.sl} (${((Math.abs(x.d.sl / x.d.entry - 1)) * 100).toFixed(2)}%)`,
      copies: String(d?.copied ?? 0),
    })
  }
  console.table(rows)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
