"use client"

import { Bot, Lock, Sparkles } from "lucide-react"
import { useMemo } from "react"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Stagger, StaggerItem } from "@/components/motion/primitives"
import { SideTag } from "@/components/trading/bits"
import { AssetBadge } from "@/components/trading/live"
import { Button } from "@/components/ui/button"
import { hasPlan, planById, type PlanId } from "@/lib/config"
import { ago, pct, price as fmtPrice, usd } from "@/lib/format"
import { traderById } from "@/lib/mock/traders"
import { usePrices } from "@/lib/prices"
import { useDemo, type Position } from "@/lib/store"
import { useNow } from "@/lib/use-now"
import { cn } from "@/lib/utils"

export function PageHeader({ title, sub, actions, eyebrow }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2 text-mint">{eyebrow}</p>}
        <h1 className="text-2xl font-bold text-white md:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function StatTiles({ items, className }: { items: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: typeof Bot }[]; className?: string }) {
  return (
    <Stagger onMount className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {items.map((s) => (
        <StaggerItem key={s.label} className="rounded-2xl border border-white/8 bg-card p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {s.icon && <s.icon className="size-3.5" />}
            {s.label}
          </p>
          <div className="mt-1.5 font-display text-xl font-bold text-white tabular-nums md:text-2xl">{s.value}</div>
          {s.sub && <div className="mt-0.5 text-xs">{s.sub}</div>}
        </StaggerItem>
      ))}
    </Stagger>
  )
}

export function Panel({ title, action, children, className }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-white/8 bg-card p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-base font-bold text-white">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Never dead-end: explains the benefit and offers the upgrade. */
export function Locked({ needed, benefit, children, className }: { needed: PlanId; benefit: string; children: React.ReactNode; className?: string }) {
  const plan = useDemo((s) => s.plan)
  const setPlan = useDemo((s) => s.setPlan)
  if (hasPlan(plan, needed)) return <>{children}</>
  const p = planById(needed)!
  return (
    <div className={cn("relative min-h-[320px] overflow-hidden rounded-2xl", className)}>
      <div className="pointer-events-none blur-[3px] select-none" aria-hidden>
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-navy/60 p-6 backdrop-blur-[2px]">
        <div className="max-w-sm rounded-2xl border border-brand/40 bg-popover p-5 text-center shadow-glow">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-brand/20">
            {needed === "pro" ? <Sparkles className="size-5 text-brand-light" /> : <Lock className="size-5 text-brand-light" />}
          </span>
          <p className="mt-3 font-display font-bold text-white">Included in {p.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{benefit}</p>
          <Button className="mt-4 w-full" variant="hero" onClick={() => setPlan(needed)}>
            Upgrade to {p.name} · ${p.price}/mo
          </Button>
        </div>
      </div>
    </div>
  )
}

export const positionPnl = (p: Position, price: number) => {
  if (p.status === "closed") return { pnl: p.pnl ?? 0, ret: (p.pnl ?? 0) / p.size }
  const ret = p.side === "long" ? price / p.entry - 1 : p.entry / price - 1
  return { pnl: p.size * ret, ret }
}

export function usePortfolio() {
  const positions = useDemo((s) => s.positions)
  const balance = useDemo((s) => s.balance)
  const connections = useDemo((s) => s.connections)
  const prices = usePrices((s) => s.prices)
  return useMemo(() => {
    const open = positions.filter((p) => p.status === "open")
    const closed = positions.filter((p) => p.status === "closed")
    const unrealized = open.reduce((s, p) => s + positionPnl(p, prices[p.symbol]).pnl, 0)
    const realized = closed.reduce((s, p) => s + (p.pnl ?? 0), 0)
    const connected = connections.reduce((s, c) => s + c.balance, 0)
    const invested = open.reduce((s, p) => s + p.size, 0)
    const total = balance + connected + unrealized + realized
    const wins = closed.filter((p) => (p.pnl ?? 0) > 0).length
    return { open, closed, unrealized, realized, connected, invested, total, winRate: closed.length ? wins / closed.length : 0 }
  }, [positions, balance, connections, prices])
}

export function PositionsTable({ rows, empty = "No positions yet." }: { rows: Position[]; empty?: string }) {
  const prices = usePrices((s) => s.prices)
  const close = useDemo((s) => s.closePosition)
  const now = useNow()
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="text-left text-[11px] tracking-wider text-muted-foreground uppercase">
            <th className="px-2 py-2 font-semibold">Asset</th>
            <th className="px-2 py-2 font-semibold">Trader</th>
            <th className="px-2 py-2 text-right font-semibold">Size</th>
            <th className="px-2 py-2 text-right font-semibold">Entry</th>
            <th className="px-2 py-2 text-right font-semibold">{rows[0].status === "open" ? "Price" : "Exit"}</th>
            <th className="px-2 py-2 text-right font-semibold">P&L</th>
            <th className="px-2 py-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const t = traderById(p.traderId)
            const price = p.status === "open" ? prices[p.symbol] : (p.exit ?? 0)
            const { pnl, ret } = positionPnl(p, prices[p.symbol])
            return (
              <tr key={p.id} className="border-t border-white/5">
                <td className="px-2 py-3">
                  <div className="flex items-center gap-2.5">
                    <AssetBadge symbol={p.symbol} />
                    <div>
                      <p className="flex items-center gap-1.5 font-semibold text-white">
                        {p.symbol} <SideTag side={p.side} />
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {p.auto ? "Autopilot" : "Manual"} · {p.status === "closed" && p.exitReason && p.exitReason !== "manual" ? (p.exitReason === "target" ? "target hit" : "stop hit") : ago(Math.max(0, now - (p.closedAt ?? p.openedAt)) / 1000)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-2">
                    <TraderAvatar trader={t} size={24} />
                    <span className="text-white/85">{t.name}</span>
                  </div>
                </td>
                <td className="px-2 py-3 text-right text-white tabular-nums">{usd(p.size)}</td>
                <td className="px-2 py-3 text-right text-muted-foreground tabular-nums">{fmtPrice(p.entry)}</td>
                <td className="px-2 py-3 text-right text-white tabular-nums">{fmtPrice(price)}</td>
                <td className="px-2 py-3 text-right">
                  <p className={cn("font-semibold tabular-nums", pnl >= 0 ? "text-mint" : "text-loss")}>{usd(pnl, { sign: true, decimals: true })}</p>
                  <p className={cn("text-[11px] tabular-nums", pnl >= 0 ? "text-mint/70" : "text-loss/70")}>{pct(ret, { sign: true, decimals: 2 })}</p>
                </td>
                <td className="px-2 py-3 text-right">
                  {p.status === "open" && (
                    <Button size="sm" variant="outline" onClick={() => close(p.id, prices[p.symbol])}>
                      Close
                    </Button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
