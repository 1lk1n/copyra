"use client"

import { BadgeCheck, Bell, Bot, Coins, Link2, Megaphone, Search, UserCheck } from "lucide-react"
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react"
import { useRef, useState } from "react"
import { EASE } from "@/components/motion/primitives"
import { cn } from "@/lib/utils"

const FLOWS = {
  follower: [
    { icon: UserCheck, title: "Create your account", text: "Sign up and verify your identity in about two minutes." },
    { icon: Link2, title: "Fund or connect", text: "Deposit, or connect the exchange or broker you already use. We never get withdrawal access." },
    { icon: Search, title: "Pick traders to follow", text: "Compare verified track records, drawdowns and what their followers actually made." },
    { icon: Bell, title: "Get signals, or go Autopilot", text: "Receive every move on Telegram and Gmail and act in one tap, or let Autopilot copy trades within your limits." },
  ],
  trader: [
    { icon: Link2, title: "Connect your accounts", text: "Link your exchange or broker with read-only access. Your history becomes your proof." },
    { icon: BadgeCheck, title: "Get verified", text: "We verify your real results and rank you on the public leaderboard." },
    { icon: Megaphone, title: "Publish signals and courses", text: "Post entries, targets and stops in seconds. Followers receive them instantly or copy them automatically." },
    { icon: Coins, title: "Get paid monthly", text: "Earn 70% of the subscription revenue your followers bring, plus 85% of your course sales." },
  ],
}

export function HowItWorks() {
  const [role, setRole] = useState<"follower" | "trader">("follower")
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  const steps = FLOWS[role]

  return (
    <div ref={ref}>
      <div className="mb-12 flex justify-center">
        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {(["follower", "trader"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={cn("relative rounded-full px-5 py-2 text-sm font-semibold transition-colors", role === r ? "text-white" : "text-muted-foreground")}
            >
              {role === r && <motion.span layoutId="how-pill" className="absolute inset-0 rounded-full bg-brand" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <span className="relative flex items-center gap-2">
                {r === "follower" ? <Bot className="size-4" /> : <Megaphone className="size-4" />}
                {r === "follower" ? "I want to follow" : "I want to sell signals"}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative mx-auto max-w-3xl">
        <div className="absolute top-2 bottom-2 left-[27px] w-px bg-white/8 md:left-1/2" />
        <motion.div style={{ scaleY: fill }} className="absolute top-2 bottom-2 left-[27px] w-px origin-top bg-linear-to-b from-brand-light to-mint md:left-1/2" />
        <AnimatePresence mode="wait">
          <motion.ol key={role} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="space-y-10">
            {steps.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, margin: "-15% 0px" }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.05 * i }}
                className="relative min-h-14 pl-20 md:pl-0"
              >
                <div className="absolute top-0 left-0 z-10 flex size-14 items-center justify-center rounded-2xl border border-brand/40 bg-navy shadow-glow md:left-1/2 md:-translate-x-1/2">
                  <s.icon className="size-6 text-brand-light" />
                </div>
                <div className={cn("md:w-1/2", i % 2 ? "md:ml-auto md:pl-16" : "md:pr-16 md:text-right")}>
                  <p className="eyebrow text-mint">Step {i + 1}</p>
                  <h3 className="mt-2 text-xl font-bold text-white">{s.title}</h3>
                  <p className="mt-2 text-muted-foreground">{s.text}</p>
                </div>
              </motion.li>
            ))}
          </motion.ol>
        </AnimatePresence>
      </div>
    </div>
  )
}
