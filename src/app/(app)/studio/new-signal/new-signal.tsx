"use client"

import { ArrowLeft, Bot, Check, Mail, Rocket, Send, Users } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { PageHeader } from "@/components/app/ui"
import { AnimatedNumber } from "@/components/motion/primitives"
import { AssetBadge } from "@/components/trading/live"
import { SignalCard } from "@/components/trading/signal-card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { int, pct, price as fmtPrice } from "@/lib/format"
import { ASSETS, type Market } from "@/lib/mock/assets"
import type { Signal } from "@/lib/mock/signals"
import { TRADERS } from "@/lib/mock/traders"
import { usePrices } from "@/lib/prices"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

const ME = TRADERS[0]

export function NewSignal() {
  const prices = usePrices((s) => s.prices)
  const publish = useDemo((s) => s.publishSignal)
  const addPost = useDemo((s) => s.addPost)
  const [market, setMarket] = useState<Market>("crypto")
  const [symbol, setSymbol] = useState("BTC")
  const [side, setSide] = useState<"long" | "short">("long")
  const [sl, setSl] = useState(0.02)
  const [rr, setRr] = useState(2)
  const [timeframe, setTimeframe] = useState<Signal["timeframe"]>("4H")
  const [note, setNote] = useState("Reclaimed the weekly level with volume. Looking for continuation, invalidation below the range.")
  const [toFeed, setToFeed] = useState(true)
  const [stage, setStage] = useState<"edit" | "sending" | "sent">("edit")
  // the entry is captured when the form opens / the asset changes, not on every tick
  const [entryMap, setEntryMap] = useState<Record<string, number>>({})
  const entry = entryMap[symbol] ?? prices[symbol]

  const draft: Signal = useMemo(
    () => ({
      id: "draft",
      traderId: ME.id,
      symbol,
      market,
      side,
      entryOffset: 0,
      entry,
      tp1: sl * rr,
      tp2: sl * rr * 1.8,
      sl,
      timeframe,
      status: "active",
      minutesAgo: 0,
      createdAt: 1,
      note,
      copilot: `The trader is entering with a ${pct(sl)} stop and a ${rr.toFixed(1)}× first target. Risk Guard sizes your copy to your daily cap.`,
    }),
    [symbol, market, side, entry, sl, rr, timeframe, note],
  )

  const followers = ME.followers
  const send = () => {
    const sig: Signal = { ...draft, id: `pub-${Date.now()}`, createdAt: Date.now() }
    publish(sig)
    if (toFeed) addPost({ id: `post-${sig.id}`, author: ME.id, kind: "signal", signalId: sig.id, text: note, minutesAgo: 0, likes: 0, comments: 0, reposts: 0, createdAt: Date.now(), tags: [symbol] })
    setStage("sending")
    setTimeout(() => setStage("sent"), 2600)
  }

  return (
    <div>
      <Link href="/studio" transitionTypes={["nav-back"]} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white">
        <ArrowLeft className="size-4" /> Studio
      </Link>
      <PageHeader title="New signal" sub={`Goes to ${int(followers)} followers on Telegram, Gmail and Autopilot the moment you publish.`} />

      <AnimatePresence mode="wait">
        {stage === "edit" ? (
          <motion.div key="edit" exit={{ opacity: 0, y: -10 }} className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
            <div className="space-y-6 rounded-2xl border border-white/8 bg-card p-5">
              <div>
                <Label className="mb-2 block">Market</Label>
                <div className="inline-flex rounded-xl border border-white/8 p-1">
                  {(["crypto", "stocks"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setMarket(m)
                        setSymbol(ASSETS.find((a) => a.market === m)!.symbol)
                      }}
                      className={cn("rounded-lg px-4 py-1.5 text-sm font-semibold", market === m ? "bg-white/10 text-white" : "text-muted-foreground")}
                    >
                      {m === "crypto" ? "Crypto" : "Stocks"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Asset</Label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {ASSETS.filter((a) => a.market === market).map((a) => (
                    <button
                      key={a.symbol}
                      onClick={() => {
                        setSymbol(a.symbol)
                        setEntryMap((m) => ({ ...m, [a.symbol]: prices[a.symbol] }))
                      }}
                      className={cn("flex flex-col items-center gap-1 rounded-xl border p-2", symbol === a.symbol ? "border-brand bg-brand/10" : "border-white/8 hover:border-white/20")}
                    >
                      <AssetBadge symbol={a.symbol} />
                      <span className="text-[11px] font-semibold text-white">{a.symbol}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="mb-2 block">Direction</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["long", "short"] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setSide(s)}
                        className={cn(
                          "rounded-xl border py-2.5 text-sm font-bold uppercase",
                          side === s ? (s === "long" ? "border-mint bg-mint/15 text-mint" : "border-loss bg-loss/15 text-loss") : "border-white/10 text-muted-foreground",
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-2 block">Timeframe</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["1H", "4H", "1D"] as const).map((t) => (
                      <button key={t} onClick={() => setTimeframe(t)} className={cn("rounded-xl border py-2.5 text-sm font-semibold", timeframe === t ? "border-brand bg-brand/10 text-white" : "border-white/10 text-muted-foreground")}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="rounded-xl bg-secondary/70 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Entry (market)</span>
                  <span className="font-semibold text-white tabular-nums">{fmtPrice(entry)}</span>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Stop distance</span>
                    <span className="font-semibold text-loss">{pct(sl)}</span>
                  </div>
                  <Slider className="mt-2" min={0.005} max={0.08} step={0.0025} value={[sl]} onValueChange={(v) => setSl(v[0])} />
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Reward to risk (target 1)</span>
                    <span className="font-semibold text-mint">{rr.toFixed(1)}×</span>
                  </div>
                  <Slider className="mt-2" min={1} max={5} step={0.1} value={[rr]} onValueChange={(v) => setRr(v[0])} />
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Note for followers</Label>
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="rounded-xl" />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-white/85">
                <Checkbox checked={toFeed} onCheckedChange={(v) => setToFeed(!!v)} /> Also post to the community feed
              </label>
            </div>

            <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
              <p className="eyebrow text-muted-foreground">Live preview</p>
              <SignalCard signal={draft} />
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-white/8 bg-card py-3">
                  <Send className="mx-auto size-4 text-[#5BC0F0]" />
                  <p className="mt-1 text-muted-foreground">Telegram</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-card py-3">
                  <Mail className="mx-auto size-4 text-[#EA4335]" />
                  <p className="mt-1 text-muted-foreground">Gmail</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-card py-3">
                  <Bot className="mx-auto size-4 text-mint" />
                  <p className="mt-1 text-muted-foreground">Autopilot</p>
                </div>
              </div>
              <Button size="lg" variant="hero" className="w-full" onClick={send}>
                <Rocket /> Publish to {int(followers)} followers
              </Button>
              <p className="text-center text-[11px] text-muted-foreground">Signals can’t be edited after publishing. Your record stays honest.</p>
            </div>
          </motion.div>
        ) : (
          <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto max-w-xl rounded-3xl border border-brand/40 bg-linear-to-b from-brand-deep/40 to-card p-8 text-center">
            <div className="relative mx-auto flex size-24 items-center justify-center">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="absolute inset-0 rounded-full border border-mint/50"
                  initial={{ scale: 0.6, opacity: 0.8 }}
                  animate={{ scale: 2, opacity: 0 }}
                  transition={{ duration: 2, repeat: stage === "sending" ? Infinity : 0, delay: i * 0.5 }}
                />
              ))}
              <span className="flex size-16 items-center justify-center rounded-full bg-mint/15">{stage === "sent" ? <Check className="size-8 text-mint" /> : <Rocket className="size-8 text-mint" />}</span>
            </div>
            <h2 className="mt-6 text-2xl font-bold text-white">{stage === "sent" ? "Signal delivered" : "Delivering your signal…"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {symbol} {side.toUpperCase()} at {fmtPrice(entry)}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-left">
              {[
                { icon: Users, label: "Followers reached", value: followers },
                { icon: Send, label: "Telegram", value: Math.round(followers * 0.64) },
                { icon: Mail, label: "Gmail", value: Math.round(followers * 0.45) },
                { icon: Bot, label: "Auto-copied", value: Math.round(followers * 0.21) },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-secondary/80 p-3">
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <s.icon className="size-3.5" /> {s.label}
                  </p>
                  <AnimatedNumber value={stage === "sent" ? s.value : Math.round(s.value * 0.4)} format={(n) => int(n)} className="font-display text-xl font-bold text-white" />
                </div>
              ))}
            </div>
            {stage === "sent" && (
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={() => setStage("edit")}>
                  Publish another
                </Button>
                <Button asChild>
                  <Link href="/feed">See it in the feed</Link>
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
