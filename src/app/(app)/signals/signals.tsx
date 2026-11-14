"use client"

import { Bot, Check, ChevronRight, Sparkles } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { PageHeader } from "@/components/app/ui"
import { useFeedSignals } from "@/components/app/signal-list"
import { Stagger, StaggerItem } from "@/components/motion/primitives"
import { CandleChart } from "@/components/trading/candle-chart"
import { SignalCard, useSignalLive } from "@/components/trading/signal-card"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { hasPlan } from "@/lib/config"
import { executeSignal, sizeFor } from "@/lib/engine"
import { pct, usd } from "@/lib/format"
import { SIGNALS, type Signal } from "@/lib/mock/signals"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"

function Action({ s, onOpen }: { s: Signal; onOpen: () => void }) {
  const executed = useDemo((st) => st.executed.includes(s.id))
  const auto = useDemo((st) => !!st.following.find((f) => f.traderId === s.traderId)?.autopilot && hasPlan(st.plan, "auto"))
  return (
    <>
      {s.status === "active" &&
        (executed ? (
          <span className="flex flex-1 items-center gap-1.5 text-xs font-semibold text-mint">
            <Check className="size-4" /> {auto ? "Copied by Autopilot" : "Executed"}
          </span>
        ) : (
          <Button
            size="sm"
            variant="mint"
            className="flex-1"
            onClick={() => {
              const size = executeSignal(s, false)
              toast.success(`Executed ${s.side} ${s.symbol}`, { description: `$${size} on your connected account` })
            }}
          >
            {auto ? <Bot /> : null} Execute · ${sizeFor(s.traderId)}
          </Button>
        ))}
      <Button size="sm" variant="outline" onClick={onOpen} className={s.status === "closed" ? "flex-1" : ""}>
        Details <ChevronRight />
      </Button>
    </>
  )
}

function Detail({ s }: { s: Signal }) {
  const live = useSignalLive(s)
  const t = traderById(s.traderId)
  return (
    <div className="space-y-5">
      <CandleChart
        seed={s.id.length * 977 + s.symbol.charCodeAt(0)}
        last={live.price}
        lines={[
          { price: live.entry, color: "#9A4DFC", title: "Entry" },
          { price: live.tp1, color: "#3EE7A6", title: "TP1" },
          { price: live.tp2, color: "#3EE7A6", title: "TP2" },
          { price: live.sl, color: "#FF5C7A", title: "Stop" },
        ]}
      />
      <div className="rounded-2xl bg-secondary p-4">
        <p className="text-xs font-semibold text-muted-foreground uppercase">{t.name}’s note</p>
        <p className="mt-1 text-sm text-white/90">{s.note}</p>
      </div>
      <Copilot s={s} />
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-xl bg-secondary py-3">
          <p className="text-[10px] text-muted-foreground uppercase">Risk</p>
          <p className="font-semibold text-loss">−{pct(s.sl)}</p>
        </div>
        <div className="rounded-xl bg-secondary py-3">
          <p className="text-[10px] text-muted-foreground uppercase">Reward (TP1)</p>
          <p className="font-semibold text-mint">+{pct(s.tp1)}</p>
        </div>
        <div className="rounded-xl bg-secondary py-3">
          <p className="text-[10px] text-muted-foreground uppercase">Your size</p>
          <p className="font-semibold text-white">{usd(sizeFor(s.traderId))}</p>
        </div>
      </div>
    </div>
  )
}

function Copilot({ s }: { s: Signal }) {
  const plan = useDemo((st) => st.plan)
  const setPlan = useDemo((st) => st.setPlan)
  if (plan === "pro")
    return (
      <div className="rounded-2xl border border-brand/40 bg-brand/10 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-light uppercase">
          <Sparkles className="size-3.5" /> Copilot · why this trade
        </p>
        <p className="mt-1.5 text-sm text-white/90">{s.copilot}</p>
        <p className="mt-2 text-[11px] text-muted-foreground">Risk Guard: size adjusted for current volatility. Auto-pause at −12% drawdown is active.</p>
      </div>
    )
  return (
    <button onClick={() => setPlan("pro")} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-brand/40 p-4 text-left">
      <Sparkles className="size-5 shrink-0 text-brand-light" />
      <span className="text-sm text-muted-foreground">
        <b className="text-white">Copilot AI</b> explains every signal in plain language. Included in Pro.
      </span>
    </button>
  )
}

export function Signals() {
  const feed = useFeedSignals()
  const following = useDemo((s) => s.following)
  const [open, setOpen] = useState<Signal | null>(null)
  const ids = new Set(following.map((f) => f.traderId))
  const closed = SIGNALS.filter((s) => s.status === "closed" && (ids.size === 0 || ids.has(s.traderId)))

  const grid = (list: Signal[]) => (
    <Stagger onMount className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3" gap={0.04}>
      {list.map((s) => (
        <StaggerItem key={s.id}>
          <SignalCard signal={s} action={<Action s={s} onOpen={() => setOpen(s)} />} />
        </StaggerItem>
      ))}
    </Stagger>
  )

  return (
    <div>
      <PageHeader title="Signals" sub="Every signal from the traders you follow, with live P&L since entry." />
      <Tabs defaultValue="active">
        <TabsList className="mb-5">
          <TabsTrigger value="active">Active ({feed.length})</TabsTrigger>
          <TabsTrigger value="closed">Closed ({closed.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active">{grid(feed)}</TabsContent>
        <TabsContent value="closed">{grid(closed)}</TabsContent>
      </Tabs>
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto border-white/10 bg-navy p-6 sm:max-w-xl">
          {open && (
            <>
              <SheetTitle className="text-xl text-white">
                {open.symbol} {open.side.toUpperCase()} · {traderById(open.traderId).name}
              </SheetTitle>
              <SheetDescription>{open.timeframe} timeframe · entry, targets and stop shown on chart</SheetDescription>
              <div className="mt-5">
                <Detail s={open} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
