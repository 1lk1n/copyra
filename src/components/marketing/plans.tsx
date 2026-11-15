"use client"

import { Check, Sparkles } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { useState } from "react"
import { Stagger, StaggerItem } from "@/components/motion/primitives"
import { Button } from "@/components/ui/button"
import { CREATOR_PLAN, PLANS, YEARLY_DISCOUNT, type Plan, type PlanId } from "@/lib/config"
import { useFreeSellerSeats } from "@/lib/db/seller-seats"
import { cn } from "@/lib/utils"

export function BillingToggle({ yearly, onChange }: { yearly: boolean; onChange: (y: boolean) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] p-1 text-sm">
      {[false, true].map((y) => (
        <button key={String(y)} onClick={() => onChange(y)} className={cn("relative rounded-full px-4 py-1.5 font-semibold", yearly === y ? "text-white" : "text-muted-foreground")}>
          {yearly === y && <motion.span layoutId="billing-pill" className="absolute inset-0 rounded-full bg-brand" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
          <span className="relative">
            {y ? "Yearly" : "Monthly"}
            {y && <span className="ml-1.5 rounded-full bg-mint px-1.5 py-0.5 text-[10px] text-navy">−20%</span>}
          </span>
        </button>
      ))}
    </div>
  )
}

export const priceFor = (p: Plan, yearly: boolean) => (yearly ? Math.round(p.price * (1 - YEARLY_DISCOUNT)) : p.price)

export function PlanCard({
  plan,
  yearly,
  current,
  onSelect,
  href = "/register",
}: {
  plan: Plan
  yearly: boolean
  current?: boolean
  onSelect?: (id: PlanId) => void
  href?: string
}) {
  const hot = !!plan.highlight
  const cta = current ? "Current plan" : plan.cta
  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1",
        hot ? "border-brand/50 shadow-glow" : "border-white/8 hover:border-brand/30",
        plan.id === "pro" && "bg-linear-to-b from-brand-deep/25 to-card",
      )}
    >
      {hot && <div className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-brand/25 blur-3xl" />}
      <div className="relative flex items-center justify-between">
        <p className="eyebrow text-brand-light">{plan.tier}</p>
        {plan.highlight && <span className="rounded-full bg-mint px-2.5 py-1 text-[11px] font-bold text-navy">{plan.highlight}</span>}
        {plan.id === "pro" && (
          <span className="inline-flex items-center gap-1 rounded-full border border-brand-light/40 px-2.5 py-1 text-[11px] font-bold text-brand-light">
            <Sparkles className="size-3" /> AI included
          </span>
        )}
      </div>
      <h3 className="relative mt-3 text-2xl font-bold text-white">{plan.name}</h3>
      <p className="relative mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
      <div className="relative mt-6 flex items-end gap-1">
        <motion.span key={String(yearly)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="font-display text-5xl font-bold text-white tabular-nums">
          ${priceFor(plan, yearly)}
        </motion.span>
        <span className="mb-1.5 text-sm text-muted-foreground">/ month{yearly ? ", billed yearly" : ""}</span>
      </div>
      <ul className="relative mt-6 flex-1 space-y-3">
        {plan.features.map((f, i) => (
          <li key={f} className="flex gap-2.5 text-sm">
            <Check className={cn("mt-0.5 size-4 shrink-0", i === 0 && plan.id !== "base" ? "text-brand-light" : "text-mint")} />
            <span className={cn(i === 0 && plan.id !== "base" ? "font-semibold text-white" : "text-white/85")}>{f}</span>
          </li>
        ))}
      </ul>
      {onSelect ? (
        <Button className="relative mt-8 w-full" size="lg" variant={hot ? "hero" : current ? "outline" : "default"} disabled={current} onClick={() => onSelect(plan.id)}>
          {cta}
        </Button>
      ) : (
        <Button className="relative mt-8 w-full" size="lg" variant={hot ? "hero" : "outline"} asChild>
          <Link href={`${href}?plan=${plan.id}`}>{cta}</Link>
        </Button>
      )}
    </div>
  )
}

export function PricingPlans({ showCreator = true }: { showCreator?: boolean }) {
  const [yearly, setYearly] = useState(false)
  return (
    <div>
      <div className="mb-10 flex justify-center">
        <BillingToggle yearly={yearly} onChange={setYearly} />
      </div>
      <Stagger className="grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <StaggerItem key={p.id} className="h-full">
            <PlanCard plan={p} yearly={yearly} />
          </StaggerItem>
        ))}
      </Stagger>
      {showCreator && <CreatorStrip yearly={yearly} />}
    </div>
  )
}

export function CreatorStrip({ yearly = false }: { yearly?: boolean }) {
  const price = yearly ? Math.round(CREATOR_PLAN.price * (1 - YEARLY_DISCOUNT)) : CREATOR_PLAN.price
  const seatsLeft = useFreeSellerSeats()
  return (
    <div id="creator" className="mt-6 grid scroll-mt-28 gap-6 rounded-2xl border border-mint/25 bg-linear-to-r from-mint/[0.07] via-card to-card p-6 md:grid-cols-[1fr_1.4fr_auto] md:items-center">
      <div>
        <p className="eyebrow text-mint">For signal sellers</p>
        <h3 className="mt-2 text-2xl font-bold text-white">{CREATOR_PLAN.name}</h3>
        <p className="text-sm text-muted-foreground">{CREATOR_PLAN.tagline}</p>
        <p className="mt-3 font-display text-3xl font-bold text-white">
          ${price}
          <span className="text-sm font-normal text-muted-foreground"> / month</span>
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-navy">
          <Sparkles className="size-3.5" /> Free for the first {CREATOR_PLAN.freeSeats} sellers
        </p>
        {seatsLeft != null && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            {seatsLeft > 0 ? `${seatsLeft} of ${CREATOR_PLAN.freeSeats} free spots left` : "All free spots are taken"}
          </p>
        )}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {CREATOR_PLAN.features.map((f) => (
          <li key={f} className="flex gap-2 text-sm text-white/85">
            <Check className="mt-0.5 size-4 shrink-0 text-mint" /> {f}
          </li>
        ))}
      </ul>
      <Button variant="mint" size="lg" asChild>
        <Link href="/register?role=trader">Start selling</Link>
      </Button>
    </div>
  )
}
