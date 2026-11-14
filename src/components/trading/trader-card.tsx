"use client"

import { Users } from "lucide-react"
import Link from "next/link"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { compact, pct, usd } from "@/lib/format"
import type { Trader } from "@/lib/mock/traders"
import { LevelBadge, Sparkline, sample } from "./bits"
import { FollowButton } from "./follow-button"

export function TraderCard({ trader: t, linkBase = "/discover" }: { trader: Trader; linkBase?: string }) {
  return (
    <Link
      href={`${linkBase}/${t.slug}`}
      transitionTypes={["nav-forward"]}
      className="group block rounded-2xl border border-white/8 bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-glow"
    >
      <div className="flex items-center gap-3">
        <TraderAvatar trader={t} size={44} verified />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-white">{t.name}</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <LevelBadge level={t.level} />
            <span className="text-[11px] text-muted-foreground">#{t.rank}</span>
          </div>
        </div>
        <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-navy tabular-nums">{pct(t.roi.y1, { sign: true, decimals: 0 })}</span>
      </div>
      <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">{t.bio}</p>
      <Sparkline data={sample(t.equity, 50)} width={280} height={56} className="mt-3 h-14 w-full" />
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-secondary py-2">
          <p className="text-[10px] text-muted-foreground uppercase">Win rate</p>
          <p className="text-sm font-semibold text-white">{pct(t.winRate, { decimals: 0 })}</p>
        </div>
        <div className="rounded-lg bg-secondary py-2">
          <p className="text-[10px] text-muted-foreground uppercase">Max DD</p>
          <p className="text-sm font-semibold text-loss">−{pct(t.maxDrawdown, { decimals: 0 })}</p>
        </div>
        <div className="rounded-lg bg-secondary py-2">
          <p className="text-[10px] text-muted-foreground uppercase">Risk</p>
          <p className="text-sm font-semibold text-white">{t.risk}/10</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          <p className="flex items-center gap-1">
            <Users className="size-3" /> {compact(t.followers)} followers
          </p>
          <p className="text-mint">{usd(t.followersProfit, { compact: true })} made by followers</p>
        </div>
        <FollowButton traderId={t.id} size="sm" />
      </div>
    </Link>
  )
}
