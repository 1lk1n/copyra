"use client"

import { Coins, GraduationCap, Users } from "lucide-react"
import { useState } from "react"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { AnimatedNumber } from "@/components/motion/primitives"
import { Slider } from "@/components/ui/slider"
import { COURSE_SHARE, CREATOR_PLAN, REVENUE_SHARE, creatorMonthlyEarnings } from "@/lib/config"
import { int, pct, usd } from "@/lib/format"
import { PERIODS, TRADERS, type Period } from "@/lib/mock/traders"
import { cn } from "@/lib/utils"
import { Sparkline, sample } from "./bits"
import { PeriodTabs } from "./equity-chart"

export function CopySimulator({ traderId, className }: { traderId?: string; className?: string }) {
  const [id, setId] = useState(traderId ?? TRADERS[0].id)
  const [amount, setAmount] = useState(1000)
  const [period, setPeriod] = useState<Period>("y1")
  const t = TRADERS.find((x) => x.id === id)!
  const days = PERIODS.find((p) => p.id === period)!.days
  const ret = t.roi[period]
  const value = amount * (1 + ret)
  const series = t.equity.slice(-days)

  return (
    <div className={cn("flex flex-col rounded-2xl border border-white/8 bg-card p-6", className)}>
      {!traderId && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {TRADERS.slice(0, 6).map((x) => (
            <button
              key={x.id}
              onClick={() => setId(x.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs font-semibold transition-colors",
                id === x.id ? "border-brand bg-brand/15 text-white" : "border-white/10 text-muted-foreground hover:text-white",
              )}
            >
              <TraderAvatar trader={x} size={22} />
              {x.name}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">If you had copied {t.name.split(" ")[0]} with</p>
        <PeriodTabs value={period} onChange={setPeriod} />
      </div>
      <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">{usd(amount)}</p>
      <Slider className="mt-4" min={100} max={10000} step={100} value={[amount]} onValueChange={(v) => setAmount(v[0])} aria-label="Amount to copy" />
      <div className="min-h-6 flex-1" />
      <div className="grid items-end gap-4 rounded-xl bg-secondary p-4 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="text-xs text-muted-foreground">Value today ({PERIODS.find((p) => p.id === period)!.label} ago → now)</p>
          <AnimatedNumber value={value} format={(n) => usd(n)} className="font-display text-4xl font-bold text-white" />
          <p className={cn("mt-1 text-sm font-semibold tabular-nums", ret >= 0 ? "text-mint" : "text-loss")}>
            <AnimatedNumber value={value - amount} format={(n) => usd(n, { sign: true })} /> ({pct(ret, { sign: true })})
          </p>
        </div>
        <Sparkline data={sample(series, 48)} width={180} height={64} />
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Based on the trader’s verified history, before plan fees. Past performance doesn’t guarantee future results.</p>
    </div>
  )
}

export function EarningsCalculator({ className }: { className?: string }) {
  const [followers, setFollowers] = useState(800)
  const [courses, setCourses] = useState(30)
  const subs = creatorMonthlyEarnings(followers)
  const courseIncome = courses * 59 * COURSE_SHARE
  const net = subs + courseIncome - CREATOR_PLAN.price

  return (
    <div className={cn("flex flex-col rounded-2xl border border-white/8 bg-card p-6", className)}>
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Users className="size-4 text-brand-light" /> Paying followers
            </span>
            <span className="font-semibold text-white tabular-nums">{int(followers)}</span>
          </div>
          <Slider className="mt-3" min={50} max={5000} step={50} value={[followers]} onValueChange={(v) => setFollowers(v[0])} aria-label="Paying followers" />
        </div>
        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <GraduationCap className="size-4 text-brand-light" /> Course sales per month ($59 course)
            </span>
            <span className="font-semibold text-white tabular-nums">{courses}</span>
          </div>
          <Slider className="mt-3" min={0} max={200} step={5} value={[courses]} onValueChange={(v) => setCourses(v[0])} aria-label="Course sales" />
        </div>
      </div>
      <div className="min-h-6 flex-1" />
      <div className="rounded-xl bg-secondary p-4">
        <p className="text-xs text-muted-foreground">Your estimated monthly earnings</p>
        <AnimatedNumber value={net} format={(n) => usd(n)} className="font-display text-4xl font-bold text-mint" />
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div>
            <p className="text-muted-foreground">Subscriptions</p>
            <p className="font-semibold text-white tabular-nums">{usd(subs)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Courses</p>
            <p className="font-semibold text-white tabular-nums">{usd(courseIncome)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Creator plan</p>
            <p className="font-semibold text-white tabular-nums">−{usd(CREATOR_PLAN.price)}</p>
            <p className="text-[10px] text-mint">$0 for the first {CREATOR_PLAN.freeSeats} sellers</p>
          </div>
        </div>
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground">
        <Coins className="mt-px size-3 shrink-0" />
        Illustrative: {Math.round(REVENUE_SHARE * 100)}% of the subscription revenue your followers generate (they follow 2.5 traders on average) plus {Math.round(COURSE_SHARE * 100)}% of course sales.
      </p>
    </div>
  )
}
