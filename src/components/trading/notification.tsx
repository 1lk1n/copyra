import { Mail, Send } from "lucide-react"
import { cn } from "@/lib/utils"

/** Phone-style push notification (Telegram or Gmail look). */
export function PhoneNotification({
  channel = "telegram",
  title,
  body,
  time = "now",
  className,
}: {
  channel?: "telegram" | "email"
  title: string
  body: React.ReactNode
  time?: string
  className?: string
}) {
  return (
    <div className={cn("w-full max-w-sm rounded-2xl border border-white/10 bg-[#141530]/95 p-3 shadow-2xl backdrop-blur-xl", className)}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl text-white",
            channel === "telegram" ? "bg-[#229ED9]" : "bg-white",
          )}
        >
          {channel === "telegram" ? <Send className="size-4 -translate-x-px" /> : <Mail className="size-4 text-[#EA4335]" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold text-white">{title}</p>
            <span className="text-[11px] text-muted-foreground">{time}</span>
          </div>
          <div className="mt-0.5 text-[13px] leading-snug text-white/80">{body}</div>
        </div>
      </div>
    </div>
  )
}
