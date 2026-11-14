"use client"

import { DemoNote } from "@/components/app/demo-note"
import { Pause, Play, Send, Sparkles } from "lucide-react"
import { AnimatePresence } from "motion/react"
import { toast } from "sonner"
import { AutopilotLog, EngineOrb, LivePositionCard, useAutopilotState } from "@/components/app/autopilot-live"
import { Locked, Panel, PageHeader, PositionsTable, positionPnl } from "@/components/app/ui"
import { BrandIcon } from "@/components/brand/brand-icon"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { AnimatedNumber } from "@/components/motion/primitives"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { platformById } from "@/lib/config"
import { fireSignal } from "@/lib/engine"
import { pct, usd } from "@/lib/format"
import { traderById } from "@/lib/mock/traders"
import { usePrices } from "@/lib/prices"
import { useDemo } from "@/lib/store"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

function EngineHero() {
  const { running, active } = useAutopilotState()
  const positions = useDemo((s) => s.positions)
  const following = useDemo((s) => s.following)
  const setAutopilot = useDemo((s) => s.setAutopilot)
  const prices = usePrices((s) => s.prices)
  const now = useNow()

  const auto = positions.filter((p) => p.auto)
  const today = auto.filter((p) => now - p.openedAt < 86400e3)
  const pnlToday = today.reduce((s, p) => s + positionPnl(p, prices[p.symbol]).pnl, 0)
  const closed = auto.filter((p) => p.status === "closed")
  const winRate = closed.length ? closed.filter((p) => (p.pnl ?? 0) > 0).length / closed.length : 0
  const allOn = running && active.length === following.length

  return (
    <div className={cn("relative overflow-hidden rounded-3xl border p-5 md:p-6", running ? "border-mint/30 bg-linear-to-br from-mint/[0.07] via-card to-card" : "border-white/8 bg-card")}>
      {running && <div className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-mint/10 blur-3xl" />}
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="flex items-center gap-5">
          <EngineOrb running={running} size={104} />
          <div>
            <p className="eyebrow text-muted-foreground">Autopilot engine</p>
            <p className={cn("mt-1 font-display text-3xl font-bold", running ? "text-mint" : "text-white")}>{running ? "Running" : "Paused"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {running ? `Copying ${active.length} trader${active.length > 1 ? "s" : ""}, 24/7, within your limits` : "Switch on a trader below to start copying"}
            </p>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-3 gap-3">
          <div className="rounded-2xl bg-secondary/70 px-4 py-3">
            <p className="text-xs text-muted-foreground">Copied today</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">{today.length}</p>
          </div>
          <div className="rounded-2xl bg-secondary/70 px-4 py-3">
            <p className="text-xs text-muted-foreground">P&L today</p>
            <AnimatedNumber value={pnlToday} format={(n) => usd(n, { sign: true, decimals: true })} className={cn("mt-1 block font-display text-2xl font-bold", pnlToday >= 0 ? "text-mint" : "text-loss")} />
          </div>
          <div className="rounded-2xl bg-secondary/70 px-4 py-3">
            <p className="text-xs text-muted-foreground">Win rate</p>
            <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">{closed.length ? pct(winRate, { decimals: 0 }) : "—"}</p>
          </div>
        </div>
        <div className="flex gap-2 lg:flex-col">
          <Button variant="hero" onClick={() => fireSignal()} disabled={!following.length}>
            <Send /> Simulate a signal
          </Button>
          <Button
            variant="outline"
            disabled={!following.length}
            onClick={() => {
              following.forEach((f) => setAutopilot(f.traderId, !allOn))
              toast(allOn ? "Autopilot paused for all traders" : "Autopilot on for all traders")
            }}
          >
            {allOn ? <Pause /> : <Play />} {allOn ? "Pause all" : "Copy all"}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function Autopilot() {
  const following = useDemo((s) => s.following)
  const positions = useDemo((s) => s.positions)
  const connections = useDemo((s) => s.connections)
  const risk = useDemo((s) => s.riskGuard)
  const setRisk = useDemo((s) => s.setRiskGuard)
  const setAutopilot = useDemo((s) => s.setAutopilot)
  const setAllocation = useDemo((s) => s.setAllocation)
  const autoTrades = positions.filter((p) => p.auto)
  const open = autoTrades.filter((p) => p.status === "open")
  const closed = autoTrades.filter((p) => p.status === "closed")

  return (
    <div className="space-y-6">
      <PageHeader title="Autopilot" sub="Trades from the traders you choose, placed on your connected accounts within your limits. Your money never leaves your account." />
      <DemoNote className="mb-6">Paper trading: copies run in the database at live Binance prices and close when real candles touch the target or stop. No order is sent to an exchange in the demo version.</DemoNote>

      <Locked needed="auto" benefit="Autopilot places your traders’ trades for you, around the clock, so you don’t have to sit in front of the screen.">
        <div className="space-y-6">
          <EngineHero />

          <div className="grid items-start gap-6 xl:grid-cols-[1.25fr_1fr]">
            <div className="min-w-0 space-y-6">
              <Panel title="Live activity" action={<span className="text-[11px] text-muted-foreground">Every step Autopilot takes</span>}>
                <AutopilotLog max={12} />
              </Panel>
              <Panel title={`Open Autopilot trades (${open.length})`}>
                {!open.length && <p className="py-4 text-center text-sm text-muted-foreground">No open trades. The next signal from your traders will open one here.</p>}
                <div className="grid gap-3 md:grid-cols-2">
                  <AnimatePresence initial={false}>
                    {open.map((p) => (
                      <LivePositionCard key={p.id} p={p} />
                    ))}
                  </AnimatePresence>
                </div>
              </Panel>
            </div>

            <div className="min-w-0 space-y-6">
              <Panel title="Traders on Autopilot">
                {!following.length && <p className="py-4 text-sm text-muted-foreground">Follow traders on Discover to copy them.</p>}
                <div className="space-y-3">
                  {following.map((f) => {
                    const t = traderById(f.traderId)
                    return (
                      <div key={f.traderId} className={cn("rounded-xl p-4 transition-colors", f.autopilot ? "bg-mint/[0.06] ring-1 ring-mint/20" : "bg-secondary/70")}>
                        <div className="flex items-center gap-3">
                          <TraderAvatar trader={t} size={36} verified />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-white">{t.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {t.style} · {pct(t.roi.d90, { sign: true })} 90d · max DD −{pct(t.maxDrawdown, { decimals: 0 })}
                            </p>
                          </div>
                          <Switch checked={f.autopilot} onCheckedChange={(v) => setAutopilot(f.traderId, v)} aria-label={`Autopilot ${t.name}`} />
                        </div>
                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">Allocation</span>
                            <span className="font-semibold text-white tabular-nums">{usd(f.allocation)}</span>
                          </div>
                          <Slider className="mt-2" min={100} max={10000} step={100} value={[f.allocation]} onValueChange={(v) => setAllocation(f.traderId, v[0])} />
                          <p className="mt-1.5 text-[11px] text-muted-foreground">Up to {usd(f.allocation * 0.25)} per copied trade.</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Panel>

              <Panel title="Your limits">
                <div className="space-y-5">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Daily cap</span>
                      <span className="font-semibold text-white">{usd(risk.dailyCap)}</span>
                    </div>
                    <Slider className="mt-2" min={100} max={5000} step={50} value={[risk.dailyCap]} onValueChange={(v) => setRisk({ dailyCap: v[0] })} />
                  </div>
                  <div>
                    <p className="mb-2 text-sm text-muted-foreground">Executes on</p>
                    <div className="space-y-2">
                      {connections.map((c) => {
                        const p = platformById(c.id)!
                        return (
                          <div key={c.id} className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2">
                            <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-8 rounded-lg" />
                            <span className="flex-1 text-sm text-white">{p.name}</span>
                            <span className={c.canTrade ? "text-xs text-mint" : "text-xs text-muted-foreground"}>{c.canTrade ? "Trading enabled" : "Read-only"}</span>
                          </div>
                        )
                      })}
                      {!connections.length && <p className="text-xs text-muted-foreground">Connect an exchange or broker in Wallet.</p>}
                    </div>
                  </div>
                </div>
              </Panel>

              <Locked needed="pro" benefit="Smart Risk Guard auto-pauses a trader when your drawdown limit is hit, adds trailing stops and sizes trades by volatility.">
                <Panel
                  title={
                    <span className="flex items-center gap-2">
                      <Sparkles className="size-4 text-brand-light" /> Smart Risk Guard
                    </span>
                  }
                >
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Auto-pause a trader at</span>
                        <span className="font-semibold text-white">−{pct(risk.pauseOnDrawdown, { decimals: 0 })}</span>
                      </div>
                      <Slider className="mt-2" min={0.03} max={0.3} step={0.01} value={[risk.pauseOnDrawdown]} onValueChange={(v) => setRisk({ pauseOnDrawdown: v[0] })} />
                    </div>
                    <label className="flex items-center justify-between text-sm">
                      <span className="text-white">Trailing stops</span>
                      <Switch checked={risk.trailing} onCheckedChange={(v) => setRisk({ trailing: v })} />
                    </label>
                    <label className="flex items-center justify-between text-sm">
                      <span className="text-white">Volatility-based sizing</span>
                      <Switch checked={risk.volSizing} onCheckedChange={(v) => setRisk({ volSizing: v })} />
                    </label>
                  </div>
                </Panel>
              </Locked>
            </div>
          </div>

          <Panel title={`Closed by Autopilot (${closed.length})`}>
            <PositionsTable rows={closed} empty="Closed trades appear here when a target or stop is hit." />
          </Panel>
        </div>
      </Locked>
    </div>
  )
}
