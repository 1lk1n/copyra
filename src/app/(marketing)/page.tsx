import { ArrowRight, BookOpen, Eye, KeyRound, LockKeyhole, Megaphone, PlayCircle, ShieldCheck, Trophy, UserRoundCheck } from "lucide-react"
import Link from "next/link"
import { BrandIcon } from "@/components/brand/brand-icon"
import { TraderAvatar } from "@/components/brand/trader-avatar"
import { Faq } from "@/components/marketing/faq"
import { FeatureBento } from "@/components/marketing/features"
import { Hero } from "@/components/marketing/hero"
import { HowItWorks } from "@/components/marketing/how-it-works"
import { PricingPlans } from "@/components/marketing/plans"
import { Page } from "@/components/motion/page"
import { CountUp, Marquee, Reveal, Stagger, StaggerItem } from "@/components/motion/primitives"
import { DemoChip, LevelBadge, LiveDot, SectionHeading } from "@/components/trading/bits"
import { CopySimulator, EarningsCalculator } from "@/components/trading/calculators"
import { LeaderboardTable } from "@/components/trading/leaderboard"
import { LiveTradesFeed, TickerTape } from "@/components/trading/live"
import { Button } from "@/components/ui/button"
import { PLATFORMS } from "@/lib/config"
import { COURSES } from "@/lib/mock/courses"
import { POSTS } from "@/lib/mock/feed"
import { PLATFORM_TOTALS, traderById } from "@/lib/mock/traders"

const STATS = [
  { value: PLATFORM_TOTALS.followersProfit, label: "made by followers in the past 12 months", money: true },
  { value: PLATFORM_TOTALS.traders, label: "verified traders" },
  { value: PLATFORM_TOTALS.followers, label: "people following the moves" },
  { value: PLATFORM_TOTALS.signals, label: "signals delivered this month" },
]

