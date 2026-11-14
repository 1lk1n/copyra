"use client"

import { ArrowDownLeft, ArrowUpRight, Link2, Plus, RefreshCw, Unlink, Wallet as WalletIcon } from "lucide-react"
import { DemoNote, LiveBadge, SimBadge } from "@/components/app/demo-note"
import { refreshWallet } from "@/lib/actions/wallet"
import { useState } from "react"
import { toast } from "sonner"
import { Panel, PageHeader, StatTiles, usePortfolio } from "@/components/app/ui"
import { BrandIcon } from "@/components/brand/brand-icon"
import { ConnectDialog, PlatformGrid } from "@/components/onboarding/connect"
import { DepositForm } from "@/components/onboarding/deposit"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { platformById, type Platform } from "@/lib/config"
import { usd } from "@/lib/format"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

export function Wallet() {
  const role = useDemo((s) => s.user?.role ?? "follower")
  const balance = useDemo((s) => s.balance)
  const connections = useDemo((s) => s.connections)
  const txns = useDemo((s) => s.txns)
  const disconnect = useDemo((s) => s.disconnect)
  const pf = usePortfolio()
  const [deposit, setDeposit] = useState(false)
  const [connectOpen, setConnectOpen] = useState(false)
  const [picked, setPicked] = useState<Platform | null>(null)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wallet"
        sub="Your Copyra balance and the accounts you’ve connected. Copyra never holds withdrawal access."
        actions={
          <>
            <Button variant="outline" onClick={() => setConnectOpen(true)}>
              <Link2 /> Connect platform
            </Button>
            <Button variant="mint" onClick={() => setDeposit(true)}>
              <Plus /> Deposit
            </Button>
          </>
        }
      />
      <DemoNote>Deposits and card payments are simulations: no real money moves in the demo version. Your account trades with $10,000 of demo funds.</DemoNote>
      <StatTiles
        items={[
          { label: "Total value", icon: WalletIcon, value: usd(pf.total, { decimals: true }) },
          { label: "Copyra balance", value: usd(balance, { decimals: true }), sub: <span className="text-muted-foreground">Demo funds for paper trading</span> },
          { label: "Connected accounts", value: usd(pf.connected), sub: <span className="text-muted-foreground">{connections.length} platforms</span> },
          { label: "In open trades", value: usd(pf.invested), sub: <span className="text-muted-foreground">{pf.open.length} positions</span> },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Connected platforms">
          <div className="space-y-2">
            {connections.map((c) => {
              const p = platformById(c.id)!
              return (
                <div key={c.id} className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-3">
                  <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 font-semibold text-white">
                      {p.name} {c.mode === "wallet" ? <LiveBadge>Ownership verified</LiveBadge> : <SimBadge />}
                    </p>
                    {c.mode === "wallet" && c.address ? (
                      <p className="truncate text-xs text-muted-foreground">
                        <a href={`https://solscan.io/account/${c.address}`} target="_blank" rel="noreferrer" className="font-mono hover:text-white">
                          {c.address.slice(0, 4)}…{c.address.slice(-4)}
                        </a>{" "}
                        · {(c.meta?.sol ?? 0).toFixed(4)} SOL · {(c.meta?.usdc ?? 0).toFixed(2)} USDC · mainnet, read-only
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {c.mode === "oauth" ? "OAuth" : "API key"} · {c.canTrade ? (role === "trader" ? "Verified · trading" : "Trading enabled") : "Read-only"} · not available in the demo version
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-white tabular-nums">{usd(c.balance)}</span>
                  {c.mode === "wallet" && (
                    <button
                      onClick={async () => {
                        const r = await refreshWallet(c.id)
                        if (!r.ok) return toast.error(r.error)
                        useDemo.setState((s) => ({ connections: s.connections.map((x) => (x.id === c.id ? r.data : x)) }))
                        toast.success("Balances refreshed from Solana")
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-white/5 hover:text-white"
                      aria-label="Refresh balances"
                    >
                      <RefreshCw className="size-4" />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      disconnect(c.id)
                      toast(`${p.name} disconnected`)
                    }}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-white/5 hover:text-loss"
                    aria-label={`Disconnect ${p.name}`}
                  >
                    <Unlink className="size-4" />
                  </button>
                </div>
              )
            })}
            {!connections.length && <p className="py-4 text-sm text-muted-foreground">No platforms connected yet.</p>}
          </div>
        </Panel>

        <Panel title="Transactions">
          {!txns.length && <p className="py-4 text-sm text-muted-foreground">No transactions yet.</p>}
          <ul className="divide-y divide-white/5">
            {txns.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <span className={cn("flex size-9 items-center justify-center rounded-xl", t.amount >= 0 ? "bg-mint/15 text-mint" : "bg-white/5 text-muted-foreground")}>
                  {t.amount >= 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white capitalize">{t.type}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.method} · {new Date(t.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                </div>
                <span className={cn("font-semibold tabular-nums", t.amount >= 0 ? "text-mint" : "text-white")}>{usd(t.amount, { sign: true, decimals: true })}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Dialog open={deposit} onOpenChange={setDeposit}>
        <DialogContent className="border-white/10 bg-popover sm:max-w-lg">
          <DialogTitle className="text-white">Deposit funds</DialogTitle>
          <DialogDescription>Processed by our regulated payment partner.</DialogDescription>
          <DepositForm onDone={() => setTimeout(() => setDeposit(false), 600)} />
        </DialogContent>
      </Dialog>

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="border-white/10 bg-popover sm:max-w-2xl">
          <DialogTitle className="text-white">Connect a platform</DialogTitle>
          <DialogDescription>Read and trade only. Withdrawals are never enabled.</DialogDescription>
          <PlatformGrid
            onPick={(p) => {
              setConnectOpen(false)
              setPicked(p)
            }}
          />
        </DialogContent>
      </Dialog>
      <ConnectDialog platform={picked} onClose={() => setPicked(null)} purpose={role} />
    </div>
  )
}
