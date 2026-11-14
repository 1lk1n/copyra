"use client"

import { Bot, Megaphone, RotateCcw, Send, SlidersHorizontal } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { PLANS } from "@/lib/config"
import { enterDemo } from "@/lib/db/sync"
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts"
import { fireSignal } from "@/lib/engine"
import { useDemo, type Role } from "@/lib/store"
import { cn } from "@/lib/utils"

/** Presenter controls: switch role and plan, trigger a live signal, reset. */
export function DemoPill() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const role = useDemo((s) => s.user?.role)
  const email = useDemo((s) => s.user?.email)
  const isDemo = useDemo((s) => s.isDemo)
  const plan = useDemo((s) => s.plan)
  const setPlan = useDemo((s) => s.setPlan)
  const reset = useDemo((s) => s.reset)
  const [switching, setSwitching] = useState<string | null>(null)
  const switchTo = async (r: Role, href: string) => {
    setSwitching(r)
    try {
      await enterDemo(r)
      router.push(href)
      setOpen(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not switch account")
    } finally {
      setSwitching(null)
    }
  }

  return (
    <div className="fixed right-4 bottom-20 z-40 flex flex-col items-end lg:bottom-4">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            className="mb-2 w-72 rounded-2xl border border-white/10 bg-popover/95 p-3 shadow-2xl backdrop-blur-xl"
          >
            <p className="eyebrow mb-2 text-muted-foreground">Switch to a demo account</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ["follower", `${DEMO_ACCOUNTS.follower.name.split(" ")[0]} · follower`, Bot, "/dashboard"],
                  ["trader", `${DEMO_ACCOUNTS.trader.name.split(" ")[0]} · seller`, Megaphone, "/studio"],
                ] as const
              ).map(([r, label, Icon, href]) => {
                const current = email === DEMO_ACCOUNTS[r].email
                return (
                  <button
                    key={r}
                    disabled={!!switching || current}
                    onClick={() => switchTo(r, href)}
                    className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold", current ? "bg-brand text-white" : "bg-white/5 text-muted-foreground hover:text-white")}
                  >
                    <Icon className="size-3.5" /> {switching === r ? "Signing in…" : label}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-[10px] text-muted-foreground">Real shared accounts. Open the seller in a second window to publish to the follower live.</p>
            <p className="eyebrow mt-4 mb-2 text-muted-foreground">Follower plan</p>
            <div className="grid grid-cols-3 gap-1.5">
              {PLANS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setPlan(p.id)
                    toast(`Switched to ${p.name}`, { description: p.tagline })
                  }}
                  className={cn("rounded-lg py-2 text-xs font-semibold", plan === p.id ? "bg-mint text-navy" : "bg-white/5 text-muted-foreground hover:text-white")}
                >
                  {p.name}
                </button>
              ))}
            </div>
            {role === "follower" ? (
              <button
                onClick={() => {
                  void fireSignal()
                  setOpen(false)
                }}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-brand-deep to-brand py-2.5 text-sm font-semibold text-white"
              >
                <Send className="size-4" /> Get a live signal now
              </button>
            ) : (
              <button
                onClick={() => {
                  router.push("/studio/new-signal")
                  setOpen(false)
                }}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-brand-deep to-brand py-2.5 text-sm font-semibold text-white"
              >
                <Send className="size-4" /> Publish a signal
              </button>
            )}
            {!isDemo && (
              <button
                onClick={async () => {
                  await reset()
                  router.push("/")
                }}
                className="mt-2 flex w-full items-center justify-center gap-1.5 py-1.5 text-xs text-muted-foreground hover:text-loss"
              >
                <RotateCcw className="size-3" /> Reset my data and log out
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-popover/90 py-2 pr-3.5 pl-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur hover:border-brand/50"
      >
        <SlidersHorizontal className="size-3.5 text-brand-light" /> Demo
      </button>
    </div>
  )
}
