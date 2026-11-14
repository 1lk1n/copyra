export interface Lesson {
  title: string
  minutes: number
}

export interface Course {
  slug: string
  title: string
  author: string // "copyra" or trader id
  level: "Beginner" | "Intermediate" | "Advanced"
  price: "free" | "pro" | number
  rating: number
  students: number
  xp: number
  gradient: [string, string]
  summary: string
  lessons: Lesson[]
}

const L = (...items: [string, number][]): Lesson[] => items.map(([title, minutes]) => ({ title, minutes }))

export const COURSES: Course[] = [
  {
    slug: "market-basics",
    title: "Market Basics",
    author: "copyra",
    level: "Beginner",
    price: "free",
    rating: 4.8,
    students: 18420,
    xp: 300,
    gradient: ["#471AB7", "#7338FA"],
    summary: "How markets move, what a signal is, and how to read entry, target and stop.",
    lessons: L(
      ["What moves a price", 6],
      ["Crypto vs stocks in 10 minutes", 9],
      ["Reading a candlestick chart", 11],
      ["Long and short, simply", 7],
      ["Entry, target, stop: anatomy of a signal", 8],
      ["Risk per trade and why it matters", 10],
      ["Exchanges and brokers explained", 7],
      ["Fees, spreads and slippage", 6],
      ["Your first watchlist", 5],
      ["How copy-trading works", 8],
      ["Choosing a trader to follow", 9],
      ["Quiz and next steps", 4],
    ),
  },
  {
    slug: "risk-first",
    title: "Risk First: Protect Your Capital",
    author: "copyra",
    level: "Beginner",
    price: "free",
    rating: 4.9,
    students: 12950,
    xp: 250,
    gradient: ["#1F6F5C", "#3EE7A6"],
    summary: "Position sizing, stop losses, daily caps and how to set Autopilot limits you can live with.",
    lessons: L(["The 1% rule", 7], ["Stops that make sense", 9], ["Drawdowns and recovery math", 8], ["Setting Autopilot limits", 6], ["When to pause a trader", 5]),
  },
  {
    slug: "swing-trading-majors",
    title: "Swing Trading the Majors",
    author: "t1",
    level: "Intermediate",
    price: 79,
    rating: 4.9,
    students: 3410,
    xp: 500,
    gradient: ["#5B2BD6", "#C57CFE"],
    summary: "The exact playbook behind my BTC and ETH swing signals, with 40 annotated trades.",
    lessons: L(["My framework", 12], ["Weekly levels", 14], ["Entries on the 4H", 16], ["Managing winners", 11], ["Annotated trades, part 1", 22], ["Annotated trades, part 2", 21], ["Building your plan", 9]),
  },
  {
    slug: "earnings-season",
    title: "Trading Earnings Season",
    author: "t9",
    level: "Intermediate",
    price: 59,
    rating: 4.7,
    students: 1980,
    xp: 400,
    gradient: ["#3A1C8F", "#5AA9FF"],
    summary: "Pre- and post-report setups, implied moves and how to size around binary events.",
    lessons: L(["Why earnings move stocks", 8], ["Implied vs actual moves", 12], ["The pre-report drift", 10], ["Gap and go", 13], ["Sizing for events", 9]),
  },
  {
    slug: "momentum-tech",
    title: "Momentum in US Tech",
    author: "t2",
    level: "Advanced",
    price: "pro",
    rating: 4.8,
    students: 2760,
    xp: 600,
    gradient: ["#7338FA", "#3EE7A6"],
    summary: "Relative strength, sector rotation and how I build a momentum watchlist each week.",
    lessons: L(["Relative strength scans", 14], ["Sector rotation", 12], ["Entries on leaders", 15], ["Cutting losers fast", 9], ["Weekly routine", 10], ["Case studies", 24]),
  },
  {
    slug: "systematic-crypto",
    title: "Systematic Crypto Trends",
    author: "t3",
    level: "Advanced",
    price: "pro",
    rating: 4.6,
    students: 1540,
    xp: 600,
    gradient: ["#2B1D7A", "#7338FA"],
    summary: "Build, test and run a simple trend model, without writing code.",
    lessons: L(["Rules beat feelings", 9], ["A simple trend model", 15], ["Backtesting honestly", 14], ["Position sizing by volatility", 12], ["Running it live", 10]),
  },
  {
    slug: "on-chain-signals",
    title: "On-chain Data for Traders",
    author: "t19",
    level: "Intermediate",
    price: 49,
    rating: 4.5,
    students: 1130,
    xp: 450,
    gradient: ["#1F6F5C", "#5AA9FF"],
    summary: "Exchange flows, funding and whale wallets, turned into practical timing tools.",
    lessons: L(["What on-chain data tells you", 10], ["Exchange flows", 12], ["Funding and open interest", 11], ["Putting it together", 13]),
  },
  {
    slug: "dividend-calm",
    title: "Calm Portfolios with Dividends",
    author: "t15",
    level: "Beginner",
    price: 29,
    rating: 4.7,
    students: 2240,
    xp: 300,
    gradient: ["#471AB7", "#3EE7A6"],
    summary: "A slower approach: dividend growth, reinvesting and fewer decisions.",
    lessons: L(["Why dividends", 7], ["Picking dividend growers", 11], ["Reinvesting", 6], ["Building the portfolio", 12]),
  },
  {
    slug: "trader-psychology",
    title: "Trader Psychology",
    author: "copyra",
    level: "Beginner",
    price: "free",
    rating: 4.8,
    students: 9870,
    xp: 200,
    gradient: ["#3A1C8F", "#C57CFE"],
    summary: "FOMO, revenge trading and how following a plan beats following your feelings.",
    lessons: L(["The emotional cycle", 8], ["FOMO and how to beat it", 7], ["Losing well", 6], ["Building routines", 7]),
  },
]

export const courseBySlug = (slug: string) => COURSES.find((c) => c.slug === slug)
export const courseMinutes = (c: Course) => c.lessons.reduce((s, l) => s + l.minutes, 0)
