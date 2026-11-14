"use client"

import { BadgeCheck, Banknote, Crown, PlusCircle, TrendingUp, Trophy, Users } from "lucide-react"
import Link from "next/link"
import { useMemo } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Panel, PageHeader, StatTiles } from "@/components/app/ui"
import { BrandIcon } from "@/components/brand/brand-icon"
import { AnimatedNumber } from "@/components/motion/primitives"
import { Delta } from "@/components/trading/bits"
import { EquityChart } from "@/components/trading/equity-chart"
import { SignalCard } from "@/components/trading/signal-card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { COURSE_SHARE, creatorMonthlyEarnings, platformById, REVENUE_SHARE } from "@/lib/config"
import { compact, int, maskUser, pct, usd } from "@/lib/format"
import { mulberry32 } from "@/lib/mock/seed"
import { DemoNote } from "@/components/app/demo-note"
import { LiveStats } from "@/components/trading/live-stats"
import { TRADERS, traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]
const PLAN_NAMES = ["Signals", "Autopilot", "Pro"]

export function Studio() {
  const published = useDemo((s) => s.publishedSignals)
  const verified = useDemo((s) => s.traderVerified)
  const traderId = useDemo((s) => s.traderId)
  const ME = traderById(traderId ?? "t1")
  const monthly = creatorMonthlyEarnings(ME.followers)
  const courseIncome = 3410 * 79 * COURSE_SHARE / 12

  const months = useMemo(
    () =>
      MONTHS.map((m, i) => {
        const growth = 0.35 + (0.65 * (i + 1)) / 12
        return { m, subs: Math.round(monthly * growth), courses: Math.round(courseIncome * (0.6 + 0.4 * ((i * 7) % 5) / 4)) }
      }),
    [monthly, courseIncome],
  )

  const subscribers = useMemo(() => {
    const r = mulberry32(99)
    return Array.from({ length: 10 }, (_, i) => ({
      id: i,
      user: Math.floor(r() * 9000) + 1000,
      plan: PLAN_NAMES[Math.floor(r() * 3)],
      since: `${Math.floor(r() * 11) + 1} mo`,
      profit: Math.round((r() - 0.15) * 3200),
      auto: r() > 0.4,
    }))
  }, [])

  const signals = published
  const next = ME.rank === 1 ? null : TRADERS[Math.min(ME.rank, TRADERS.length) - 2] ?? null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Creator Studio"
        title={`Welcome back, ${ME.name.split(" ")[0]}`}
        sub="Your signals, subscribers and earnings in one place."
        actions={
          <Button variant="hero" asChild>
            <Link href="/studio/new-signal" transitionTypes={["nav-forward"]}>
              <PlusCircle /> New signal
            </Link>
          </Button>
        }
      />

      <LiveStats traderId={ME.id} />
      <DemoNote>Earnings, payouts, the subscriber list and the one-year track record below are sample data. Payouts are not processed in the demo version.</DemoNote>

      <StatTiles
        items={[
          { label: "This month’s earnings", icon: Banknote, value: <AnimatedNumber value={monthly + courseIncome} format={(n) => usd(n)} />, sub: <span className="text-mint">+12.4% vs last month</span> },
          { label: "Paying subscribers", icon: Users, value: int(ME.followers), sub: <span className="text-mint">+214 this week</span> },
          { label: "30-day return", icon: TrendingUp, value: <Delta value={ME.roi.d30} className="text-xl md:text-2xl" />, sub: <span className="text-muted-foreground">Verified by Copyra</span> },
          { label: "Leaderboard rank", icon: Trophy, value: <span className="text-brand-light">#{ME.rank}</span>, sub: <span className="text-muted-foreground">Legend tier</span> },
        ]}
      />

      <Tabs defaultValue="overview">
        <TabsList className="mb-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="signals">Signals ({signals.length})</TabsTrigger>
          <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
          <TabsTrigger value="earnings">Earnings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
            <Panel title="Monthly earnings" action={<span className="text-[11px] text-muted-foreground">Subscriptions + courses</span>}>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={months} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="m" tick={{ fill: "#A7A3D1", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `$${compact(v)}`} tick={{ fill: "#A7A3D1", fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.04)" }}
                      contentStyle={{ background: "#0D0F26", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
                      formatter={(v, name) => [usd(Number(v)), name === "subs" ? "Subscriptions" : "Courses"]}
                    />
                    <Bar dataKey="subs" stackId="a" fill="#7338FA" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="courses" stackId="a" fill="#3EE7A6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <div className="space-y-6">
              <Panel
                title={
                  <span className="flex items-center gap-2">
                    <BadgeCheck className="size-4 text-mint" /> Verification
                  </span>
                }
              >
                <p className="text-sm text-muted-foreground">{verified ? "Your track record is verified and public." : "Connect an account to get verified."}</p>
                <div className="mt-3 space-y-2">
                  {ME.platforms.map((id) => {
                    const p = platformById(id)!
                    return (
                      <div key={id} className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2">
                        <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-8 rounded-lg" />
                        <span className="flex-1 text-sm text-white">{p.name}</span>
                        <span className="text-xs text-mint">Synced 4 min ago</span>
                      </div>
                    )
                  })}
                </div>
              </Panel>
              <Panel
                title={
                  <span className="flex items-center gap-2">
                    <Crown className="size-4 text-brand-light" /> Rank and reputation
                  </span>
                }
              >
                <p className="font-display text-3xl font-bold text-brand-light">#{ME.rank}</p>
                <p className="text-sm text-muted-foreground">{next ? `Close the gap to #${next.rank}` : "You’re top of the leaderboard. Keep drawdown low to hold #1."}</p>
                <div className="mt-3 space-y-2 text-xs">
                  {[
                    ["Consistency", 0.92],
                    ["Risk control", 0.81],
                    ["Follower results", 0.88],
                  ].map(([k, v]) => (
                    <div key={k as string}>
                      <div className="flex justify-between text-muted-foreground">
                        <span>{k as string}</span>
                        <span className="text-white">{Math.round((v as number) * 100)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-mint" style={{ width: `${(v as number) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </div>
          <Panel title="Your verified performance">
            <EquityChart equity={ME.equity} height={220} />
          </Panel>
        </TabsContent>

        <TabsContent value="signals">
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {signals.map((s) => (
              <SignalCard key={s.id} signal={s} showTrader={false} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="subscribers">
          <Panel title="Recent subscribers" action={<span className="text-[11px] text-muted-foreground">Anonymized for privacy</span>}>
            <div className="-mx-2 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-[11px] tracking-wider text-muted-foreground uppercase">
                    <th className="px-2 py-2">Subscriber</th>
                    <th className="px-2 py-2">Plan</th>
                    <th className="px-2 py-2">Mode</th>
                    <th className="px-2 py-2">Since</th>
                    <th className="px-2 py-2 text-right">Their profit</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.map((s) => (
                    <tr key={s.id} className="border-t border-white/5">
                      <td className="px-2 py-3 text-white">{maskUser(s.user)}</td>
                      <td className="px-2 py-3 text-muted-foreground">{s.plan}</td>
                      <td className="px-2 py-3 text-muted-foreground">{s.auto ? "Autopilot" : "Manual"}</td>
                      <td className="px-2 py-3 text-muted-foreground">{s.since}</td>
                      <td className={s.profit >= 0 ? "px-2 py-3 text-right font-semibold text-mint" : "px-2 py-3 text-right font-semibold text-loss"}>{usd(s.profit, { sign: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {pct(ME.followersInProfit, { decimals: 0 })} of your followers are in profit. They made {usd(ME.followersProfit, { compact: true })} in the past 12 months.
            </p>
          </Panel>
        </TabsContent>

        <TabsContent value="earnings">
          <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
            <Panel title="Next payout">
              <p className="font-display text-4xl font-bold text-mint">{usd(monthly + courseIncome)}</p>
              <p className="text-sm text-muted-foreground">Scheduled for Dec 1 · bank transfer</p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex justify-between rounded-xl bg-secondary/70 px-3 py-2">
                  <span className="text-muted-foreground">Subscriptions ({Math.round(REVENUE_SHARE * 100)}% share)</span>
                  <span className="text-white">{usd(monthly)}</span>
                </li>
                <li className="flex justify-between rounded-xl bg-secondary/70 px-3 py-2">
                  <span className="text-muted-foreground">Course sales ({Math.round(COURSE_SHARE * 100)}% share)</span>
                  <span className="text-white">{usd(courseIncome)}</span>
                </li>
                <li className="flex justify-between rounded-xl bg-secondary/70 px-3 py-2">
                  <span className="text-muted-foreground">Creator plan</span>
                  <span className="text-white">−$29</span>
                </li>
              </ul>
            </Panel>
            <Panel title="Payout history">
              <ul className="divide-y divide-white/5">
                {months
                  .slice()
                  .reverse()
                  .slice(1, 7)
                  .map((m) => (
                    <li key={m.m} className="flex items-center justify-between py-3 text-sm">
                      <span className="text-white">{m.m} payout</span>
                      <span className="text-xs text-mint">Paid</span>
                      <span className="font-semibold text-white tabular-nums">{usd(m.subs + m.courses - 29)}</span>
                    </li>
                  ))}
              </ul>
            </Panel>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
