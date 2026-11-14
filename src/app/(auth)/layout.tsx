import { BadgeCheck, LockKeyhole, Send } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { AmbientGlow } from "@/components/motion/ambient-glow"
import { pct, usd } from "@/lib/format"
import { TRADERS } from "@/lib/mock/traders"

export default function AuthLayout({ children }: LayoutProps<"/">) {
  const top = TRADERS.slice(0, 3)
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <AmbientGlow />
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/6 p-10 lg:flex" style={{ viewTransitionName: "site-header" }}>
        <Logo />
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-bold text-white">
            Follow the Moves <span className="text-gradient">That Matter.</span>
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">Join people who follow verified traders, and traders who get paid for what they know.</p>
          <div className="mt-10 max-w-sm space-y-3">
            {top.map((t, i) => (
              <div key={t.id} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-card/80 p-3 backdrop-blur" style={{ marginLeft: i * 24 }}>
                <span className="w-7 font-display font-bold text-brand-light">#{t.rank}</span>
                <TraderAvatar trader={t} size={34} verified />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{usd(t.followersProfit, { compact: true })} made by followers</p>
                </div>
                <span className="rounded-full bg-mint px-2 py-0.5 text-xs font-bold text-navy">{pct(t.roi.y1, { sign: true, decimals: 0 })}</span>
              </div>
            ))}
          </div>
        </div>
        <ul className="flex gap-6 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <BadgeCheck className="size-4 text-mint" /> KYC verified community
          </li>
          <li className="flex items-center gap-1.5">
            <LockKeyhole className="size-4 text-mint" /> Non-custodial
          </li>
          <li className="flex items-center gap-1.5">
            <Send className="size-4 text-mint" /> Telegram and Gmail alerts
          </li>
        </ul>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">{children}</div>
      </main>
    </div>
  )
}
