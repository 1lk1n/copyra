"use client"

import { DemoNote } from "@/components/app/demo-note"
import { BadgeCheck, RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Panel, PageHeader } from "@/components/app/ui"
import { UserAvatar } from "@/components/brand/trader-avatar"
import { BillingToggle, CreatorStrip, PlanCard } from "@/components/marketing/plans"
import { AlertSettings } from "@/components/onboarding/alerts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PLANS } from "@/lib/config"
import { useDemo } from "@/lib/store"

export function Settings() {
  const router = useRouter()
  const user = useDemo((s) => s.user)!
  const kyc = useDemo((s) => s.kyc)
  const plan = useDemo((s) => s.plan)
  const billing = useDemo((s) => s.billing)
  const setPlan = useDemo((s) => s.setPlan)
  const login = useDemo((s) => s.login)
  const reset = useDemo((s) => s.reset)
  const isDemo = useDemo((s) => s.isDemo)
  const [yearly, setYearly] = useState(billing === "yearly")
  const [name, setName] = useState(user.name)

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" sub="Profile, alerts and your plan." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Profile">
          <div className="flex items-center gap-4">
            <UserAvatar name={user.name} size={56} />
            <div>
              <p className="font-display text-lg font-bold text-white">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <p className={kyc === "verified" ? "mt-1 flex items-center gap-1 text-xs font-semibold text-mint" : "mt-1 text-xs text-warn"}>
                {kyc === "verified" ? (
                  <>
                    <BadgeCheck className="size-3.5" /> Identity verified
                  </>
                ) : (
                  "Identity not verified"
                )}
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-2">
              <Label>Display name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} className="h-10 rounded-xl" />
            </div>
            <Button
              onClick={() => {
                login({ ...user, name })
                toast.success("Profile saved")
              }}
            >
              Save
            </Button>
          </div>
        </Panel>
        <Panel title="Alerts">
          <AlertSettings />
        </Panel>
      </div>

      <Panel title={user.role === "trader" ? "Creator plan" : "Plan and billing"} action={user.role === "follower" && <BillingToggle yearly={yearly} onChange={setYearly} />}>
        <DemoNote className="mb-4">Simulation: switching plans is saved to your account, but no card is charged in the demo version.</DemoNote>
        {user.role === "trader" ? (
          <CreatorStrip />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {PLANS.map((p) => (
              <PlanCard
                key={p.id}
                plan={p}
                yearly={yearly}
                current={plan === p.id}
                onSelect={(id) => {
                  setPlan(id, yearly ? "yearly" : "monthly")
                  toast.success(`You’re on ${p.name} now`, { description: p.tagline })
                }}
              />
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Your data">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {isDemo
              ? "This is a shared demo account, so it cannot be reset. Trades and history are shared with everyone using it."
              : "Delete your trades, history, posts and progress from the database, restore $10,000 in demo funds and log out."}
          </p>
          {!isDemo && (
            <Button
              variant="destructive"
              onClick={async () => {
                await reset()
                router.push("/")
              }}
            >
              <RotateCcw /> Reset my data
            </Button>
          )}
        </div>
      </Panel>
    </div>
  )
}
