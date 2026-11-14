"use client"

import { ArrowDown, ArrowUp, Crown, Minus, Users } from "lucide-react"
import { LayoutGroup, motion } from "motion/react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Morph } from "@/components/motion/page"
import { compact, pct, usd } from "@/lib/format"
import { PERIODS, TRADERS, type Period, type Trader } from "@/lib/mock/traders"
import { cn } from "@/lib/utils"
import { Delta, LevelBadge, Sparkline, sample } from "./bits"
import { PeriodTabs } from "./equity-chart"
import { FollowButton } from "./follow-button"

type MarketFilter = "all" | "crypto" | "stocks"
type SortKey = "roi" | "followersProfit" | "winRate" | "drawdown"

const SORTS: { id: SortKey; label: string }[] = [
  { id: "roi", label: "Return" },
  { id: "followersProfit", label: "Followers’ profit" },
  { id: "winRate", label: "Win rate" },
  { id: "drawdown", label: "Lowest drawdown" },
]

function Pills<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl border border-white/8 bg-white/[0.02] p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "relative rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
            value === o.id ? "text-white" : "text-muted-foreground hover:text-white",
          )}
        >
          {value === o.id && (
            <motion.span layoutId={`pill-${options.map((x) => x.id).join("")}`} className="absolute inset-0 rounded-lg bg-white/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Movement({ n }: { n: number }) {
  if (n === 0) return <Minus className="size-3 text-muted-foreground" />
  return (
    <span className={cn("flex items-center text-[10px] font-semibold", n > 0 ? "text-mint" : "text-loss")}>
      {n > 0 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
      {Math.abs(n)}
    </span>
  )
}

export function LeaderboardTable({
  linkBase = "/traders",
  limit,
  controls = true,
  className,
  morph = true,
  dense = false,
}: {
  linkBase?: string
  limit?: number
  controls?: boolean
  className?: string
  morph?: boolean
  dense?: boolean
}) {
  const lg = (cls: string) => (dense ? "" : cls)
  const [market, setMarket] = useState<MarketFilter>("all")
  const [period, setPeriod] = useState<Period>("d90")
  const [sort, setSort] = useState<SortKey>("roi")
  const days = PERIODS.find((p) => p.id === period)!.days

  const rows = useMemo(() => {
    const list = TRADERS.filter((t) => market === "all" || t.markets.includes(market))
    const key = (t: Trader) =>
      sort === "roi" ? t.roi[period] : sort === "followersProfit" ? t.followersProfit : sort === "winRate" ? t.winRate : -t.maxDrawdown
    return [...list].sort((a, b) => key(b) - key(a)).slice(0, limit ?? list.length)
  }, [market, period, sort, limit])

  return (
    <div className={className}>
      {controls && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Pills
            value={market}
            onChange={setMarket}
            options={[
              { id: "all", label: "All" },
              { id: "crypto", label: "Crypto" },
              { id: "stocks", label: "Stocks" },
            ]}
          />
          <PeriodTabs value={period} onChange={setPeriod} />
          <div className="ml-auto">
            <Pills value={sort} onChange={setSort} options={SORTS} />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden rounded-2xl border border-white/8 bg-card">
        <div className={cn("hidden grid-cols-[56px_minmax(0,2.2fr)_1fr_1fr_1fr_1.3fr_110px_120px] items-center gap-3 border-b border-white/6 px-4 py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase", lg("lg:grid"))}>
          <span>Rank</span>
          <span>Trader</span>
          <span className="text-right">Return {PERIODS.find((p) => p.id === period)!.label}</span>
          <span className="text-right">Win rate</span>
          <span className="text-right">Max DD</span>
          <span className="text-right">Followers’ profit</span>
          <span className="text-center">Trend</span>
          <span />
        </div>
        <LayoutGroup>
          <ul>
            {rows.map((t, i) => (
              <motion.li
                layout
                key={t.id}
                transition={{ type: "spring", stiffness: 300, damping: 34 }}
                className="border-b border-white/5 last:border-0"
              >
                <Link
                  href={`${linkBase}/${t.slug}`}
                  transitionTypes={["nav-forward"]}
                  className={cn(
                    "grid items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03]",
                    dense ? "grid-cols-[44px_minmax(0,1fr)_auto_auto]" : "grid-cols-[40px_minmax(0,1fr)_auto] lg:grid-cols-[56px_minmax(0,2.2fr)_1fr_1fr_1fr_1.3fr_110px_120px]",
                  )}
                >
                  <div className="flex flex-col items-start gap-0.5">
                    <span className={cn("font-display text-lg font-bold tabular-nums", i < 3 ? "text-brand-light" : "text-white/70")}>
                      {i === 0 ? <Crown className="mb-0.5 inline size-4" /> : null}#{i + 1}
                    </span>
                    <Movement n={t.movement} />
                  </div>
                  <div className="flex min-w-0 items-center gap-3">
                    {morph ? (
                      <Morph name={`trader-${t.slug}`}>
                        <span className="inline-flex">
                          <TraderAvatar trader={t} size={40} verified />
                        </span>
                      </Morph>
                    ) : (
                      <TraderAvatar trader={t} size={40} verified />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold text-white">{t.name}</p>
                        <LevelBadge level={t.level} className="hidden sm:inline-flex" />
                      </div>
                      <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        {t.style} · {t.markets.map((m) => (m === "crypto" ? "Crypto" : "Stocks")).join(" & ")} ·
                        <Users className="size-3" /> {compact(t.followers)}
                      </p>
                    </div>
                  </div>
                  <div className={cn("text-right", dense && "order-last")}>
                    <Delta value={t.roi[period]} className="justify-end text-sm" />
                    <p className={cn("text-[11px] text-muted-foreground", lg("lg:hidden"))}>{usd(t.followersProfit, { compact: true })} to followers</p>
                  </div>
                  <span className={cn("hidden text-right text-sm text-white tabular-nums", lg("lg:block"))}>{pct(t.winRate, { decimals: 0 })}</span>
                  <span className={cn("hidden text-right text-sm text-loss/90 tabular-nums", lg("lg:block"))}>−{pct(t.maxDrawdown, { decimals: 1 })}</span>
                  <div className={cn("hidden text-right", lg("lg:block"))}>
                    <p className="text-sm font-semibold text-mint tabular-nums">{usd(t.followersProfit, { sign: true, compact: true })}</p>
                    <p className="text-[11px] text-muted-foreground">{pct(t.followersInProfit, { decimals: 0 })} of followers in profit</p>
                  </div>
                  <div className={cn("hidden justify-center", dense ? "sm:flex" : "lg:flex")}>
                    <Sparkline data={sample(t.equity.slice(-days), 36)} width={96} height={30} />
                  </div>
                  <div className={cn("hidden justify-end", lg("lg:flex"))}>
                    <FollowButton traderId={t.id} size="sm" className="min-w-24" />
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        </LayoutGroup>
      </div>
    </div>
  )
}

export function Podium({ linkBase = "/traders" }: { linkBase?: string }) {
  const top = TRADERS.slice(0, 3)
  const order = [top[1], top[0], top[2]]
  const heights = ["md:mt-10", "md:mt-0", "md:mt-16"]
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {order.map((t, i) => {
        const rank = t.rank
        return (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className={cn(heights[i], rank === 1 ? "order-first md:order-none" : "")}
          >
            <Link
              href={`${linkBase}/${t.slug}`}
              transitionTypes={["nav-forward"]}
              className={cn(
                "group relative block overflow-hidden rounded-2xl border bg-card p-5 transition-all hover:-translate-y-1",
                rank === 1 ? "border-brand/50 shadow-glow" : "border-white/8 hover:border-brand/30",
              )}
            >
              {rank === 1 && <div className="pointer-events-none absolute -top-20 left-1/2 size-48 -translate-x-1/2 rounded-full bg-brand/30 blur-3xl" />}
              <div className="relative flex items-center gap-3">
                <span className="font-display text-3xl font-bold text-brand-light">#{rank}</span>
                <TraderAvatar trader={t} size={48} verified />
                <div className="min-w-0">
                  <p className="truncate font-display font-bold text-white">{t.name}</p>
                  <LevelBadge level={t.level} />
                </div>
              </div>
              <div className="relative mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-secondary px-2 py-2.5 text-center">
                  <p className="text-[10px] text-muted-foreground uppercase">1Y return</p>
                  <p className="text-sm font-bold text-mint tabular-nums">{pct(t.roi.y1, { sign: true, decimals: 0 })}</p>
                </div>
                <div className="rounded-xl bg-secondary px-2 py-2.5 text-center">
                  <p className="text-[10px] text-muted-foreground uppercase">Win rate</p>
                  <p className="text-sm font-bold text-white tabular-nums">{pct(t.winRate, { decimals: 0 })}</p>
                </div>
                <div className="rounded-xl bg-secondary px-2 py-2.5 text-center">
                  <p className="text-[10px] text-muted-foreground uppercase">Followers</p>
                  <p className="text-sm font-bold text-white tabular-nums">{compact(t.followers)}</p>
                </div>
              </div>
              <p className="relative mt-4 text-xs text-muted-foreground">
                Followers made <span className="font-semibold text-mint">{usd(t.followersProfit, { compact: true })}</span> in the past year
              </p>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}
