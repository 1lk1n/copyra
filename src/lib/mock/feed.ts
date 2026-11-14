export interface Post {
  id: string
  author: string // trader id, "copyra", "me" or "member"
  authorName?: string
  stored?: boolean
  kind: "text" | "signal" | "poll" | "course" | "announcement"
  text: string
  minutesAgo: number
  likes: number
  comments: number
  reposts: number
  pinned?: boolean
  tags?: string[]
  signalId?: string
  courseSlug?: string
  poll?: { options: string[]; votes: number[] }
  createdAt?: number
}

export const POSTS: Post[] = [
  {
    id: "p1",
    author: "copyra",
    kind: "announcement",
    pinned: true,
    text: "Smart Risk Guard is live for Pro. Set a drawdown limit per trader and Copyra pauses copying automatically when it’s hit. Your rules, enforced 24/7.",
    minutesAgo: 95,
    likes: 2410,
    comments: 318,
    reposts: 402,
    tags: ["Product"],
  },
  {
    id: "p2",
    author: "t1",
    kind: "signal",
    signalId: "s1",
    text: "New swing idea on the majors. Small size, clear stop. Details below.",
    minutesAgo: 22,
    likes: 864,
    comments: 97,
    reposts: 140,
    tags: ["BTC", "Swing"],
  },
  {
    id: "p3",
    author: "t2",
    kind: "text",
    text: "Weekly recap: 7 trades, 5 winners, +6.8% on the book. The two losers were stopped out early, which is the plan working, not failing. Watchlist for next week drops Monday.",
    minutesAgo: 140,
    likes: 1290,
    comments: 156,
    reposts: 88,
    tags: ["Recap"],
  },
  {
    id: "p4",
    author: "copyra",
    kind: "announcement",
    text: "Live AMA with QuantFox on Thursday, 18:00 UTC: “How a rules-based trader decides when not to trade.” Drop your questions in the comments.",
    minutesAgo: 300,
    likes: 980,
    comments: 211,
    reposts: 120,
    tags: ["AMA"],
  },
  {
    id: "p5",
    author: "t5",
    kind: "poll",
    text: "Where do you think ETH closes the month?",
    poll: { options: ["Above current price", "Roughly flat", "Below current price"], votes: [1260, 540, 410] },
    minutesAgo: 380,
    likes: 412,
    comments: 73,
    reposts: 21,
    tags: ["ETH"],
  },
  {
    id: "p6",
    author: "t4",
    kind: "course",
    courseSlug: "market-basics",
    text: "If you’re new here, start with this one. It’s free and it’s the best hour you’ll spend before following anyone, including me.",
    minutesAgo: 520,
    likes: 640,
    comments: 41,
    reposts: 95,
    tags: ["Learning"],
  },
  {
    id: "p7",
    author: "t3",
    kind: "text",
    text: "Model flipped to neutral on SOL. No new longs until the trend filter turns back on. Sitting out is a position too.",
    minutesAgo: 610,
    likes: 702,
    comments: 66,
    reposts: 54,
    tags: ["SOL", "Systematic"],
  },
  {
    id: "p8",
    author: "t9",
    kind: "signal",
    signalId: "s27",
    text: "Earnings setup. Reporting after the close; entry and stop below.",
    minutesAgo: 760,
    likes: 388,
    comments: 45,
    reposts: 31,
    tags: ["Earnings"],
  },
  {
    id: "p9",
    author: "t10",
    kind: "text",
    text: "Breakout traders: the retest is your friend. Of my last 20 breakout signals, 14 retested the level before running. Patience pays the spread.",
    minutesAgo: 900,
    likes: 530,
    comments: 38,
    reposts: 77,
    tags: ["Education"],
  },
  {
    id: "p10",
    author: "copyra",
    kind: "announcement",
    text: "New connections: Bitget and Trading 212 are now supported for read-only verification and Autopilot.",
    minutesAgo: 1600,
    likes: 1120,
    comments: 140,
    reposts: 210,
    tags: ["Integrations"],
  },
]

export const TRENDING = [
  { tag: "BTC", posts: 1840 },
  { tag: "Earnings", posts: 920 },
  { tag: "NVDA", posts: 710 },
  { tag: "RiskGuard", posts: 530 },
  { tag: "SOL", posts: 480 },
]
