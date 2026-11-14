import { BadgeCheck, Scale, ShieldCheck, Timer } from "lucide-react"
import { Page } from "@/components/motion/page"
import { Reveal } from "@/components/motion/primitives"
import { DemoChip, SectionHeading } from "@/components/trading/bits"
import { LeaderboardTable, Podium } from "@/components/trading/leaderboard"
import { WinsStrip } from "@/components/trading/live"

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
        <WinsStrip />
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
