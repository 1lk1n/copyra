"use client"

import { Bookmark, Heart, MessageCircle, Pin, PlayCircle, Repeat2 } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { LogoMark } from "@/components/brand/logo"
import { TraderAvatar, UserAvatar } from "@/components/brand/trader-avatar"
import { LevelBadge, Verified } from "@/components/trading/bits"
import { SignalCard } from "@/components/trading/signal-card"
import { ago, compact, pct } from "@/lib/format"
import { courseBySlug } from "@/lib/mock/courses"
import type { Post } from "@/lib/mock/feed"
import { SIGNALS } from "@/lib/mock/signals"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

function Author({ post }: { post: Post }) {
  const user = useDemo((s) => s.user)
  const now = useNow()
  const when = post.createdAt ? ago(Math.max(0, now - post.createdAt) / 1000) : ago(post.minutesAgo * 60)
  if (post.author === "copyra")
    return (
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-navy ring-1 ring-brand/50">
          <LogoMark size={26} />
        </span>
        <div>
          <p className="flex items-center gap-2 font-semibold text-white">
            Copyra <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand-light">OFFICIAL</span>
          </p>
          <p className="text-xs text-muted-foreground">Announcement · {when}</p>
        </div>
      </div>
    )
  if (post.author === "me" || post.author === "member") {
    const name = post.author === "me" ? (user?.name ?? "You") : (post.authorName ?? "Copyra member")
    return (
      <div className="flex items-center gap-3">
        <UserAvatar name={name} size={40} />
        <div>
          <p className="font-semibold text-white">{name}</p>
          <p className="text-xs text-muted-foreground">Member · {when}</p>
        </div>
      </div>
    )
  }
  const t = traderById(post.author)
  return (
    <div className="flex items-center gap-3">
      <Link href={`/discover/${t.slug}`}>
        <TraderAvatar trader={t} size={40} verified />
      </Link>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-white">
          {t.name} <LevelBadge level={t.level} />
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <Verified label="Verified" className="text-[11px]" /> <span className="text-mint">{pct(t.roi.y1, { sign: true, decimals: 0 })} 1Y</span> · {when}
        </p>
      </div>
    </div>
  )
}

function Poll({ post }: { post: Post }) {
  const voted = useDemo((s) => s.votes[post.id])
  const vote = useDemo((s) => s.vote)
  const votes = post.poll!.votes.map((v, i) => v + (voted === i ? 1 : 0))
  const total = votes.reduce((a, b) => a + b, 0)
  return (
    <div className="mt-3 space-y-2">
      {post.poll!.options.map((o, i) => {
        const share = votes[i] / total
        return (
          <button key={o} disabled={voted != null} onClick={() => vote(post.id, i)} className="relative w-full overflow-hidden rounded-xl border border-white/8 px-4 py-2.5 text-left text-sm">
            {voted != null && <motion.span initial={{ width: 0 }} animate={{ width: `${share * 100}%` }} transition={{ duration: 0.6 }} className={cn("absolute inset-y-0 left-0", voted === i ? "bg-brand/30" : "bg-white/5")} />}
            <span className="relative flex justify-between">
              <span className="text-white">{o}</span>
              {voted != null && <span className="font-semibold text-white tabular-nums">{Math.round(share * 100)}%</span>}
            </span>
          </button>
        )
      })}
      <p className="text-xs text-muted-foreground">{compact(total)} votes</p>
    </div>
  )
}

export function PostCard({ post }: { post: Post }) {
  const liked = useDemo((s) => !!s.likes[post.id])
  const saved = useDemo((s) => !!s.saves[post.id])
  const toggleLike = useDemo((s) => s.toggleLike)
  const toggleSave = useDemo((s) => s.toggleSave)
  const live = useDemo((s) => s.signals)
  const signal =
    post.kind === "signal"
      ? (live.find((s) => s.id === post.signalId) ??
        live.find((s) => s.traderId === post.author && s.status === "active") ??
        SIGNALS.find((s) => s.traderId === post.author && s.status === "active") ??
        SIGNALS.find((s) => s.traderId === post.author))
      : undefined
  const course = post.courseSlug ? courseBySlug(post.courseSlug) : undefined

  return (
    <article className={cn("rounded-2xl border bg-card p-5", post.author === "copyra" ? "border-brand/30" : "border-white/8")}>
      <div className="flex items-start justify-between gap-3">
        <Author post={post} />
        {post.pinned && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-brand-light">
            <Pin className="size-3" /> Pinned
          </span>
        )}
      </div>
      <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-white/90">{post.text}</p>
      {signal && <SignalCard signal={signal} showTrader={false} className="mt-3 bg-secondary/40" />}
      {post.poll && <Poll post={post} />}
      {course && (
        <Link href={`/courses/${course.slug}`} className="mt-3 flex items-center gap-3 rounded-xl border border-white/8 bg-secondary/40 p-3 hover:border-brand/40">
          <span className="flex size-14 items-center justify-center rounded-lg" style={{ backgroundImage: `linear-gradient(135deg, ${course.gradient[0]}, ${course.gradient[1]})` }}>
            <PlayCircle className="size-6 text-white" />
          </span>
          <div>
            <p className="font-semibold text-white">{course.title}</p>
            <p className="text-xs text-muted-foreground">
              {course.lessons.length} lessons · {course.level} · {course.price === "free" ? "Free" : course.price === "pro" ? "In Pro" : `$${course.price}`}
            </p>
          </div>
        </Link>
      )}
      {post.tags && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <span key={t} className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-brand-light">
              #{t}
            </span>
          ))}
        </div>
      )}
      <div className="mt-4 flex items-center gap-1 border-t border-white/6 pt-3 text-sm text-muted-foreground">
        <button onClick={() => toggleLike(post.id)} className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-white/5", liked && "text-loss")}>
          <motion.span key={String(liked)} initial={{ scale: liked ? 0.6 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
            <Heart className={cn("size-4", liked && "fill-current")} />
          </motion.span>
          <span className="tabular-nums">{compact(post.likes + (liked ? 1 : 0))}</span>
        </button>
        <button className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-white/5">
          <MessageCircle className="size-4" /> <span className="tabular-nums">{compact(post.comments)}</span>
        </button>
        <button className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 hover:bg-white/5">
          <Repeat2 className="size-4" /> <span className="tabular-nums">{compact(post.reposts)}</span>
        </button>
        <button onClick={() => toggleSave(post.id)} className={cn("ml-auto rounded-lg px-2.5 py-1.5 hover:bg-white/5", saved && "text-mint")} aria-label="Save">
          <Bookmark className={cn("size-4", saved && "fill-current")} />
        </button>
      </div>
    </article>
  )
}
