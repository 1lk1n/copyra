"use client"

import { ArrowLeft, BadgeCheck, CalendarDays, Clock, Gauge, LineChart, ShieldCheck, Signal, Users } from "lucide-react"
import Link from "next/link"
import { BrandIcon } from "@/components/brand/brand-icon"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Morph } from "@/components/motion/page"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives"
import { platformById } from "@/lib/config"
import { useTape } from "@/lib/db/tape"
import { ago, compact, pct, usd } from "@/lib/format"
import { COURSES } from "@/lib/mock/courses"
import { traderBySlug } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"
import { DemoChip, LevelBadge, Verified } from "./bits"
import { CopySimulator } from "./calculators"
import { EquityChart } from "./equity-chart"
import { FollowButton } from "./follow-button"
import { LiveStats } from "./live-stats"
import { Movement } from "./leaderboard"
import { SignalCard } from "./signal-card"

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]

export function TraderProfile({ slug, backHref, backLabel }: { slug: string; backHref: string; backLabel: string }) {
  const t = traderBySlug(slug)!
  const following = useDemo((s) => s.following.some((f) => f.traderId === t.id))
  const all = useDemo((s) => s.signals)
  const signals = all.filter((s) => s.traderId === t.id)
  const active = signals.filter((s) => s.status === "active")
  const closed = signals.filter((s) => s.status === "closed")
  const courses = COURSES.filter((c) => c.author === t.id)
  const anonRows = useTape({ limit: 4, traderId: t.id, kind: "profit" }) ?? []
  const now = useNow()

  return (
    <div className="space-y-6">
      <Link href={backHref} transitionTypes={["nav-back"]} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="size-4" /> {backLabel}
      </Link>

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-white/8 bg-card p-6 md:p-8">
        <div className="pointer-events-none absolute -top-24 -left-10 size-72 rounded-full blur-3xl" style={{ background: `${t.gradient[1]}33` }} />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
          <Morph name={`trader-${t.slug}`}>
            <span className="inline-flex">
              <TraderAvatar trader={t} size={88} verified />
            </span>
          </Morph>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold text-white md:text-4xl">{t.name}</h1>
              <LevelBadge level={t.level} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <Verified label="Verified creator" />
              <span className="flex items-center gap-1.5">
                <span className="font-display font-bold text-brand-light">#{t.rank}</span> on leaderboard <Movement n={t.movement} />
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3.5" /> {compact(t.followers)} followers
              </span>
              <span className="flex items-center gap-1">
                <CalendarDays className="size-3.5" /> Since {t.joined}
              </span>
            </div>
            <p className="mt-3 max-w-2xl text-white/80">{t.bio}</p>
          </div>
          <div className="flex flex-col items-start gap-2 md:items-end">
            <FollowButton traderId={t.id} size="lg" className="min-w-36" />
            {t.seatsLeft && <p className="text-xs text-warn">Only {t.seatsLeft} Autopilot seats left</p>}
          </div>
        </div>

        <Stagger onMount className="relative mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            { label: "1Y return", value: pct(t.roi.y1, { sign: true }), cls: "text-mint", icon: LineChart },
            { label: "Win rate", value: pct(t.winRate, { decimals: 0 }), cls: "text-white", icon: Gauge },
            { label: "Max drawdown", value: `−${pct(t.maxDrawdown)}`, cls: "text-loss", icon: ShieldCheck },
            { label: "Avg hold", value: t.avgHold, cls: "text-white", icon: Clock },
            { label: "Signals / week", value: String(t.signalsPerWeek), cls: "text-white", icon: Signal },
          ].map((s) => (
            <StaggerItem key={s.label} className="rounded-xl bg-secondary px-4 py-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <s.icon className="size-3.5" /> {s.label}
              </p>
              <p className={cn("mt-1 font-display text-xl font-bold tabular-nums", s.cls)}>{s.value}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <div className="relative mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          Risk score <span className="font-semibold text-white">{t.risk}/10</span>
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-linear-to-r from-mint via-warn to-loss" style={{ width: `${t.risk * 10}%` }} />
          </div>
          <DemoChip className="ml-auto" />
        </div>
      </div>

      <LiveStats traderId={t.id} />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Reveal className="rounded-2xl border border-white/8 bg-card p-5">
          <EquityChart equity={t.equity} />
          <div className="mt-5 grid grid-cols-6 gap-1.5 md:grid-cols-12">
            {t.monthly.map((m, i) => (
              <div key={i} className={cn("rounded-lg px-1 py-2 text-center", m >= 0 ? "bg-mint/10" : "bg-loss/10")}>
                <p className="text-[10px] text-muted-foreground">{MONTHS[i]}</p>
                <p className={cn("text-[11px] font-semibold tabular-nums", m >= 0 ? "text-mint" : "text-loss")}>{pct(m, { sign: true, decimals: 0 })}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="space-y-6">
          <Reveal delay={0.05} className="rounded-2xl border border-mint/20 bg-card p-5">
            <p className="flex items-center gap-2 font-semibold text-white">
              <BadgeCheck className="size-4 text-mint" /> Verified track record
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {t.platforms.map((pid) => {
                const p = platformById(pid)!
                return (
                  <li key={pid} className="flex items-center gap-3 rounded-xl bg-secondary px-3 py-2.5">
                    <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-8 rounded-lg" />
                    <div className="flex-1">
                      <p className="font-semibold text-white">{p.name}</p>
                      <p className="text-xs text-muted-foreground">Read-only key · synced 4 min ago</p>
                    </div>
                    <span className="text-xs font-semibold text-mint">Verified</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">{t.trades} trades verified over 12 months. Returns computed by Copyra, not self-reported.</p>
          </Reveal>

          <Reveal delay={0.1} className="rounded-2xl border border-white/8 bg-card p-5">
            <p className="font-semibold text-white">What followers made</p>
            <p className="mt-3 font-display text-3xl font-bold text-mint tabular-nums">{usd(t.followersProfit, { sign: true, compact: true })}</p>
            <p className="text-xs text-muted-foreground">
              Total follower profit, past 12 months · {pct(t.followersInProfit, { decimals: 0 })} of followers in profit · avg {usd(t.avgFollowerGain, { sign: true })}
            </p>
            <p className="mt-4 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Latest live wins on Copyra</p>
            <ul className="mt-2 space-y-2">
              {anonRows.map((w) => (
                <li key={w.id} className="flex items-center justify-between rounded-xl bg-secondary px-3 py-2 text-sm">
                  <span className="text-muted-foreground">{w.maskedUser}</span>
                  <span className="text-xs text-muted-foreground">
                    {w.symbol} · {now ? ago(Math.max(0, now - w.at) / 1000) : ""}
                  </span>
                  <span className="font-semibold text-mint tabular-nums">{usd(w.amount, { sign: true, decimals: true })}</span>
                </li>
              ))}
              {!anonRows.length && <li className="rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground">No closed copies yet. Wins show here when targets are hit.</li>}
            </ul>
          </Reveal>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <h2 className="mb-4 text-xl font-bold text-white">Live signals</h2>
          {!signals.length && <p className="rounded-2xl border border-white/8 bg-card p-5 text-sm text-muted-foreground">No live signals from {t.name} yet.</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((s) => (
              <SignalCard key={s.id} signal={s} showTrader={false} locked={!following} />
            ))}
            {closed.map((s) => (
              <SignalCard key={s.id} signal={s} showTrader={false} />
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="mb-4 text-xl font-bold text-white">Try it</h2>
            <CopySimulator traderId={t.id} />
          </div>
          {courses.length > 0 && (
            <div>
              <h2 className="mb-4 text-xl font-bold text-white">Courses</h2>
              {courses.map((c) => (
                <Link key={c.slug} href={`/courses/${c.slug}`} className="block rounded-2xl border border-white/8 bg-card p-4 transition-colors hover:border-brand/40">
                  <div className="h-24 rounded-xl" style={{ backgroundImage: `linear-gradient(135deg, ${c.gradient[0]}, ${c.gradient[1]})` }} />
                  <p className="mt-3 font-semibold text-white">{c.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.lessons.length} lessons · {c.level} · {c.price === "pro" ? "Included in Pro" : c.price === "free" ? "Free" : `$${c.price}`}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
