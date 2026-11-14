"use client"

import { BarChart3, CalendarClock, ImageIcon, TrendingUp } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { supabase } from "@/lib/supabase/client"
import type { Post } from "@/lib/mock/feed"
import { Panel, PageHeader } from "@/components/app/ui"
import { UserAvatar } from "@/components/brand/trader-avatar"
import { PostCard } from "@/components/feed/post-card"
import { MiniTraderRow } from "@/components/trading/live"
import { FollowButton } from "@/components/trading/follow-button"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { POSTS, TRENDING } from "@/lib/mock/feed"
import { TRADERS } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

const TABS = [
  { id: "all", label: "For you" },
  { id: "following", label: "Following" },
  { id: "official", label: "Official" },
] as const

/** Posts people wrote on the live site (stored in the database), newest first, with real like counts. */
function useStoredPosts() {
  const uid = useDemo((s) => s.uid)
  const traderId = useDemo((s) => s.traderId)
  const [posts, setPosts] = useState<Post[]>([])
  useEffect(() => {
    let alive = true
    const sb = supabase()
    const load = async () => {
      const [{ data }, { data: counts }] = await Promise.all([
        sb.from("posts").select("*").order("created_at", { ascending: false }).limit(50),
        sb.rpc("reaction_counts"),
      ])
      if (!alive || !data) return
      const likes = new Map<string, number>()
      for (const c of (counts ?? []) as { post_id: string; kind: string; n: number }[]) if (c.kind === "like") likes.set(c.post_id, Number(c.n))
      setPosts(
        data.map((r) => ({
          id: r.id,
          author: r.trader_id ?? (r.user_id === uid ? "me" : "member"),
          authorName: r.author_name,
          kind: r.kind === "signal" ? "signal" : "text",
          text: r.body,
          signalId: r.signal_id ?? undefined,
          tags: r.tags ?? [],
          minutesAgo: 0,
          createdAt: Date.parse(r.created_at),
          likes: likes.get(r.id) ?? 0,
          comments: 0,
          reposts: 0,
          stored: true,
        })),
      )
    }
    void load()
    const ch = sb
      .channel(`posts-${Math.random().toString(36).slice(2, 7)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, () => void load())
      .subscribe()
    return () => {
      alive = false
      void sb.removeChannel(ch)
    }
  }, [uid, traderId])
  return posts
}

export function Feed() {
  const user = useDemo((s) => s.user)!
  const mine = useDemo((s) => s.posts)
  const following = useDemo((s) => s.following)
  const addPost = useDemo((s) => s.addPost)
  const addXp = useDemo((s) => s.addXp)
  const traderIdMe = useDemo((s) => s.traderId)
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all")
  const [text, setText] = useState("")

  const stored = useStoredPosts()
  const all = [...mine.filter((m) => !stored.some((s) => s.text === m.text && s.author === m.author)), ...stored, ...POSTS]
  const pinned = all.filter((p) => p.pinned)
  const rest = all.filter((p) => !p.pinned)
  const ids = new Set(following.map((f) => f.traderId))
  const list =
    tab === "official"
      ? all.filter((p) => p.author === "copyra")
      : tab === "following"
        ? rest.filter((p) => ids.has(p.author) || p.author === "me" || (!!traderIdMe && p.author === traderIdMe))
        : [...pinned, ...rest]

  const post = () => {
    if (!text.trim()) return
    addPost({
      id: `me-${Date.now()}`,
      author: (user.role === "trader" && traderIdMe) || "me",
      kind: "text",
      text,
      minutesAgo: 0,
      likes: 0,
      comments: 0,
      reposts: 0,
      createdAt: Date.now(),
    })
    addXp(10)
    setText("")
    toast.success("Posted", { description: "+10 XP" })
  }

  return (
    <div>
      <PageHeader title="Feed" sub="Ideas, recaps and announcements from traders with a verified record." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-white/8 bg-card p-4">
            <div className="flex gap-3">
              <UserAvatar name={user.name} size={40} />
              <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share an idea, a question or a recap…" rows={2} className="min-h-0 resize-none border-0 bg-transparent p-0 text-[15px] shadow-none focus-visible:ring-0 dark:bg-transparent" />
            </div>
            <div className="mt-3 flex items-center gap-1 border-t border-white/6 pt-3 text-muted-foreground">
              <button className="rounded-lg p-2 hover:bg-white/5" aria-label="Add image">
                <ImageIcon className="size-4" />
              </button>
              <button className="rounded-lg p-2 hover:bg-white/5" aria-label="Add poll">
                <BarChart3 className="size-4" />
              </button>
              <Button size="sm" className="ml-auto" onClick={post} disabled={!text.trim()}>
                Post
              </Button>
            </div>
          </div>

          <div className="flex gap-1 rounded-xl border border-white/8 bg-white/[0.02] p-1">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className={cn("relative flex-1 rounded-lg py-2 text-sm font-semibold", tab === t.id ? "text-white" : "text-muted-foreground")}>
                {tab === t.id && <motion.span layoutId="feed-tab" className="absolute inset-0 rounded-lg bg-white/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((p) => (
              <motion.div key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                <PostCard post={p} />
              </motion.div>
            ))}
          </AnimatePresence>
          {!list.length && <p className="py-10 text-center text-muted-foreground">Nothing here yet.</p>}
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Panel title="Trending">
            <ul className="space-y-2">
              {TRENDING.map((t, i) => (
                <li key={t.tag} className="flex items-center gap-3 text-sm">
                  <span className="w-4 text-muted-foreground">{i + 1}</span>
                  <span className="flex-1 font-semibold text-white">#{t.tag}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <TrendingUp className="size-3 text-mint" /> {t.posts} posts
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Top traders">
            <div className="space-y-3">
              {TRADERS.slice(0, 4).map((t) => (
                <MiniTraderRow key={t.id} traderId={t.id} right={<FollowButton traderId={t.id} size="sm" className="min-w-0 px-3" />} />
              ))}
            </div>
          </Panel>
          <div className="rounded-2xl border border-brand/40 bg-linear-to-br from-brand-deep/50 to-card p-5">
            <p className="flex items-center gap-2 text-xs font-semibold text-brand-light uppercase">
              <CalendarClock className="size-4" /> Live AMA · Thursday 18:00 UTC
            </p>
            <p className="mt-2 font-display font-bold text-white">QuantFox: when not to trade</p>
            <p className="mt-1 text-sm text-muted-foreground">How a rules-based trader decides to sit out.</p>
            <Button size="sm" variant="outline" className="mt-4" onClick={() => toast.success("Reminder set", { description: "We’ll ping you on Telegram 15 minutes before." })}>
              Remind me
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
