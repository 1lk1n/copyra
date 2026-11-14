"use client"

import { ArrowRight, Bot, LockKeyhole, ShieldCheck, Zap } from "lucide-react"
import { motion, useTransform } from "motion/react"
import Link from "next/link"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { EASE, useMouseParallax } from "@/components/motion/primitives"
import { DemoChip } from "@/components/trading/bits"
import { PhoneNotification } from "@/components/trading/notification"
import { SignalCard } from "@/components/trading/signal-card"
import { Button } from "@/components/ui/button"
import { pct } from "@/lib/format"
import { SIGNALS } from "@/lib/mock/signals"
import { TRADERS, traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"

const FALLBACK_SIGNAL = SIGNALS.find((s) => s.traderId === "t1" && s.status === "active" && s.market === "crypto") ?? SIGNALS[0]
const ALEX = TRADERS[0]

function curvePath(data: number[], w: number, h: number) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  return data
    .map((v, i) => `${i ? "L" : "M"}${((i / (data.length - 1)) * w).toFixed(1)},${(h - 4 - ((v - min) / (max - min)) * (h - 8)).toFixed(1)}`)
    .join(" ")
}
const CURVE = curvePath(
  ALEX.equity.filter((_, i) => i % 6 === 0),
  260,
  90,
)

const word = {
  hidden: { opacity: 0, y: 30, filter: "blur(8px)" },
  show: (i: number) => ({ opacity: 1, y: 0, filter: "blur(0px)", transition: { delay: 0.15 + i * 0.08, duration: 0.7, ease: EASE } }),
}

export function Hero() {
  // newest live signal from the database once loaded; the sample card shows until then
  const live = useDemo((s) => s.signals)
  const HERO_SIGNAL = live.find((s) => s.status === "active") ?? FALLBACK_SIGNAL
  const SIG_TRADER = traderById(HERO_SIGNAL.traderId)
  const { x, y } = useMouseParallax(18)
  const x2 = useTransform(x, (v) => v * -1.4)
  const y2 = useTransform(y, (v) => v * -1.4)
  const x3 = useTransform(x, (v) => v * 0.6)

  const line1 = ["Follow", "the", "Moves"]
  const line2 = ["That", "Matter."]

  return (
    <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pt-32 pb-16 md:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-40">
      <div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-3 pl-1 text-xs text-white/80"
        >
          <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-navy">NEW</span>
          Autopilot copy-trading for crypto and stocks
        </motion.div>
        <h1 className="text-[2.75rem] leading-[1.02] font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
          <span className="block">
            {line1.map((w, i) => (
              <motion.span key={w} custom={i} variants={word} initial="hidden" animate="show" className="mr-[0.22em] inline-block">
                {w}
              </motion.span>
            ))}
          </span>
          <span className="block">
            {line2.map((w, i) => (
              <motion.span key={w} custom={i + 3} variants={word} initial="hidden" animate="show" className="text-gradient mr-[0.22em] inline-block pb-1">
                {w}
              </motion.span>
            ))}
          </span>
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.7, ease: EASE }}
          className="mt-6 max-w-xl text-lg text-muted-foreground"
        >
          Subscribe to verified traders. Get their signals on Telegram and Gmail, or let Autopilot copy every trade for you. Experts get paid for what they know.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75, duration: 0.7, ease: EASE }}
          className="mt-8 flex flex-wrap gap-3"
        >
          <Button size="lg" variant="hero" asChild>
            <Link href="/register">
              Start following <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/register?role=trader">Sell your signals</Link>
          </Button>
        </motion.div>
        <motion.ul
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground"
        >
          <li className="flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-mint" /> Verified track records
          </li>
          <li className="flex items-center gap-1.5">
            <LockKeyhole className="size-4 text-mint" /> Your money stays in your account
          </li>
          <li className="flex items-center gap-1.5">
            <Zap className="size-4 text-mint" /> Cancel anytime
          </li>
        </motion.ul>
      </div>

      {/* Floating product composition */}
      <div className="relative mx-auto h-[480px] w-full max-w-[460px] sm:h-[520px]">
        <div className="absolute inset-10 rounded-full bg-brand/25 blur-[90px]" />

        <motion.div style={{ x: x2, y: y2 }} className="absolute top-0 right-0 w-[78%]">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8, ease: EASE }}
            className="glass rounded-2xl border border-white/10 p-4"
          >
            <div className="flex items-center gap-2.5">
              <TraderAvatar trader={ALEX} size={30} verified />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">{ALEX.name}</p>
                <p className="text-[11px] text-mint">Verified creator · #1</p>
              </div>
              <span className="ml-auto rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-navy tabular-nums">{pct(ALEX.roi.y1, { sign: true })}</span>
            </div>
            <svg viewBox="0 0 260 90" className="mt-3 h-24 w-full">
              <defs>
                <linearGradient id="hero-curve" x1="0" x2="1">
                  <stop offset="0" stopColor="#9A4DFC" />
                  <stop offset="1" stopColor="#3EE7A6" />
                </linearGradient>
              </defs>
              <motion.path
                d={CURVE}
                fill="none"
                stroke="url(#hero-curve)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.9, duration: 2, ease: "easeInOut" }}
              />
            </svg>
            <p className="text-[11px] text-muted-foreground">12-month verified return · Binance</p>
          </motion.div>
        </motion.div>

        <motion.div style={{ x, y }} className="absolute top-[150px] left-0 w-[86%] sm:top-[170px]">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.8, ease: EASE }}>
            <div className="animate-float">
              <SignalCard signal={HERO_SIGNAL} className="shadow-[0_30px_80px_-30px_rgb(115_56_250/0.6)]" />
            </div>
          </motion.div>
        </motion.div>

        <motion.div style={{ x: x3 }} className="absolute right-0 bottom-2 w-[82%] sm:bottom-0">
          <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1.4, duration: 0.6, ease: EASE }}>
            <PhoneNotification
              title="Copyra Signals"
              body={
                <>
                  <b className="text-white">{SIG_TRADER.name}</b> opened a {HERO_SIGNAL.side.toUpperCase()} on {HERO_SIGNAL.symbol}.{" "}
                  <span className="inline-flex items-center gap-1 text-mint">
                    <Bot className="inline size-3" /> Autopilot copied it.
                  </span>
                </>
              }
            />
          </motion.div>
        </motion.div>
        <div className="absolute -bottom-6 left-2">
          <DemoChip />
        </div>
      </div>
    </section>
  )
}
