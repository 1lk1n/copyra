"use client"

import { ArrowRight, Bot, Compass, LineChart, Mail, PiggyBank, Send, Sparkles, Target, Wallet } from "lucide-react"
import Link from "next/link"
import { useMemo } from "react"
import { Panel, PageHeader, PositionsTable, StatTiles, usePortfolio } from "@/components/app/ui"
import { SignalList } from "@/components/app/signal-list"
import { AutopilotStatusBar } from "@/components/app/autopilot-live"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { AnimatedNumber } from "@/components/motion/primitives"
import { Delta, LiveDot } from "@/components/trading/bits"
import { EquityChart } from "@/components/trading/equity-chart"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { hasPlan, planById } from "@/lib/config"
import { pct, usd } from "@/lib/format"
import { traderById } from "@/lib/mock/traders"
import { levelOf, useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

export function Dashboard() {
  const user = useDemo((s) => s.user)!
  const following = useDemo((s) => s.following)
  const plan = useDemo((s) => s.plan)
  const alerts = useDemo((s) => s.alerts)
  const xp = useDemo((s) => s.xp)
  const setAutopilot = useDemo((s) => s.setAutopilot)
  const setPlan = useDemo((s) => s.setPlan)
  const pf = usePortfolio()
  const level = levelOf(xp)

  // Portfolio curve: allocation-weighted blend of followed traders' last year.
  const equity = useMemo(() => {
    const list = following.length ? following : [{ traderId: "t1", allocation: 1 }]
    const w = list.reduce((s, f) => s + f.allocation, 0)
    return Array.from({ length: 365 }, (_, i) => list.reduce((s, f) => s + (traderById(f.traderId).equity[i] * f.allocation) / w, 0))
  }, [following])

  const first = user.name.split(" ")[0]

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good to see you, ${first}`}
        sub="Here’s what your traders are doing right now."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/discover">
                <Compass /> Discover traders
              </Link>
            </Button>
            <Button asChild>
              <Link href="/wallet">
                <Wallet /> Deposit
              </Link>
            </Button>
          </>
        }
      />

      <AutopilotStatusBar />

      <StatTiles
        items={[
          { label: "Portfolio value", icon: PiggyBank, value: <AnimatedNumber value={pf.total} format={(n) => usd(n, { decimals: true })} />, sub: <Delta value={(pf.unrealized + pf.realized) / Math.max(1, pf.total - pf.unrealized - pf.realized)} decimals={2} /> },
          { label: "Open P&L", icon: LineChart, value: <span className={pf.unrealized >= 0 ? "text-mint" : "text-loss"}>{usd(pf.unrealized, { sign: true, decimals: true })}</span>, sub: <span className="text-muted-foreground">{pf.open.length} open positions</span> },
          { label: "Realized P&L", icon: Target, value: <span className={pf.realized >= 0 ? "text-mint" : "text-loss"}>{usd(pf.realized, { sign: true, decimals: true })}</span>, sub: <span className="text-muted-foreground">{pf.closed.length} closed trades</span> },
          { label: "Win rate", icon: Sparkles, value: pct(pf.winRate, { decimals: 0 }), sub: <span className="text-muted-foreground">Following {following.length} traders</span> },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Performance of the traders you follow" action={<span className="text-[11px] text-muted-foreground">Allocation-weighted · <span className="text-warn">sample track records</span></span>}>
          <EquityChart equity={equity} height={240} />
        </Panel>
        <Panel
          title={
            <span className="flex items-center gap-2">
              <LiveDot /> Live signals
            </span>
          }
          action={
            <Link href="/signals" className="text-xs text-brand-light hover:text-white">
              View all
            </Link>
          }
        >
          <SignalList max={5} />
        </Panel>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Your positions"
          action={
            <Link href="/autopilot" className="flex items-center gap-1 text-xs text-brand-light hover:text-white">
              <Bot className="size-3.5" /> Autopilot settings
            </Link>
          }
        >
          <Tabs defaultValue="open">
            <TabsList>
              <TabsTrigger value="open">Open ({pf.open.length})</TabsTrigger>
              <TabsTrigger value="closed">History ({pf.closed.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="open" className="mt-3">
              <PositionsTable rows={pf.open} empty="No open positions. Execute a signal or turn on Autopilot." />
            </TabsContent>
            <TabsContent value="closed" className="mt-3">
              <PositionsTable rows={pf.closed} empty="No closed trades yet." />
            </TabsContent>
          </Tabs>
        </Panel>

        <div className="space-y-6">
          <Panel
            title="Traders you follow"
            action={
              <Link href="/discover" className="text-xs text-brand-light hover:text-white">
                Find more
              </Link>
            }
          >
            {following.length === 0 && <p className="py-4 text-sm text-muted-foreground">You’re not following anyone yet.</p>}
            <div className="space-y-2">
              {following.map((f) => {
                const t = traderById(f.traderId)
                return (
                  <div key={f.traderId} className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2.5">
                    <Link href={`/discover/${t.slug}`} transitionTypes={["nav-forward"]}>
                      <TraderAvatar trader={t} size={34} verified />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{t.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {usd(f.allocation)} allocated · <span className="text-mint">{pct(t.roi.d30, { sign: true })}</span> 30d
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <Switch
                        checked={f.autopilot && hasPlan(plan, "auto")}
                        disabled={!hasPlan(plan, "auto")}
                        onCheckedChange={(v) => setAutopilot(f.traderId, v)}
                        aria-label={`Autopilot for ${t.name}`}
                      />
                      <span className="text-[10px] text-muted-foreground">Autopilot</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>

          <Panel title="Alerts">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className={cn("flex items-center gap-2 rounded-xl px-3 py-2.5", alerts.telegram ? "bg-[#229ED9]/15 text-white" : "bg-secondary text-muted-foreground")}>
                <Send className="size-4 text-[#5BC0F0]" /> Telegram {alerts.telegram ? "on" : "off"}
              </div>
              <div className={cn("flex items-center gap-2 rounded-xl px-3 py-2.5", alerts.email ? "bg-white/10 text-white" : "bg-secondary text-muted-foreground")}>
                <Mail className="size-4 text-[#EA4335]" /> Gmail {alerts.email ? "on" : "off"}
              </div>
            </div>
          </Panel>

          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display font-bold text-white">
                  Level {level.index} · {level.name}
                </p>
                <p className="text-xs text-muted-foreground">{level.next ? `${level.toNext} XP to ${level.next}` : "Max level"}</p>
              </div>
              <span className="font-display text-2xl font-bold text-mint">{xp} XP</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-mint transition-all duration-700" style={{ width: `${level.progress * 100}%` }} />
            </div>
            <Link href="/courses" className="mt-3 flex items-center gap-1 text-xs text-brand-light hover:text-white">
              Earn XP with courses <ArrowRight className="size-3" />
            </Link>
          </Panel>

          {plan !== "pro" && (
            <div className="relative overflow-hidden rounded-2xl border border-brand/40 bg-linear-to-br from-brand-deep/50 to-card p-5">
              <Sparkles className="size-5 text-brand-light" />
              <p className="mt-3 font-display font-bold text-white">{plan === "auto" ? "Go Pro: your own trading desk" : "Let Autopilot trade for you"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {plan === "auto"
                  ? "Copilot AI explains every trade, Smart Risk Guard pauses traders on drawdown, and Strategy Lab backtests before you commit."
                  : "Stop watching the screen. Autopilot copies every trade from the traders you choose, within your limits."}
              </p>
              <Button className="mt-4" variant="hero" onClick={() => setPlan(plan === "auto" ? "pro" : "auto")}>
                Upgrade to {planById(plan === "auto" ? "pro" : "auto")!.name}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
