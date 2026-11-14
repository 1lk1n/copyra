"use client"

import { Clock, PlayCircle, Star, Users } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { PageHeader } from "@/components/app/ui"
import { Stagger, StaggerItem } from "@/components/motion/primitives"
import { compact } from "@/lib/format"
import { COURSES, courseMinutes, type Course } from "@/lib/mock/courses"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

export const authorName = (c: Course) => (c.author === "copyra" ? "Copyra Academy" : traderById(c.author).name)
export const priceLabel = (c: Course) => (c.price === "free" ? "Free" : c.price === "pro" ? "Included in Pro" : `$${c.price}`)

function CourseCard({ c }: { c: Course }) {
  const done = useDemo((s) => s.courseProgress[c.slug]?.length ?? 0)
  const progress = done / c.lessons.length
  return (
    <Link href={`/courses/${c.slug}`} transitionTypes={["nav-forward"]} className="group block overflow-hidden rounded-2xl border border-white/8 bg-card transition-all hover:-translate-y-1 hover:border-brand/40 hover:shadow-glow">
      <div className="relative flex h-36 items-center justify-center" style={{ backgroundImage: `linear-gradient(135deg, ${c.gradient[0]}, ${c.gradient[1]})` }}>
        <PlayCircle className="size-12 text-white/90 transition-transform duration-300 group-hover:scale-110" />
        <span className={cn("absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold", c.price === "free" ? "bg-mint text-navy" : "bg-navy/70 text-white backdrop-blur")}>{priceLabel(c)}</span>
        <span className="absolute top-3 left-3 rounded-full bg-navy/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{c.level}</span>
      </div>
      <div className="p-4">
        <p className="font-display font-bold text-white">{c.title}</p>
        <p className="text-xs text-muted-foreground">{authorName(c)}</p>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{c.summary}</p>
        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="size-3 fill-warn text-warn" /> {c.rating}
          </span>
          <span className="flex items-center gap-1">
            <Users className="size-3" /> {compact(c.students)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="size-3" /> {courseMinutes(c)} min
          </span>
          <span className="ml-auto text-mint">+{c.xp} XP</span>
        </div>
        {done > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>
                {done} of {c.lessons.length} lessons
              </span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-mint" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        )}
      </div>
    </Link>
  )
}

export function Courses() {
  const progress = useDemo((s) => s.courseProgress)
  const [filter, setFilter] = useState<"all" | "copyra" | "traders">("all")
  const list = COURSES.filter((c) => filter === "all" || (filter === "copyra" ? c.author === "copyra" : c.author !== "copyra"))
  const inProgress = COURSES.filter((c) => (progress[c.slug]?.length ?? 0) > 0 && progress[c.slug].length < c.lessons.length)

  return (
    <div className="space-y-8">
      <PageHeader title="Courses" sub="Learn from Copyra Academy and the traders you follow. Earn XP as you go." />
      {inProgress.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold text-white">Continue learning</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {inProgress.map((c) => (
              <CourseCard key={c.slug} c={c} />
            ))}
          </div>
        </section>
      )}
      <section>
        <div className="mb-4 flex gap-1.5">
          {(
            [
              ["all", "All courses"],
              ["copyra", "By Copyra"],
              ["traders", "By traders"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} onClick={() => setFilter(id)} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-semibold", filter === id ? "border-brand bg-brand/15 text-white" : "border-white/10 text-muted-foreground hover:text-white")}>
              {label}
            </button>
          ))}
        </div>
        <Stagger onMount key={filter} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" gap={0.05}>
          {list.map((c) => (
            <StaggerItem key={c.slug}>
              <CourseCard c={c} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  )
}
