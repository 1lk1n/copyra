"use client"

import { DemoNote } from "@/components/app/demo-note"
import { ArrowLeft, ArrowRight, Bot, PartyPopper, Wallet } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { CreatorStrip, BillingToggle, PlanCard } from "@/components/marketing/plans"
import { Button } from "@/components/ui/button"
import { PLANS, type Platform, type PlanId } from "@/lib/config"
import { usd } from "@/lib/format"
import { levelOf, useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"
import { AlertSettings } from "./alerts"
import { ConnectDialog, PlatformGrid } from "./connect"
import { DepositForm } from "./deposit"
import { KycFlow } from "./kyc"

const STEPS = {
  follower: [
    { id: "kyc", title: "Verify your identity", sub: "Required by law for trading. Takes about two minutes." },
    { id: "fund", title: "Fund or connect", sub: "Deposit money, or connect the exchange or broker you already use." },
    { id: "plan", title: "Choose your plan", sub: "Start with signals, or let Autopilot trade for you." },
    { id: "alerts", title: "Where should signals go?", sub: "Get every move on Telegram, Gmail, or both." },
    { id: "done", title: "You’re all set", sub: "" },
  ],
  trader: [
    { id: "kyc", title: "Verify your identity", sub: "Every seller on Copyra is KYC-verified. Followers see that." },
    { id: "fund", title: "Prove your track record", sub: "Connect your exchange or broker with read-only access. Your real history becomes your proof." },
    { id: "plan", title: "Start your Creator plan", sub: "One plan for sellers. Keep 70% of subscription revenue and 85% of course sales." },
    { id: "alerts", title: "Your own alerts", sub: "Get notified about new subscribers, payouts and comments." },
    { id: "done", title: "Your studio is ready", sub: "" },
  ],
} as const

function Confetti() {
  const bits = Array.from({ length: 28 }, (_, i) => i)
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((i) => {
        const angle = (i / bits.length) * Math.PI * 2
        return (
          <motion.span
            key={i}
            className="absolute top-1/3 left-1/2 size-2 rounded-sm"
            style={{ background: ["#7338FA", "#3EE7A6", "#9A4DFC", "#FFFFFF"][i % 4] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(angle) * (140 + (i % 5) * 30), y: Math.sin(angle) * (120 + (i % 3) * 40) + 60, opacity: 0, rotate: 360 }}
            transition={{ duration: 1.6, ease: "easeOut", delay: 0.1 }}
          />
        )
      })}
    </div>
  )
}

/** Shows the flow unless KYC was already done when this step opened (so the success state isn't swapped out). */
function KycStep({ onDone }: { onDone: () => void }) {
  const kyc = useDemo((s) => s.kyc)
  const [wasVerified] = useState(kyc === "verified")
  return wasVerified ? <p className="text-mint">Identity already verified.</p> : <KycFlow onDone={onDone} />
}

