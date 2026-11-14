"use client"

import { ArrowLeft, Check, Lock, Pause, Play, Star, Trophy } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Panel } from "@/components/app/ui"
import { LogoMark } from "@/components/brand/logo"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Button } from "@/components/ui/button"
import { compact } from "@/lib/format"
import { courseBySlug } from "@/lib/mock/courses"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"
import { authorName, priceLabel } from "./courses"

const NONE: number[] = []

export function CourseDetail({ slug }: { slug: string }) {
  const c = courseBySlug(slug)!
  const done = useDemo((s) => s.courseProgress[slug] ?? NONE)
  const plan = useDemo((s) => s.plan)
  const owned = useDemo((s) => s.ownedCourses.includes(slug))
  const complete = useDemo((s) => s.completeLesson)
  const buy = useDemo((s) => s.buyCourse)
  const setPlan = useDemo((s) => s.setPlan)
  const access = c.price === "free" || owned || (c.price === "pro" && plan === "pro") || plan === "pro"
  const firstOpen = c.lessons.findIndex((_, i) => !done.includes(i))
  const [current, setCurrent] = useState(Math.max(0, firstOpen))
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const xpPer = Math.round(c.xp / c.lessons.length)
  const finished = done.length === c.lessons.length

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setT((x) => Math.min(1, x + 0.02)), 100)
    return () => clearInterval(id)
  }, [playing])

  const markDone = () => {
    complete(slug, current, xpPer)
    toast.success(`Lesson complete · +${xpPer} XP`)
    setPlaying(false)
    setT(0)
    if (current < c.lessons.length - 1) setCurrent(current + 1)
  }

  const trader = c.author === "copyra" ? null : traderById(c.author)

  return (
    <div className="space-y-6">
      <Link href="/courses" transitionTypes={["nav-back"]} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="size-4" /> Courses
      </Link>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          {/* player */}
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/8" style={{ backgroundImage: `linear-gradient(135deg, ${c.gradient[0]}, ${c.gradient[1]})` }}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.15),transparent_50%)]" />
            <span className="absolute top-3 left-3 z-10 rounded-full bg-navy/70 px-2.5 py-1 text-[10px] font-semibold text-warn">Video playback is not available in the demo version · progress is saved</span>
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              {access ? (
                <>
                  <button onClick={() => setPlaying(!playing)} className="flex size-20 items-center justify-center rounded-full bg-white/15 backdrop-blur transition-transform hover:scale-105" aria-label={playing ? "Pause" : "Play"}>
                    {playing ? <Pause className="size-8 text-white" /> : <Play className="size-8 translate-x-0.5 text-white" />}
                  </button>
                  <p className="mt-4 font-display text-xl font-bold text-white">
                    Lesson {current + 1}: {c.lessons[current].title}
                  </p>
                </>
              ) : (
                <>
                  <Lock className="size-10 text-white" />
                  <p className="mt-3 font-display text-xl font-bold text-white">Unlock this course</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {typeof c.price === "number" && (
                      <Button
                        variant="mint"
                        onClick={() => {
                          buy(slug)
                          toast.success("Course unlocked", { description: `${trader?.name ?? "The author"} receives 85% of this sale.` })
                        }}
                      >
                        Buy for ${c.price}
                      </Button>
                    )}
                    <Button variant="outline" className="bg-navy/40" onClick={() => setPlan("pro")}>
                      Get all courses with Pro
                    </Button>
                  </div>
                </>
              )}
            </div>
            {access && (
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent p-4">
                <div className="h-1 overflow-hidden rounded-full bg-white/20">
                  <div className="h-full bg-mint transition-[width] duration-100" style={{ width: `${t * 100}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs text-white/80">
                  <span>{Math.round(t * c.lessons[current].minutes)}:00</span>
                  <span>{c.lessons[current].minutes}:00</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white md:text-3xl">{c.title}</h1>
              <p className="mt-1 text-muted-foreground">{c.summary}</p>
              <p className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Star className="size-3 fill-warn text-warn" /> {c.rating}
                </span>
                {compact(c.students)} students · {c.level} · {priceLabel(c)}
              </p>
            </div>
            {access && !done.includes(current) && (
              <Button variant="mint" onClick={markDone}>
                <Check /> Mark lesson complete · +{xpPer} XP
              </Button>
            )}
          </div>

          <AnimatePresence>
            {finished && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4 rounded-2xl border border-mint/30 bg-mint/[0.06] p-5">
                <Trophy className="size-8 text-mint" />
                <div>
                  <p className="font-display font-bold text-white">Course complete</p>
                  <p className="text-sm text-muted-foreground">You earned {c.xp} XP. Your certificate is on your profile.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-6">
          <Panel title="Lessons" action={<span className="text-xs text-muted-foreground">{done.length}/{c.lessons.length} done</span>}>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-secondary">
              <motion.div className="h-full rounded-full bg-mint" animate={{ width: `${(done.length / c.lessons.length) * 100}%` }} />
            </div>
            <ol className="space-y-1.5">
              {c.lessons.map((l, i) => {
                const isDone = done.includes(i)
                return (
                  <li key={l.title}>
                    <button
                      disabled={!access}
                      onClick={() => {
                        setCurrent(i)
                        setT(0)
                        setPlaying(false)
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                        current === i ? "bg-brand/15" : "hover:bg-white/[0.04]",
                        !access && "opacity-60",
                      )}
                    >
                      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", isDone ? "bg-mint text-navy" : "bg-secondary text-muted-foreground")}>
                        {isDone ? <Check className="size-3.5" /> : !access ? <Lock className="size-3" /> : i + 1}
                      </span>
                      <span className={cn("flex-1", current === i ? "text-white" : "text-white/80")}>{l.title}</span>
                      <span className="text-xs text-muted-foreground">{l.minutes}m</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </Panel>
          <Panel title="Instructor">
            <div className="flex items-center gap-3">
              {trader ? (
                <TraderAvatar trader={trader} size={44} verified />
              ) : (
                <span className="flex size-11 items-center justify-center rounded-full bg-navy ring-1 ring-brand/50">
                  <LogoMark size={28} />
                </span>
              )}
              <div>
                <p className="font-semibold text-white">{authorName(c)}</p>
                <p className="text-xs text-muted-foreground">{trader ? `${trader.style} trader · #${trader.rank} on leaderboard` : "Official Copyra courses"}</p>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
