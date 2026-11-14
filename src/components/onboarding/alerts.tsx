"use client"

import { DemoNote } from "@/components/app/demo-note"
import { BellRing, Mail, Send } from "lucide-react"
import { toast } from "sonner"
import { PhoneNotification } from "@/components/trading/notification"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { useDemo } from "@/lib/store"

export function sendTestAlert(channel: "telegram" | "email") {
  toast.custom(
    () => (
      <PhoneNotification
        channel={channel}
        title={channel === "telegram" ? "Copyra Signals" : "Copyra · Gmail"}
        body={
          <>
            <b className="text-white">Test alert:</b> Alex Trades opened a LONG on BTC. Entry, targets and stop inside.
          </>
        }
      />
    ),
    { duration: 4000 },
  )
}

export function AlertSettings() {
  const user = useDemo((s) => s.user)
  const alerts = useDemo((s) => s.alerts)
  const setAlerts = useDemo((s) => s.setAlerts)

  return (
    <div className="space-y-3">
      <DemoNote>Alerts arrive in the app in real time. Telegram and Gmail delivery is not available in the demo version; the previews show how they will look.</DemoNote>
      <div className="rounded-2xl border border-white/8 bg-card p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#229ED9] text-white">
            <Send className="size-5" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-white">Telegram</p>
            <p className="text-xs text-muted-foreground">Instant push from @CopyraSignalsBot</p>
          </div>
          <Switch checked={alerts.telegram} onCheckedChange={(v) => setAlerts({ telegram: v })} />
        </div>
        {alerts.telegram && (
          <div className="mt-3 flex gap-2">
            <Input value={alerts.telegramHandle} onChange={(e) => setAlerts({ telegramHandle: e.target.value })} placeholder="@your_handle" className="h-10 rounded-xl" />
            <Button variant="outline" onClick={() => sendTestAlert("telegram")}>
              <BellRing /> Test
            </Button>
          </div>
        )}
      </div>
      <div className="rounded-2xl border border-white/8 bg-card p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white">
            <Mail className="size-5 text-[#EA4335]" />
          </span>
          <div className="flex-1">
            <p className="font-semibold text-white">Gmail</p>
            <p className="text-xs text-muted-foreground">{user?.email ?? "your inbox"}</p>
          </div>
          <Switch checked={alerts.email} onCheckedChange={(v) => setAlerts({ email: v })} />
        </div>
        {alerts.email && (
          <div className="mt-3 flex justify-end">
            <Button variant="outline" onClick={() => sendTestAlert("email")}>
              <BellRing /> Send test email
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