export default function Home() {
  return (
    <Page>
      <Hero />
      <TickerTape />

      {/* Stats */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <Stagger className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {STATS.map((s) => (
            <StaggerItem key={s.label} className="text-center md:text-left">
              <p className="font-display text-3xl font-bold text-white md:text-4xl">
                {s.money ? "$" : ""}
                <CountUp value={s.value} preset={s.money ? "millions" : "int"} />
                {!s.money && "+"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <div className="mt-4 flex justify-center md:justify-start">
          <DemoChip />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="How it works" title="Two sides, one simple loop" sub="Experts share what they know. Everyone else follows the moves, manually or on Autopilot." />
        </Reveal>
        <div className="mt-14">
          <HowItWorks />
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="Everything in one place" title="Built for people who don’t live on charts" />
        </Reveal>
        <div className="mt-14">
          <FeatureBento />
        </div>
      </section>

      {/* Live now */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Live now"
            title={
              <>
                Real moves, <span className="text-gradient">happening right now</span>
              </>
            }
            sub="Follower results are anonymized. Rankings come from verified account data."
          />
        </Reveal>
        <div className="mt-14 grid gap-6 lg:grid-cols-[1fr_1.35fr]">
          <Reveal className="flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <p className="flex items-center gap-2 font-semibold text-white">
                <LiveDot /> Latest transactions
              </p>
              <DemoChip />
            </div>
            {/* the feed is absolutely positioned so the card takes the row height set by the leaderboard */}
            <div className="relative min-h-[420px] flex-1 overflow-hidden rounded-2xl border border-white/8 bg-card lg:min-h-0">
              <div className="absolute inset-0 p-3 mask-b-from-75%">
                <LiveTradesFeed />
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <p className="flex items-center gap-2 font-semibold text-white">
                <Trophy className="size-4 text-brand-light" /> Top traders this quarter
              </p>
              <Link href="/leaderboard" className="flex items-center gap-1 text-sm text-brand-light hover:text-white">
                Full leaderboard <ArrowRight className="size-4" />
              </Link>
            </div>
            <LeaderboardTable limit={5} controls={false} morph={false} dense className="flex flex-1 flex-col" />
          </Reveal>
        </div>
      </section>

      {/* Both sides win */}
      <section id="sellers" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="How both sides win" title="Followers grow their money. Traders get paid for their skill." />
        </Reveal>
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Reveal className="flex flex-col">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-mint/15 text-mint">
                <UserRoundCheck className="size-5" />
              </span>
              <div>
                <p className="font-display text-lg font-bold text-white">For followers</p>
                <p className="text-sm text-muted-foreground">Expert moves without the screen time.</p>
              </div>
            </div>
            <CopySimulator className="flex-1" />
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand/20 text-brand-light">
                <Megaphone className="size-5" />
              </span>
              <div>
                <p className="font-display text-lg font-bold text-white">For signal sellers</p>
                <p className="text-sm text-muted-foreground">Turn a proven record into recurring income.</p>
              </div>
            </div>
            <EarningsCalculator className="flex-1" />
          </Reveal>
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="Pricing" title="Pick how hands-on you want to be" sub="Every plan includes verified traders, Telegram and Gmail alerts, and the community feed." />
        </Reveal>
        <div className="mt-12">
          <PricingPlans />
        </div>
      </section>

      {/* Learn + community */}
      <section id="learn" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="Learn and connect" title="Get better while you follow" />
        </Reveal>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Reveal className="rounded-2xl border border-white/8 bg-card p-6">
            <p className="flex items-center gap-2 font-semibold text-white">
              <BookOpen className="size-4 text-brand-light" /> Courses by Copyra and top traders
            </p>
            <div className="mt-5 space-y-3">
              {COURSES.slice(0, 4).map((c) => (
                <div key={c.slug} className="flex items-center gap-3 rounded-xl bg-secondary p-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-lg" style={{ backgroundImage: `linear-gradient(135deg, ${c.gradient[0]}, ${c.gradient[1]})` }}>
                    <PlayCircle className="size-5 text-white" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{c.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.author === "copyra" ? "Copyra Academy" : traderById(c.author).name} · {c.lessons.length} lessons · {c.level}
                    </p>
                  </div>
                  <span className={c.price === "free" ? "text-xs font-bold text-mint" : "text-xs font-semibold text-white"}>
                    {c.price === "free" ? "Free" : c.price === "pro" ? "In Pro" : `$${c.price}`}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.1} className="rounded-2xl border border-white/8 bg-card p-6">
            <p className="flex items-center gap-2 font-semibold text-white">
              <Megaphone className="size-4 text-brand-light" /> Community feed
            </p>
            <div className="mt-5 space-y-3">
              {POSTS.filter((p) => p.kind !== "signal" && p.kind !== "poll")
                .slice(0, 3)
                .map((p) => {
                  const t = p.author === "copyra" ? null : traderById(p.author)
                  return (
                    <div key={p.id} className="rounded-xl bg-secondary p-4">
                      <div className="flex items-center gap-2">
                        {t ? <TraderAvatar trader={t} size={26} verified /> : <span className="flex size-[26px] items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">C</span>}
                        <p className="text-sm font-semibold text-white">{t ? t.name : "Copyra"}</p>
                        {t ? <LevelBadge level={t.level} /> : <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[10px] font-bold text-brand-light">OFFICIAL</span>}
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-white/80">{p.text}</p>
                    </div>
                  )
                })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Security */}
      <section id="security" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="Safety first" title="Your money stays in your account" sub="Copyra connects to the platforms you already trust. We can read and trade, never withdraw." />
        </Reveal>
        <Stagger className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { icon: LockKeyhole, title: "Non-custodial by design", text: "Funds stay at your exchange or broker. Withdrawal permission is never requested." },
            { icon: Eye, title: "Read-only verification", text: "Traders prove results with read-only keys. We compute every number ourselves." },
            { icon: KeyRound, title: "Bank-grade security", text: "Encrypted keys, KYC on every account and two-factor login." },
          ].map((f) => (
            <StaggerItem key={f.title} className="rounded-2xl border border-white/8 bg-card p-6">
              <f.icon className="size-6 text-mint" />
              <h3 className="mt-4 text-lg font-bold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal className="mt-10">
          <p className="mb-5 text-center text-xs text-muted-foreground">Works with the platforms you already use</p>
          <Marquee speed={45}>
            {PLATFORMS.map((p) => (
              <div key={p.id} className="mx-3 flex items-center gap-2.5 rounded-xl border border-white/8 bg-card px-4 py-2.5">
                <BrandIcon icon={p.icon} name={p.name} color={p.color} className="size-7 rounded-lg" />
                <span className="text-sm font-semibold whitespace-nowrap text-white/90">{p.name}</span>
              </div>
            ))}
          </Marquee>
        </Reveal>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <Reveal>
          <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        </Reveal>
        <Reveal className="mt-10">
          <Faq />
        </Reveal>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <Reveal className="relative overflow-hidden rounded-3xl border border-brand/40 bg-linear-to-br from-brand-deep/60 via-card to-card p-10 text-center md:p-16">
          <div className="pointer-events-none absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-brand/40 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-24 size-72 rounded-full bg-mint/20 blur-3xl" />
          <ShieldCheck className="relative mx-auto size-10 text-mint" />
          <h2 className="relative mt-5 text-3xl font-bold text-white md:text-5xl">Follow the moves that matter.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-muted-foreground">Join in two minutes. Start with signals, switch on Autopilot when you’re ready.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="hero" asChild>
              <Link href="/register">
                Create free account <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/leaderboard">See the leaderboard</Link>
            </Button>
          </div>
        </Reveal>
      </section>
    </Page>
  )
}
