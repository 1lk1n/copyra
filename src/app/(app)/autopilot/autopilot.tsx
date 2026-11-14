"use client"

import { Activity, Bot, Pause, Play, ShieldCheck, Sparkles, TrendingDown } from "lucide-react"
import { toast } from "sonner"
import { Locked, Panel, PageHeader, PositionsTable, StatTiles } from "@/components/app/ui"
import { BrandIcon } from "@/components/brand/brand-icon"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { hasPlan, platformById } from "@/lib/config"
import { pct, usd } from "@/lib/format"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"

export function Autopilot() {
  const plan = useDemo((s) => s.plan)
  const following = useDemo((s) => s.following)
  const positions = useDemo((s) => s.positions)
  const connections = useDemo((s) => s.connections)
  const risk = useDemo((s) => s.riskGuard)
  const setRisk = useDemo((s) => s.setRiskGuard)
  const setAutopilot = useDemo((s) => s.setAutopilot)
  const setAllocation = useDemo((s) => s.setAllocation)
  const enabled = hasPlan(plan, "auto")
  const active = following.filter((f) => f.autopilot).length
  const autoTrades = positions.filter((p) => p.auto)
  const allOn = enabled && active > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Autopilot"
        sub="Trades from the traders you choose, placed on your connected accounts within your limits."
        actions={
          enabled && (
            <Button
              variant={allOn ? "outline" : "mint"}
              onClick={() => {
                following.forEach((f) => setAutopilot(f.traderId, !allOn))
                toast(allOn ? "Autopilot paused for all traders" : "Autopilot running")
              }}
            >
              {allOn ? <Pause /> : <Play />} {allOn ? "Pause all" : "Start Autopilot"}
            </Button>
          )
        }
      />

      <Locked needed="auto" benefit="Autopilot places your traders’ trades for you, around the clock, so you don’t have to sit in front of the screen.">
        <div className="space-y-6">
          <StatTiles
            items={[
              { label: "Status", icon: Activity, value: <span className={allOn ? "text-mint" : "text-muted-foreground"}>{allOn ? "Running" : "Paused"}</span>, sub: <span className="text-muted-foreground">{active} traders active</span> },
              { label: "Trades copied", icon: Bot, value: autoTrades.length, sub: <span className="text-muted-foreground">all time</span> },
              { label: "Daily cap", icon: ShieldCheck, value: usd(risk.dailyCap), sub: <span className="text-muted-foreground">max new exposure per day</span> },
              { label: "Auto-pause", icon: TrendingDown, value: `−${pct(risk.pauseOnDrawdown, { decimals: 0 })}`, sub: <span className="text-muted-foreground">drawdown per trader</span> },
            ]}
          />

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <Panel title="Traders on Autopilot">
              {!following.length && <p className="py-4 text-sm text-muted-foreground">Follow traders on Discover to copy them.</p>}
              <div className="space-y-3">
                {following.map((f) => {
                  const t = traderById(f.traderId)
                  return (
                    <div key={f.traderId} className="rounded-xl bg-secondary/70 p-4">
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
                        <p className="mt-1.5 text-[11px] text-muted-foreground">Each copied trade uses up to 25% of this allocation ({usd(f.allocation * 0.25)}).</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Panel>

            <div className="space-y-6">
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
                    <p className="mb-2 text-sm text-muted-foreground">Execute on</p>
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

          <Panel title="Execution log">
            <PositionsTable rows={autoTrades} empty="No copied trades yet. New signals from your traders will appear here." />
          </Panel>
        </div>
      </Locked>
    </div>
  )
}
