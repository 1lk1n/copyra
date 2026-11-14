"use client"

import { DemoNote } from "@/components/app/demo-note"
import { Bitcoin, Building2, Check, Copy, CreditCard, Loader2 } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usd } from "@/lib/format"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

const METHODS = [
  { id: "card", label: "Card", icon: CreditCard, note: "Instant · Visa, Mastercard" },
  { id: "bank", label: "Bank transfer", icon: Building2, note: "1–2 business days · no fee" },
  { id: "crypto", label: "Crypto", icon: Bitcoin, note: "USDT, USDC, BTC, ETH" },
] as const

/** Fake QR pattern, deterministic per address. */
function FakeQr() {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21
    const y = Math.floor(i / 21)
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
    if (finder) {
      const fx = x > 13 ? x - 14 : x
      const fy = y > 13 ? y - 14 : y
      return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)
    }
    return (x * 7 + y * 13 + x * y) % 5 < 2
  })
  return (
    <div className="grid size-32 grid-cols-[repeat(21,1fr)] rounded-lg bg-white p-2">
      {cells.map((on, i) => (
        <span key={i} className={on ? "bg-navy" : ""} />
      ))}
    </div>
  )
}

export function DepositForm({ onDone }: { onDone?: () => void }) {
  const deposit = useDemo((s) => s.deposit)
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("card")
  const [amount, setAmount] = useState(1000)
  const [state, setState] = useState<"idle" | "working" | "done">("idle")

  const submit = () => {
    setState("working")
    setTimeout(() => {
      deposit(amount, method === "card" ? "Visa •• 4242" : method === "bank" ? "Bank transfer" : "USDT (TRC-20)")
      setState("done")
      toast.success(`${usd(amount)} deposited`, { description: "Funds are ready to use." })
      onDone?.()
    }, 1400)
  }

  return (
    <div className="space-y-5">
      <DemoNote>Simulation: no card is charged and no money moves in the demo version. The amount is added to your demo balance.</DemoNote>
      <div className="grid grid-cols-3 gap-2">
        {METHODS.map((m) => (
          <button
            key={m.id}
            onClick={() => setMethod(m.id)}
            className={cn("rounded-xl border p-3 text-left transition-colors", method === m.id ? "border-brand bg-brand/10" : "border-white/10 bg-card hover:border-white/20")}
          >
            <m.icon className={cn("size-5", method === m.id ? "text-brand-light" : "text-muted-foreground")} />
            <p className="mt-2 text-sm font-semibold text-white">{m.label}</p>
            <p className="text-[11px] text-muted-foreground">{m.note}</p>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {method === "crypto" ? (
          <motion.div key="crypto" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4 rounded-2xl bg-secondary p-5 sm:flex-row">
            <FakeQr />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Send USDT (TRC-20) to</p>
              <p className="mt-1 font-mono text-sm break-all text-white">TQ7c9rZp3xKXb8wQm4FvN2sLh6YdEe1a9T</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => toast("Address copied")}>
                <Copy /> Copy address
              </Button>
              <p className="mt-3 text-[11px] text-muted-foreground">Deposits are processed by our regulated custody partner.</p>
            </div>
          </motion.div>
        ) : (
          <motion.div key="fiat" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
            <div className="relative">
              <span className="absolute top-1/2 left-4 -translate-y-1/2 font-display text-2xl text-muted-foreground">$</span>
              <Input
                type="number"
                min={10}
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                className="h-16 rounded-2xl pl-10 font-display text-3xl font-bold"
              />
            </div>
            <div className="flex gap-2">
              {[250, 500, 1000, 5000].map((v) => (
                <button key={v} onClick={() => setAmount(v)} className={cn("flex-1 rounded-lg border py-1.5 text-sm font-semibold", amount === v ? "border-brand text-white" : "border-white/10 text-muted-foreground")}>
                  {usd(v)}
                </button>
              ))}
            </div>
            {method === "card" && (
              <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
                <Input defaultValue="4242 4242 4242 4242" className="h-11 rounded-xl font-mono text-sm" />
                <Input defaultValue="12/28" className="h-11 rounded-xl font-mono text-sm" />
                <Input defaultValue="123" className="h-11 rounded-xl font-mono text-sm" />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {method !== "crypto" && (
        <Button size="lg" variant="mint" className="w-full" onClick={submit} disabled={state === "working" || amount < 10}>
          {state === "working" ? <Loader2 className="animate-spin" /> : state === "done" ? <Check /> : null}
          {state === "working" ? "Processing…" : state === "done" ? "Deposit again" : `Deposit ${usd(amount)}`}
        </Button>
      )}
    </div>
  )
}