export function OnboardingWizard() {
  const router = useRouter()
  const params = useSearchParams()
  const hydrated = useDemo((s) => s.hydrated)
  const user = useDemo((s) => s.user)
  const kyc = useDemo((s) => s.kyc)
  const plan = useDemo((s) => s.plan)
  const setPlan = useDemo((s) => s.setPlan)
  const setCreatorPlan = useDemo((s) => s.setCreatorPlan)
  const finish = useDemo((s) => s.finishOnboarding)
  const connections = useDemo((s) => s.connections)
  const balance = useDemo((s) => s.balance)
  const xp = useDemo((s) => s.xp)
  const traderVerified = useDemo((s) => s.traderVerified)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [tab, setTab] = useState<"connect" | "deposit">("connect")
  const [picked, setPicked] = useState<Platform | null>(null)
  const [yearly, setYearly] = useState(false)

  useEffect(() => {
    if (hydrated && !user) router.replace("/register")
  }, [hydrated, user, router])

  const role = user?.role ?? "follower"
  const steps = STEPS[role]
  const current = steps[step]
  const preselected = params.get("plan") as PlanId | null

  const go = (d: number) => {
    setDir(d)
    setStep((s) => Math.min(steps.length - 1, Math.max(0, s + d)))
  }

  const complete = () => {
    finish()
    router.push(role === "trader" ? "/studio" : "/dashboard")
  }

  if (!hydrated || !user) return <div className="h-96" />

  const canNext =
    current.id === "kyc" ? kyc === "verified" : current.id === "fund" ? (role === "trader" ? traderVerified : connections.length > 0 || balance > 0) : current.id === "plan" ? (role === "trader" ? true : !!plan) : true

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Step {Math.min(step + 1, steps.length - 1)} of {steps.length - 1}
          </span>
          <span className="text-mint">{xp} XP</span>
        </div>
        <div className="mt-2 flex gap-1.5">
          {steps.slice(0, -1).map((s, i) => (
            <div key={s.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
              <motion.div className="h-full bg-linear-to-r from-brand to-mint" initial={false} animate={{ width: step > i ? "100%" : step === i ? "50%" : "0%" }} transition={{ duration: 0.5 }} />
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={current.id}
          custom={dir}
          initial={{ opacity: 0, x: dir * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -40 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          {current.id !== "done" && (
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-white">{current.title}</h1>
              <p className="mt-2 text-muted-foreground">{current.sub}</p>
            </div>
          )}

          {current.id === "kyc" && (
            <div className="rounded-3xl border border-white/8 bg-card/70 p-6 backdrop-blur">
              <KycStep onDone={() => go(1)} />
            </div>
          )}

          {current.id === "fund" && (
            <div className="rounded-3xl border border-white/8 bg-card/70 p-6 backdrop-blur">
              {role === "follower" && (
                <div className="mb-5 inline-flex rounded-xl border border-white/8 bg-white/[0.02] p-1">
                  {(
                    [
                      ["connect", "Connect a platform", Bot],
                      ["deposit", "Deposit funds", Wallet],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button key={id} onClick={() => setTab(id)} className={cn("flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold", tab === id ? "bg-brand text-white" : "text-muted-foreground")}>
                      <Icon className="size-4" /> {label}
                    </button>
                  ))}
                </div>
              )}
              {role === "trader" || tab === "connect" ? (
                <>
                  <p className="mb-4 text-sm text-muted-foreground">
                    {role === "trader"
                      ? "We import your real trade history, compute your returns and drawdowns ourselves, and give you the Verified badge."
                      : "Use signals on your own account: execute in one tap, or let Autopilot do it. We never get withdrawal access."}
                  </p>
                  <PlatformGrid onPick={setPicked} />
                </>
              ) : (
                <DepositForm />
              )}
              {(connections.length > 0 || balance > 0) && (
                <p className="mt-4 text-sm text-mint">
                  {connections.length > 0 && `${connections.length} platform${connections.length > 1 ? "s" : ""} connected`}
                  {connections.length > 0 && balance > 0 && " · "}
                  {balance > 0 && `${usd(balance)} deposited`}
                </p>
              )}
              <ConnectDialog platform={picked} onClose={() => setPicked(null)} purpose={role} />
            </div>
          )}

          {current.id === "plan" &&
            (role === "trader" ? (
              <div>
                <CreatorStrip />
                <p className="mt-3 text-xs text-muted-foreground">The first 30 sellers get the Creator plan free; after that it is $29 a month. Selecting continue starts your plan.</p>
              </div>
            ) : (
              <div>
                <div className="mb-6 flex justify-center">
                  <BillingToggle yearly={yearly} onChange={setYearly} />
                </div>
                <DemoNote className="mx-auto mb-6 max-w-xl">Simulation: no card is charged in the demo version. Your plan choice is saved to your account.</DemoNote>
                <div className="grid gap-4 md:grid-cols-3">
                  {PLANS.map((p) => (
                    <div key={p.id} className={cn("rounded-2xl transition-all", (plan ?? preselected) === p.id && "ring-2 ring-mint ring-offset-4 ring-offset-navy")}>
                      <PlanCard plan={p} yearly={yearly} current={plan === p.id} onSelect={(id) => setPlan(id, yearly ? "yearly" : "monthly")} />
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {current.id === "alerts" && <AlertSettings />}

          {current.id === "done" && (
            <div className="relative overflow-hidden rounded-3xl border border-brand/40 bg-linear-to-b from-brand-deep/40 to-card p-10 text-center">
              <Confetti />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="mx-auto flex size-20 items-center justify-center rounded-full bg-mint/15">
                <PartyPopper className="size-10 text-mint" />
              </motion.div>
              <h1 className="mt-6 text-3xl font-bold text-white">{current.title}</h1>
              <p className="mt-2 text-muted-foreground">
                {role === "trader" ? "Publish your first signal and start building your following." : "Follow your first traders and your signals will start arriving."}
              </p>
              <div className="mx-auto mt-6 max-w-xs rounded-2xl bg-secondary p-4">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-white">Level {levelOf(xp + 50).index} · {levelOf(xp + 50).name}</span>
                  <span className="text-mint">+50 XP</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(8, levelOf(xp + 50).progress * 100)}%` }} transition={{ duration: 1, delay: 0.4 }} className="h-full rounded-full bg-mint" />
                </div>
              </div>
              <Button size="lg" variant="hero" className="mt-8" onClick={complete}>
                {role === "trader" ? "Open Studio" : "Go to dashboard"} <ArrowRight />
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {current.id !== "done" && (
        <div className="mt-8 flex items-center justify-between">
          <Button variant="ghost" onClick={() => go(-1)} disabled={step === 0}>
            <ArrowLeft /> Back
          </Button>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (current.id === "plan" && role === "follower" && !plan) setPlan(preselected ?? "auto")
                go(1)
              }}
              className="text-sm text-muted-foreground hover:text-white"
            >
              Skip for demo
            </button>
            <Button
              size="lg"
              disabled={!canNext}
              onClick={() => {
                if (current.id === "plan" && role === "trader") setCreatorPlan(true)
                go(1)
              }}
            >
              Continue <ArrowRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
