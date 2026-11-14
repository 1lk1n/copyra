import { BadgeCheck, Scale, ShieldCheck, Timer } from "lucide-react"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Page } from "@/components/motion/page"
import { Marquee, Reveal } from "@/components/motion/primitives"
import { DemoChip, SectionHeading } from "@/components/trading/bits"
import { LeaderboardTable, Podium } from "@/components/trading/leaderboard"
import { maskUser, usd } from "@/lib/format"
import { FOLLOWER_WINS } from "@/lib/mock/events"
import { traderById } from "@/lib/mock/traders"

export const metadata = { title: "Leaderboard" }

export default function LeaderboardPage() {
  return (
    <Page className="mx-auto max-w-6xl px-4 pt-32 pb-10 md:px-6">
      <div className="mb-10 text-center">
        <p className="eyebrow text-mint">Leaderboard</p>
        <h1 className="mt-4 text-4xl font-bold text-white md:text-6xl">The most profitable traders, verified</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">Ranked on real account data, with what their followers actually made. Follower results are anonymized.</p>
        <DemoChip className="mt-4 inline-block" />
      </div>

      <Podium />

      <Reveal className="my-10">
        <Marquee speed={60}>
          {FOLLOWER_WINS.map((w) => {
            const t = traderById(w.traderId)
            return (
              <div key={w.id} className="mx-2 flex items-center gap-2.5 rounded-full border border-white/8 bg-card py-1.5 pr-4 pl-1.5 text-sm">
                <TraderAvatar trader={t} size={26} />
                <span className="text-muted-foreground">{maskUser(w.user)}</span>
                <span className="font-semibold text-mint tabular-nums">{usd(w.amount, { sign: true })}</span>
                <span className="whitespace-nowrap text-muted-foreground">
                  following {t.name} · {w.days}d
                </span>
              </div>
            )
          })}
        </Marquee>
      </Reveal>

      <LeaderboardTable />

      <section className="mt-20">
        <Reveal>
          <SectionHeading eyebrow="Fair ranking" title="How ranking works" />
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {[
            { icon: BadgeCheck, title: "Verified data only", text: "Results come from connected accounts, never screenshots." },
            { icon: Scale, title: "Risk-adjusted", text: "Drawdown and volatility count. Reckless gains don’t top the board." },
            { icon: Timer, title: "Consistency matters", text: "A trader needs at least 90 days of history to be ranked." },
            { icon: ShieldCheck, title: "Followers first", text: "We show what followers made, not just the trader’s own P&L." },
          ].map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06} className="rounded-2xl border border-white/8 bg-card p-5">
              <f.icon className="size-5 text-mint" />
              <p className="mt-3 font-semibold text-white">{f.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </Page>
  )
}
