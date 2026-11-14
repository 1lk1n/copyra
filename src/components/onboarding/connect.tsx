"use client"

import { BadgeCheck, Check, ExternalLink, KeyRound, Loader2, Lock, ShieldCheck, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { toast } from "sonner"
import { BrandIcon } from "@/components/brand/brand-icon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { PLATFORMS, type Platform, type PlatformMarket } from "@/lib/config"
import { pct, usd } from "@/lib/format"
import { DemoNote } from "@/components/app/demo-note"
import { useDemo, type Connection } from "@/lib/store"
import { cn } from "@/lib/utils"
import { connectWallet, installUrl, phantomDeepLink } from "@/lib/wallet"

export function PlatformGrid({ onPick, className }: { onPick: (p: Platform) => void; className?: string }) {
  const [market, setMarket] = useState<PlatformMarket>("crypto")
  const connections = useDemo((s) => s.connections)
  return (
    <div className={className}>
      <div className="mb-4 inline-flex rounded-xl border border-white/8 bg-white/[0.02] p-1">
        {(["crypto", "stocks"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMarket(m)}
            className={cn("rounded-lg px-4 py-1.5 text-sm font-semibold", market === m ? "bg-white/10 text-white" : "text-muted-foreground")}
          >
            {m === "crypto" ? "Crypto exchanges" : "Stock brokers"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {PLATFORMS.filter((p) => p.market === market).map((p, i) => {
          const connected = connections.some((c) => c.id === p.id)
          return (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => onPick(p)}
              className={cn(
                "group relative flex flex-col items-center gap-3 rounded-2xl border bg-card p-4 text-center transition-all hover:-translate-y-0.5",
                connected ? "border-mint/40" : "border-white/8 hover:border-brand/40",
              )}
            >
              <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-12" />
              <span className="text-sm font-semibold text-white">{p.name}</span>
              <span className="text-[11px] text-muted-foreground">{connected ? "Connected" : p.auth === "wallet" ? "Live · sign to connect" : p.auth === "oauth" ? "One-click (simulated)" : "API key (simulated)"}</span>
              {p.auth === "wallet" && !connected && <span className="absolute top-2 left-2 rounded-full bg-mint/15 px-1.5 py-0.5 text-[9px] font-bold text-mint uppercase">Live</span>}
              {connected && <Check className="absolute top-2.5 right-2.5 size-4 text-mint" />}
            </motion.button>
          )
        })}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Phantom and Solflare connect for real (read-only, signature proves ownership). Other exchanges and brokers are not available in the demo version and add a simulated connection. Trademarks belong to their owners.
      </p>
    </div>
  )
}

type Stage = "form" | "working" | "verify" | "done"

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`

/** Real wallet connection: approve in the wallet, sign an ownership message, read balances from Solana mainnet. */
function WalletFlow({ platform: p, purpose, onDone }: { platform: Platform; purpose: "follower" | "trader"; onDone: () => void }) {
  const setTraderVerified = useDemo((s) => s.setTraderVerified)
  const [step, setStep] = useState<"idle" | "approve" | "sign" | "verify" | "done" | "missing">("idle")
  const [conn, setConn] = useState<Connection | null>(null)
  const [error, setError] = useState<string | null>(null)

  const start = async () => {
    setError(null)
    try {
      const c = await connectWallet(p.id, setStep)
      useDemo.setState((s) => ({ connections: [...s.connections.filter((x) => x.id !== c.id), c] }))
      if (purpose === "trader") setTraderVerified()
      setConn(c)
      setStep("done")
      toast.success(`${p.name} verified`, { description: `${short(c.address ?? "")} · ${usd(c.balance)}` })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      if (msg === "NO_WALLET") return setStep("missing")
      setError(/reject|denied|cancel/i.test(msg) ? "Request cancelled in the wallet." : msg)
      setStep("idle")
    }
  }

  if (step === "missing")
    return (
      <div className="space-y-3 py-2 text-center">
        <p className="font-semibold text-white">{p.name} is not installed in this browser</p>
        <p className="text-sm text-muted-foreground">Install the extension, then reload this page. On a phone, open Copyra inside the {p.name} app.</p>
        <div className="grid gap-2">
          <Button asChild variant="outline">
            <a href={installUrl(p.id)} target="_blank" rel="noreferrer">
              Get {p.name} <ExternalLink />
            </a>
          </Button>
          {p.id === "phantom" && (
            <Button asChild variant="ghost">
              <a href={typeof window !== "undefined" ? phantomDeepLink() : "#"}>Open in the Phantom app</a>
            </Button>
          )}
        </div>
      </div>
    )

  if (step === "done" && conn)
    return (
      <div className="flex flex-col items-center py-2 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-mint/15">
          <BadgeCheck className="size-9 text-mint" />
        </span>
        <p className="mt-4 text-lg font-bold text-white">Ownership verified</p>
        <p className="font-mono text-xs text-muted-foreground">{conn.address}</p>
        <div className="mt-4 grid w-full grid-cols-3 gap-2">
          {[
            ["SOL", (conn.meta?.sol ?? 0).toFixed(4)],
            ["USDC", (conn.meta?.usdc ?? 0).toFixed(2)],
            [purpose === "trader" ? "On-chain txs" : "Value", purpose === "trader" ? String(conn.meta?.txCount ?? 0) : usd(conn.balance)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-secondary py-2.5">
              <p className="text-[10px] text-muted-foreground uppercase">{k}</p>
              <p className="font-bold text-white tabular-nums">{v}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Read live from Solana mainnet.{" "}
          {purpose === "trader"
            ? conn.meta?.firstTx
              ? `On-chain history since ${new Date(conn.meta.firstTx).toLocaleDateString("en-US", { month: "short", year: "numeric" })}.`
              : "No on-chain history yet."
            : "Copied trades run as paper trades in the demo version; nothing is sent from your wallet."}
        </p>
        <Button className="mt-5 w-full" variant="mint" onClick={onDone}>
          Done
        </Button>
      </div>
    )

  const busy = step !== "idle"
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-xl bg-secondary p-3 text-sm">
        <p className="text-xs font-semibold text-muted-foreground uppercase">What happens</p>
        {(
          [
            ["approve", "Approve the connection in " + p.name],
            ["sign", "Sign a one-time message (no transaction, no fee)"],
            ["verify", "Copyra checks the signature and reads your balances"],
          ] as const
        ).map(([k, label], i) => {
          const order = ["approve", "sign", "verify"]
          const done = busy && order.indexOf(step) > i
          const active = step === k
          return (
            <div key={k} className="flex items-center gap-2 text-white/90">
              {done ? <Check className="size-4 text-mint" /> : active ? <Loader2 className="size-4 animate-spin text-brand-light" /> : <ShieldCheck className="size-4 text-muted-foreground" />}
              {label}
            </div>
          )
        })}
        <div className="flex items-center gap-2 text-white/50">
          <Lock className="size-4" /> Copyra can never move funds from your wallet
        </div>
      </div>
      {error && <p className="text-sm text-loss">{error}</p>}
      <Button size="lg" className="w-full" onClick={start} disabled={busy}>
        {busy ? (step === "approve" ? `Waiting for ${p.name}…` : step === "sign" ? "Sign the message in your wallet…" : "Verifying…") : `Connect ${p.name}`}
      </Button>
    </div>
  )
}

export function ConnectDialog({ platform, onClose, purpose = "follower" }: { platform: Platform | null; onClose: () => void; purpose?: "follower" | "trader" }) {
  const connect = useDemo((s) => s.connect)
  const setTraderVerified = useDemo((s) => s.setTraderVerified)
  const [stage, setStage] = useState<Stage>("form")
  const [canTrade, setCanTrade] = useState(purpose === "follower")
  const [key, setKey] = useState("")
  const [progress, setProgress] = useState(0)
  const [balance] = useState(() => Math.round(2000 + Math.random() * 12000))

  const p = platform
  const close = () => {
    onClose()
    setTimeout(() => {
      setStage("form")
      setProgress(0)
      setKey("")
    }, 300)
  }

  const run = () => {
    if (!p) return
    setStage("working")
    setTimeout(() => {
      connect({ id: p.id, mode: p.auth, canTrade, balance })
      if (purpose === "trader") {
        setStage("verify")
        let v = 0
        const id = setInterval(() => {
          v += 4 + Math.random() * 8
          setProgress(Math.min(100, v))
          if (v >= 100) {
            clearInterval(id)
            setTraderVerified()
            setStage("done")
          }
        }, 160)
      } else {
        setStage("done")
        toast.success(`${p.name} connected`, { description: canTrade ? "Ready for one-tap execution and Autopilot." : "Read-only connection." })
      }
    }, 1600)
  }

  return (
    <Dialog open={!!p} onOpenChange={(o) => !o && close()}>
      <DialogContent className="border-white/10 bg-popover sm:max-w-md" data-lenis-prevent>
        {p && (
          <>
            <div className="flex items-center gap-3">
              <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-12" />
              <div>
                <DialogTitle className="text-lg text-white">Connect {p.name}</DialogTitle>
                <DialogDescription>
                  {purpose === "trader" ? "Prove your track record with read-only access." : "Execute signals on your own account. Funds never leave it."}
                </DialogDescription>
              </div>
            </div>
            {p.auth === "wallet" ? (
              <WalletFlow platform={p} purpose={purpose} onDone={close} />
            ) : (
            <AnimatePresence mode="wait">
              {stage === "form" && (
                <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
                  {p.auth === "api" && (
                    <div className="space-y-2">
                      <Input value={key} onChange={(e) => setKey(e.target.value)} placeholder="API key" className="h-11 rounded-xl font-mono text-xs" />
                      <Input type="password" placeholder="API secret" className="h-11 rounded-xl font-mono text-xs" />
                      <a className="flex items-center gap-1 text-xs text-brand-light" href="#" onClick={(e) => e.preventDefault()}>
                        How to create a {p.name} API key <ExternalLink className="size-3" />
                      </a>
                    </div>
                  )}
                  <div className="space-y-2 rounded-xl bg-secondary p-3 text-sm">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Permissions</p>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-white">
                        <ShieldCheck className="size-4 text-mint" /> Read balances and history
                      </span>
                      <span className="text-xs text-mint">Required</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-white">
                        <KeyRound className="size-4 text-brand-light" /> Place trades {purpose === "follower" ? "(for Autopilot)" : ""}
                      </span>
                      <Switch checked={canTrade} onCheckedChange={setCanTrade} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-white/50">
                        <Lock className="size-4" /> Withdrawals
                      </span>
                      <span className="flex items-center gap-1 text-xs text-loss">
                        <X className="size-3" /> Never
                      </span>
                    </div>
                  </div>
                  <DemoNote>Not available in the demo version. This adds a simulated {p.name} connection so you can explore. Phantom connects for real.</DemoNote>
                  <Button size="lg" className="w-full" onClick={run}>
                    {p.auth === "oauth" ? `Continue with ${p.name}` : "Connect securely"} (simulated)
                  </Button>
                </motion.div>
              )}
              {stage === "working" && (
                <motion.div key="working" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-8 text-center">
                  <Loader2 className="size-8 animate-spin text-brand-light" />
                  <p className="mt-4 font-semibold text-white">{p.auth === "oauth" ? `Waiting for ${p.name} authorization…` : "Checking your key…"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Encrypted end to end. Withdrawal permission is rejected automatically.</p>
                </motion.div>
              )}
              {stage === "verify" && (
                <motion.div key="verify" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-4">
                  <p className="font-semibold text-white">Importing your trade history…</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-linear-to-r from-brand to-mint transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <ul className="mt-4 space-y-2 text-sm">
                    {[
                      ["Trades imported", `${Math.round(progress * 6.1)}`],
                      ["Months of history", `${Math.round(progress * 0.14)}`],
                      ["Computing returns and drawdown", progress > 70 ? "Done" : "…"],
                    ].map(([k, v]) => (
                      <li key={k} className="flex justify-between rounded-lg bg-secondary px-3 py-2">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-semibold text-white tabular-nums">{v}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
              {stage === "done" && (
                <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-4 text-center">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 15 }} className="flex size-16 items-center justify-center rounded-full bg-mint/15">
                    <BadgeCheck className="size-9 text-mint" />
                  </motion.span>
                  {purpose === "trader" ? (
                    <>
                      <p className="mt-4 text-lg font-bold text-white">Track record verified</p>
                      <div className="mt-4 grid w-full grid-cols-3 gap-2">
                        {[
                          ["Trades", "612"],
                          ["1Y return", pct(0.64, { sign: true, decimals: 0 })],
                          ["Win rate", "61%"],
                        ].map(([k, v]) => (
                          <div key={k} className="rounded-xl bg-secondary py-2.5">
                            <p className="text-[10px] text-muted-foreground uppercase">{k}</p>
                            <p className="font-bold text-white">{v}</p>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">You now have the Verified badge and a place on the leaderboard.</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-4 text-lg font-bold text-white">{p.name} connected</p>
                      <p className="text-sm text-muted-foreground">Available balance {usd(balance)}</p>
                    </>
                  )}
                  <Button className="mt-6 w-full" variant="mint" onClick={close}>
                    Done
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
