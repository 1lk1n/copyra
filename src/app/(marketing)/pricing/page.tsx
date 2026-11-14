import { Check, Minus } from "lucide-react"
import { Faq } from "@/components/marketing/faq"
import { PricingPlans } from "@/components/marketing/plans"
import { Page } from "@/components/motion/page"
import { Reveal } from "@/components/motion/primitives"
import { SectionHeading } from "@/components/trading/bits"
import { COMPARISON, PLANS } from "@/lib/config"

export const metadata = { title: "Pricing" }

function Cell({ v }: { v: boolean | string }) {
  if (v === true) return <Check className="mx-auto size-4 text-mint" />
  if (v === false) return <Minus className="mx-auto size-4 text-white/20" />
  return <span className="text-sm text-white">{v}</span>
}

export default function PricingPage() {
  return (
    <Page className="mx-auto max-w-6xl px-4 pt-32 pb-10 md:px-6">
      <div className="mb-12 text-center">
        <p className="eyebrow text-mint">Pricing</p>
        <h1 className="mt-4 text-4xl font-bold text-white md:text-6xl">Simple plans, clear benefits</h1>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">Start with signals. Upgrade to Autopilot when you want trades placed for you, or go Pro for AI insights and advanced risk controls.</p>
      </div>

      <p className="mx-auto mb-8 max-w-xl rounded-xl border border-warn/25 bg-warn/[0.07] px-3 py-2 text-center text-[12px] text-warn/90">Demo version: checkout is simulated and no card is charged. Prices are placeholders.</p>
      <PricingPlans />

      <section className="mt-24">
        <Reveal>
          <SectionHeading eyebrow="Compare" title="What’s in each plan" />
        </Reveal>
        <Reveal className="mt-10 overflow-x-auto rounded-2xl border border-white/8 bg-card">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-white/8">
                <th className="px-5 py-4 text-sm font-semibold text-muted-foreground">Feature</th>
                {PLANS.map((p) => (
                  <th key={p.id} className="px-5 py-4 text-center">
                    <span className={p.highlight ? "font-display font-bold text-brand-light" : "font-display font-bold text-white"}>{p.name}</span>
                    <span className="block text-xs font-normal text-muted-foreground">${p.price}/mo</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((r) => (
                <tr key={r.label} className="border-b border-white/5 last:border-0">
                  <td className="px-5 py-3.5 text-sm text-white/85">{r.label}</td>
                  <td className="px-5 py-3.5 text-center">
                    <Cell v={r.base} />
                  </td>
                  <td className="bg-brand/[0.04] px-5 py-3.5 text-center">
                    <Cell v={r.auto} />
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <Cell v={r.pro} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </section>

      <section className="mt-24">
        <Reveal>
          <SectionHeading eyebrow="FAQ" title="Pricing questions" />
        </Reveal>
        <Reveal className="mt-10">
          <Faq />
        </Reveal>
      </section>
    </Page>
  )
}
