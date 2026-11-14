"use client"

import { Bot, Mail, Send, Sparkles, X } from "lucide-react"
import { toast } from "sonner"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { SideTag } from "@/components/trading/bits"
import { Button } from "@/components/ui/button"
import { executeSignal } from "@/lib/engine"
import { price as fmtPrice } from "@/lib/format"
import { targetsOf, type Signal } from "@/lib/mock/signals"
import { traderById } from "@/lib/mock/traders"

export function SignalToast({ id, signal, channel, auto, pro }: { id: string | number; signal: Signal; channel: "telegram" | "email"; auto: boolean; pro: boolean }) {
  const t = traderById(signal.traderId)
  const entry = signal.entry ?? 0
  const tg = targetsOf(signal, entry)
  return (
    <div className="w-[356px] rounded-2xl border border-white/10 bg-[#141530]/95 p-3.5 text-left shadow-2xl backdrop-blur-xl">
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        {channel === "telegram" ? (
          <span className="flex size-5 items-center justify-center rounded-md bg-[#229ED9] text-white">
            <Send className="size-3" />
          </span>
        ) : (
          <span className="flex size-5 items-center justify-center rounded-md bg-white">
            <Mail className="size-3 text-[#EA4335]" />
          </span>
        )}
        {channel === "telegram" ? "Telegram · Copyra Signals" : "Gmail · Copyra"} · now
        <button onClick={() => toast.dismiss(id)} className="ml-auto hover:text-white" aria-label="Dismiss">
          <X className="size-3.5" />
        </button>
      </div>
      <div className="mt-2.5 flex items-center gap-2.5">
        <TraderAvatar trader={t} size={32} verified />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{t.name}</p>
          <p className="text-xs text-muted-foreground">New signal</p>
        </div>
        <span className="font-display text-lg font-bold text-white">{signal.symbol}</span>
        <SideTag side={signal.side} />
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[11px]">
        <div className="rounded-lg bg-white/5 py-1.5">
          <p className="text-muted-foreground">Entry</p>
          <p className="font-semibold text-white tabular-nums">{fmtPrice(entry)}</p>
        </div>
        <div className="rounded-lg bg-white/5 py-1.5">
          <p className="text-muted-foreground">Target</p>
          <p className="font-semibold text-mint tabular-nums">{fmtPrice(tg.tp1)}</p>
        </div>
        <div className="rounded-lg bg-white/5 py-1.5">
          <p className="text-muted-foreground">Stop</p>
          <p className="font-semibold text-loss tabular-nums">{fmtPrice(tg.sl)}</p>
        </div>
      </div>
      {pro && (
        <p className="mt-2.5 flex gap-1.5 rounded-lg bg-brand/10 p-2 text-[11px] leading-snug text-white/85">
          <Sparkles className="mt-px size-3 shrink-0 text-brand-light" />
          <span>
            <b className="text-brand-light">Copilot:</b> {signal.copilot}
          </span>
        </p>
      )}
      <div className="mt-3">
        {auto ? (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-mint">
            <Bot className="size-3.5" /> Autopilot is copying this trade…
          </p>
        ) : (
          <Button
            size="sm"
            variant="mint"
            className="w-full"
            onClick={() => {
              const size = executeSignal(signal, false)
              toast.dismiss(id)
              toast.success(`Executed ${signal.side} ${signal.symbol}`, { description: `$${size} on your connected account` })
            }}
          >
            Execute in one tap
          </Button>
        )}
      </div>
    </div>
  )
}
