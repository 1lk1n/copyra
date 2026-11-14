import { CRYPTO, STOCKS, type Market } from "./assets"
import { between, intBetween, mulberry32, normal, pick, round } from "./seed"

export type Level = "Legend" | "Elite" | "Pro" | "Rising"

export interface Trader {
  id: string
  slug: string
  name: string
  initials: string
  gradient: [string, string]
  markets: Market[]
  style: string
  bio: string
  level: Level
  rank: number
  movement: number
  joined: string
  followers: number
  seatsLeft: number | null
  equity: number[] // 365 daily points, starts at 100
  roi: { d7: number; d30: number; d90: number; y1: number }
  winRate: number
  maxDrawdown: number
  risk: number // 1 (calm) – 10 (aggressive)
  trades: number
  avgHold: string
  signalsPerWeek: number
  followersProfit: number
  followersInProfit: number
  avgFollowerGain: number
  platforms: string[]
  favorites: string[]
  monthly: number[] // last 12 monthly returns
}

const DEFS: [string, Market[], string, string][] = [
  ["Alex Trades", ["crypto"], "Swing", "Six years swing-trading majors. Patient entries, tight stops, no leverage above 3x."],
  ["Mira Vale", ["stocks"], "Momentum", "Ex-prop desk. I trade US tech momentum around earnings and macro events."],
  ["QuantFox", ["crypto"], "Systematic", "Rules-based trend models on BTC, ETH and SOL. Every signal comes from the system."],
  ["Daniel Okafor", ["stocks"], "Swing", "Large-cap swing trades with clear risk. I explain every setup in plain English."],
  ["Luna Satori", ["crypto"], "Trend", "Riding the big moves, cutting the small ones. Weekly market notes on the feed."],
  ["Viktor Hale", ["crypto", "stocks"], "Macro", "Macro first, charts second. Rates, liquidity and where money is flowing."],
  ["Sofia Reyes", ["stocks"], "Growth", "Mid-term positions in quality growth names. Low turnover, high conviction."],
  ["BlockSage", ["crypto"], "Altcoins", "On-chain data meets price action. Mostly large-cap alts with defined exits."],
  ["Ethan Park", ["stocks"], "Earnings", "Earnings-season specialist. Pre- and post-report setups on US equities."],
  ["Nadia Rahimova", ["crypto"], "Breakout", "Breakouts and retests on 4H charts. Clear invalidation on every call."],
  ["Theo Brandt", ["stocks"], "Value", "Value with a catalyst. Slow, steady and documented."],
  ["Aria Kaplan", ["crypto"], "Scalping", "Short-term intraday setups during peak liquidity hours."],
  ["Orion Desk", ["crypto", "stocks"], "Trend", "A two-person desk running trend strategies across crypto and US indices."],
  ["Kenji Mori", ["crypto"], "Momentum", "Momentum rotations across top-20 coins. Always with a stop."],
  ["Grace Whitfield", ["stocks"], "Dividend", "Dividend growth and covered setups for calmer portfolios."],
  ["Rashid Aliyev", ["crypto"], "Swing", "Swing trades on majors with strict 1–2% risk per idea."],
  ["Chloe Martin", ["stocks"], "Tech", "Semis and software. I share my watchlist every Monday."],
  ["Marco Bellini", ["crypto", "stocks"], "Macro", "Cross-asset views, fewer trades, bigger picture."],
  ["Ivy Zhang", ["crypto"], "On-chain", "Wallet flows and funding data to time entries on ETH and SOL."],
  ["Samuel Brooks", ["stocks"], "Swing", "Two to ten day swings on liquid US names."],
  ["Elena Petrova", ["crypto"], "Scalping", "Fast intraday ideas with small targets and smaller stops."],
  ["Jonah Reed", ["stocks"], "Momentum", "Relative-strength leaders, cut losers early."],
  ["Zara Malik", ["crypto"], "Trend", "Weekly trend following. Few signals, long holds."],
  ["Lucas Ferreira", ["crypto", "stocks"], "Swing", "Balanced swing book across BTC, ETH and mega-cap tech."],
]

// Target 1-year ROI, descending so the leaderboard reads naturally.
const TARGETS = [
  1.48, 1.27, 1.12, 0.96, 0.89, 0.81, 0.74, 0.69, 0.63, 0.58, 0.54, 0.5, 0.46, 0.42, 0.39, 0.35, 0.32, 0.29,
  0.26, 0.23, 0.2, 0.17, 0.13, 0.09,
]

const GRADIENTS: [string, string][] = [
  ["#471AB7", "#9A4DFC"],
  ["#7338FA", "#3EE7A6"],
  ["#2B1D7A", "#7338FA"],
  ["#5B2BD6", "#C57CFE"],
  ["#1F6F5C", "#3EE7A6"],
  ["#3A1C8F", "#5AA9FF"],
]

const CRYPTO_PLATFORMS = ["binance", "bybit", "okx", "coinbase", "kraken", "kucoin"]
const STOCK_PLATFORMS = ["ibkr", "alpaca", "robinhood", "schwab", "trading212"]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

