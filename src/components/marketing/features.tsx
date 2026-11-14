"use client"

import { BadgeCheck, Bot, CheckCircle2, Radio, GraduationCap, Mail, MessagesSquare, Send, ShieldHalf } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { Stagger, StaggerItem } from "@/components/motion/primitives"
import { cn } from "@/lib/utils"

const CYCLE = [
  { text: "Alex Trades opened LONG BTC", icon: Radio, color: "text-brand-light" },
  { text: "Risk check: $250 within your $1,000 daily cap", icon: CheckCircle2, color: "text-brand-light" },
  { text: "Order sent to Binance", icon: CheckCircle2, color: "text-brand-light" },
  { text: "Filled at $96,430 in 142ms · stop attached", icon: CheckCircle2, color: "text-mint" },
  { text: "Target hit · closed +$18.40", icon: CheckCircle2, color: "text-mint" },
]

/** Looping copy cycle so visitors see Autopilot work, not just read about it. */
function AutopilotLoop() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % (CYCLE.length + 2)), 1300)
    return () => clearInterval(id)
  }, [])
  const shown = CYCLE.slice(0, Math.min(step + 1, CYCLE.length))
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="flex gap-2 sm:flex-col">
        {[
          ["Per trade", "$250"],
          ["Daily cap", "$1,000"],
          ["Auto-pause", "−12% DD"],
        ].map(([k, v]) => (
          <div key={k} className="flex-1 rounded-xl bg-secondary px-3 py-2">
            <p className="text-[11px] text-muted-foreground">{k}</p>
            <p className="text-sm font-semibold text-white">{v}</p>
          </div>
        ))}
      </div>
      <div className="h-[168px] overflow-hidden rounded-xl border border-white/6 bg-navy/70 p-3 font-mono text-[12px]">
        <p className="mb-2 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="size-1.5 animate-pulse rounded-full bg-mint" /> Autopilot running
        </p>
        <ul className="space-y-1.5">
          <AnimatePresence initial={false}>
            {shown.map((c) => (
              <motion.li key={c.text} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="flex items-center gap-2">
                <c.icon className={cn("size-3.5 shrink-0", c.color)} />
                <span className={c.color === "text-mint" ? "text-white" : "text-white/75"}>{c.text}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  )
}

function Tile({ className, icon: Icon, title, text, children }: { className?: string; icon: typeof Bot; title: string; text: string; children?: React.ReactNode }) {
  return (
    <StaggerItem className={cn("group relative overflow-hidden rounded-2xl border border-white/8 bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:border-brand/40 hover:shadow-glow", className)}>
      <div className="flex size-11 items-center justify-center rounded-xl bg-brand/15 text-brand-light">
        <Icon className="size-5" />
      </div>
      <h3 className="mt-5 text-xl font-bold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{text}</p>
      {children}
    </StaggerItem>
  )
}

export function FeatureBento() {
  return (
    <Stagger className="grid gap-4 md:grid-cols-6">
      <Tile className="md:col-span-4" icon={Bot} title="Autopilot copy-trading" text="Pick the traders, set your limits, and Autopilot places their trades on your own account around the clock. Pause anytime.">
        <AutopilotLoop />
      </Tile>
      <Tile className="md:col-span-2" icon={Send} title="Alerts where you are" text="Every signal arrives on Telegram and Gmail within seconds, with entry, targets and stop.">
        <div className="mt-6 flex gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-[#229ED9]/15 px-3 py-1.5 text-xs font-semibold text-[#5BC0F0]">
            <Send className="size-3.5" /> Telegram
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-xs font-semibold text-white">
            <Mail className="size-3.5 text-[#EA4335]" /> Gmail
          </span>
        </div>
      </Tile>
      <Tile className="md:col-span-2" icon={BadgeCheck} title="Verified, not claimed" text="Track records come from connected exchange and broker accounts, not screenshots. Every result is checked." />
      <Tile className="md:col-span-2" icon={ShieldHalf} title="Risk controls built in" text="Stops on every signal, daily caps, and Smart Risk Guard on Pro to auto-pause a trader when drawdown hits your limit." />
      <Tile className="md:col-span-2" icon={GraduationCap} title="Learn as you earn" text="Video courses from Copyra and top traders, with progress, levels and XP. Start with free Market Basics.">
        <div className="mt-5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Market Basics · Lesson 06 of 12</span>
            <span className="text-mint">+50 XP</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
            <motion.div initial={{ width: 0 }} whileInView={{ width: "52%" }} viewport={{ once: true }} transition={{ duration: 1.2, delay: 0.3 }} className="h-full rounded-full bg-mint" />
          </div>
        </div>
      </Tile>
      <Tile className="md:col-span-6" icon={MessagesSquare} title="A feed that rewards a real track record" text="Traders post ideas, recaps and polls. Followers react, comment and save. Copyra posts official announcements. Every author shows their verified record, so reputation is earned, not bought." />
    </Stagger>
  )
}
