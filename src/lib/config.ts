// Business model + demo switches live here so they can change without touching pages.

export const SHOW_DEMO_BADGE = true

export type PlanId = "base" | "auto" | "pro"

export interface Plan {
  id: PlanId
  name: string
  tier: string
  price: number
  tagline: string
  description: string
  features: string[]
  highlight?: string
  cta: string
  maxTraders: number | "Unlimited"
}

export const YEARLY_DISCOUNT = 0.2

export const PLANS: Plan[] = [
  {
    id: "base",
    name: "Signals",
    tier: "Base",
    price: 29,
    tagline: "See the move. Make it yourself.",
    description: "Real-time signals from verified traders, delivered where you already are.",
    features: [
      "Real-time signals from up to 3 verified traders",
      "Entry, targets and stop on every signal",
      "Instant alerts on Telegram and Gmail",
      "One-tap manual execution on your connected account",
      "Verified track records and leaderboard",
      "Community feed and free courses",
    ],
    cta: "Start with Signals",
    maxTraders: 3,
  },
  {
    id: "auto",
    name: "Autopilot",
    tier: "Mid",
    price: 59,
    tagline: "Trades placed for you, around the clock.",
    description: "Everything in Signals, plus automated copy-trading. No screen time needed.",
    features: [
      "Everything in Signals",
      "Automated copy-trading on your connected accounts",
      "Follow up to 10 traders",
      "Your limits: amount per trade, per-trader allocation, daily cap",
      "Pause or stop any trader in one tap",
      "Execution reports and P&L analytics",
    ],
    highlight: "Most popular",
    cta: "Turn on Autopilot",
    maxTraders: 10,
  },
  {
    id: "pro",
    name: "Pro",
    tier: "Pro",
    price: 119,
    tagline: "Your own trading desk.",
    description: "Everything in Autopilot, plus an AI copilot, smarter risk controls and research tools.",
    features: [
      "Everything in Autopilot",
      "Copilot AI: a plain-language “why this trade” on every signal",
      "Smart Risk Guard: auto-pause on drawdown, trailing stops, volatility sizing",
      "Strategy Lab: backtest any trader on your capital, paper-trade first",
      "Unlimited traders and multiple accounts, auto-rebalancing",
      "Priority execution and early access to limited-seat traders",
      "All premium courses, tax-ready reports, priority support",
    ],
    cta: "Go Pro",
    maxTraders: "Unlimited",
  },
]

export const planById = (id: PlanId | null | undefined) => PLANS.find((p) => p.id === id)

export const PLAN_RANK: Record<PlanId, number> = { base: 0, auto: 1, pro: 2 }
export const hasPlan = (current: PlanId | null, needed: PlanId) =>
  current != null && PLAN_RANK[current] >= PLAN_RANK[needed]

export const CREATOR_PLAN = {
  name: "Creator",
  price: 29,
  freeSeats: 30, // the first 30 sellers to sign up pay nothing
  tagline: "Turn your track record into income.",
  features: [
    "Verified profile and leaderboard placement",
    "Unlimited signals to Telegram, Gmail and Autopilot",
    "70% revenue share from your followers’ subscriptions",
    "85% of your course sales",
    "Subscriber and performance analytics",
    "Course publishing tools and monthly payouts",
  ],
}

export const REVENUE_SHARE = 0.7
export const COURSE_SHARE = 0.85
export const AVG_PLAN_PRICE = 54 // illustrative blended price across the three follower plans
export const AVG_TRADERS_FOLLOWED = 2.5

export const creatorMonthlyEarnings = (followers: number) =>
  (followers * AVG_PLAN_PRICE * REVENUE_SHARE) / AVG_TRADERS_FOLLOWED

export interface ComparisonRow {
  label: string
  base: boolean | string
  auto: boolean | string
  pro: boolean | string
}

export const COMPARISON: ComparisonRow[] = [
  { label: "Verified traders you can follow", base: "3", auto: "10", pro: "Unlimited" },
  { label: "Real-time signals (entry, targets, stop)", base: true, auto: true, pro: true },
  { label: "Telegram and Gmail alerts", base: true, auto: true, pro: true },
  { label: "One-tap manual execution", base: true, auto: true, pro: true },
  { label: "Automated copy-trading", base: false, auto: true, pro: true },
  { label: "Per-trader allocation and daily caps", base: false, auto: true, pro: true },
  { label: "Execution reports and P&L analytics", base: false, auto: true, pro: true },
  { label: "Copilot AI trade explanations", base: false, auto: false, pro: true },
  { label: "Smart Risk Guard", base: false, auto: false, pro: true },
  { label: "Strategy Lab backtesting", base: false, auto: false, pro: true },
  { label: "Multiple accounts and auto-rebalancing", base: false, auto: false, pro: true },
  { label: "Premium courses", base: "Free only", auto: "Free only", pro: "All included" },
  { label: "Support", base: "Standard", auto: "Standard", pro: "Priority" },
]

export type PlatformMarket = "crypto" | "stocks"

export interface Platform {
  id: string
  name: string
  market: PlatformMarket
  icon?: string // key in BRAND_ICONS
  color: string
  auth: "oauth" | "api" | "wallet"
}

export const PLATFORMS: Platform[] = [
  { id: "phantom", name: "Phantom", market: "crypto", color: "#AB9FF2", auth: "wallet" },
  { id: "solflare", name: "Solflare", market: "crypto", color: "#FC7227", auth: "wallet" },
  { id: "binance", name: "Binance", market: "crypto", icon: "binance", color: "#F0B90B", auth: "api" },
  { id: "coinbase", name: "Coinbase", market: "crypto", icon: "coinbase", color: "#0052FF", auth: "oauth" },
  { id: "kraken", name: "Kraken", market: "crypto", color: "#5741D9", auth: "api" },
  { id: "bybit", name: "Bybit", market: "crypto", color: "#F7A600", auth: "api" },
  { id: "okx", name: "OKX", market: "crypto", icon: "okx", color: "#FFFFFF", auth: "api" },
  { id: "kucoin", name: "KuCoin", market: "crypto", icon: "kucoin", color: "#23AF91", auth: "api" },
  { id: "bitget", name: "Bitget", market: "crypto", color: "#00D1D1", auth: "api" },
  { id: "walletconnect", name: "WalletConnect", market: "crypto", icon: "walletconnect", color: "#3B99FC", auth: "oauth" },
  { id: "robinhood", name: "Robinhood", market: "stocks", icon: "robinhood", color: "#CCFF00", auth: "oauth" },
  { id: "ibkr", name: "Interactive Brokers", market: "stocks", color: "#D81222", auth: "api" },
  { id: "alpaca", name: "Alpaca", market: "stocks", color: "#FCD72B", auth: "api" },
  { id: "etoro", name: "eToro", market: "stocks", color: "#13C636", auth: "oauth" },
  { id: "webull", name: "Webull", market: "stocks", color: "#2E7CF6", auth: "oauth" },
  { id: "schwab", name: "Charles Schwab", market: "stocks", color: "#00A0DF", auth: "oauth" },
  { id: "fidelity", name: "Fidelity", market: "stocks", color: "#4AA564", auth: "oauth" },
  { id: "trading212", name: "Trading 212", market: "stocks", color: "#2EA8E0", auth: "api" },
]

export const platformById = (id: string) => PLATFORMS.find((p) => p.id === id)