function buildTrader(i: number): Trader {
  const [name, markets, style, bio] = DEFS[i]
  const r = mulberry32(1000 + i * 97)
  const sigma = style === "Scalping" || style === "Altcoins" ? 0.024 : markets[0] === "crypto" ? 0.019 : 0.012

  // Noise path, then a constant drift that lands exactly on the target 1y ROI.
  const noise: number[] = [1]
  for (let d = 1; d < 365; d++) noise.push(noise[d - 1] * (1 + sigma * normal(r)))
  const drift = Math.pow((1 + TARGETS[i]) / noise[364], 1 / 364)
  const equity: number[] = []
  let g = 1
  for (let d = 0; d < 365; d++) {
    equity.push(round(100 * noise[d] * g, 2))
    g *= drift
  }
  const last = equity[364]
  const back = (n: number) => round(last / equity[364 - n] - 1, 4)

  let peak = equity[0]
  let mdd = 0
  for (const v of equity) {
    peak = Math.max(peak, v)
    mdd = Math.max(mdd, 1 - v / peak)
  }

  const monthly: number[] = []
  for (let m = 0; m < 12; m++) {
    const a = equity[Math.min(364, m * 30)]
    const b = equity[Math.min(364, m * 30 + 30)]
    monthly.push(round(b / a - 1, 4))
  }

  const followers = Math.round((24 - i) * between(r, 260, 520) + between(r, 120, 900))
  const avgAlloc = between(r, 1200, 3200)
  const followersProfit = Math.round(followers * avgAlloc * TARGETS[i] * between(r, 0.42, 0.6))
  const platforms = [
    ...(markets.includes("crypto") ? [pick(r, CRYPTO_PLATFORMS)] : []),
    ...(markets.includes("stocks") ? [pick(r, STOCK_PLATFORMS)] : []),
  ]
  const universe = markets.flatMap((m) => (m === "crypto" ? CRYPTO.slice(0, 7) : STOCKS))
  const favorites = Array.from(new Set([universe[0], pick(r, universe), pick(r, universe), pick(r, universe)])).slice(0, 3)

  return {
    id: `t${i + 1}`,
    slug: slugify(name),
    name,
    initials: name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    gradient: GRADIENTS[i % GRADIENTS.length],
    markets,
    style,
    bio,
    level: i < 3 ? "Legend" : i < 8 ? "Elite" : i < 16 ? "Pro" : "Rising",
    rank: i + 1,
    movement: i === 0 ? 0 : intBetween(r, -3, 3),
    joined: `${pick(r, MONTHS)} ${intBetween(r, 2022, 2025)}`,
    followers,
    seatsLeft: i < 4 ? intBetween(r, 6, 40) : null,
    equity,
    roi: { d7: back(7), d30: back(30), d90: back(90), y1: round(last / 100 - 1, 4) },
    winRate: round(between(r, 0.54, 0.66) + (24 - i) * 0.004, 3),
    maxDrawdown: round(mdd, 4),
    risk: Math.max(1, Math.min(10, Math.round(sigma * 330 + between(r, -1, 1)))),
    trades: intBetween(r, 180, 900),
    avgHold: style === "Scalping" ? `${intBetween(r, 2, 9)}h` : `${intBetween(r, 2, 12)}d`,
    signalsPerWeek: style === "Scalping" ? intBetween(r, 14, 25) : intBetween(r, 3, 9),
    followersProfit,
    followersInProfit: round(between(r, 0.62, 0.78) + (24 - i) * 0.006, 3),
    avgFollowerGain: Math.round(followersProfit / followers),
    platforms,
    favorites,
    monthly,
  }
}

export const TRADERS: Trader[] = DEFS.map((_, i) => buildTrader(i))

/** Sellers who signed up on the live site: no history yet, so every stat starts empty. */
const EXTRA = new Map<string, Trader>()

export function blankTrader(d: { id: string; slug: string; name: string; bio?: string; style?: string; markets?: Market[] }): Trader {
  const initials = d.name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase() || "?"
  const h = [...d.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    initials,
    gradient: GRADIENTS[h % GRADIENTS.length],
    markets: d.markets?.length ? d.markets : ["crypto"],
    style: d.style ?? "Swing",
    bio: d.bio || "New seller on Copyra. Track record builds from the first live signal.",
    level: "Rising",
    rank: TRADERS.length + EXTRA.size + 1,
    movement: 0,
    joined: "New",
    followers: 0,
    seatsLeft: null,
    equity: Array.from({ length: 365 }, () => 100),
    roi: { d7: 0, d30: 0, d90: 0, y1: 0 },
    winRate: 0,
    maxDrawdown: 0,
    risk: 5,
    trades: 0,
    avgHold: "—",
    signalsPerWeek: 0,
    followersProfit: 0,
    followersInProfit: 0,
    avgFollowerGain: 0,
    platforms: [],
    favorites: ["BTC", "ETH", "SOL"],
    monthly: Array.from({ length: 12 }, () => 0),
  }
}

export function registerTraders(list: Parameters<typeof blankTrader>[0][]) {
  for (const d of list) if (!TRADERS.some((t) => t.id === d.id) && !EXTRA.has(d.id)) EXTRA.set(d.id, blankTrader(d))
}
export const extraTraders = () => [...EXTRA.values()]

export const traderById = (id: string): Trader =>
  TRADERS.find((t) => t.id === id) ?? EXTRA.get(id) ?? blankTrader({ id, slug: id, name: "Copyra seller" })
export const traderBySlug = (slug: string) => TRADERS.find((t) => t.slug === slug) ?? [...EXTRA.values()].find((t) => t.slug === slug)

export type Period = "d7" | "d30" | "d90" | "y1"
export const PERIODS: { id: Period; label: string; days: number }[] = [
  { id: "d7", label: "7D", days: 7 },
  { id: "d30", label: "30D", days: 30 },
  { id: "d90", label: "90D", days: 90 },
  { id: "y1", label: "1Y", days: 365 },
]

export const PLATFORM_TOTALS = {
  followersProfit: TRADERS.reduce((s, t) => s + t.followersProfit, 0),
  followers: TRADERS.reduce((s, t) => s + t.followers, 0) * 6, // whole platform, not just the top 24
  traders: 1240,
  signals: 38420,
}
