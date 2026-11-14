import { Suspense } from "react"
import { Logo } from "@/components/brand/logo"
import { AmbientGlow } from "@/components/motion/ambient-glow"
import { Page } from "@/components/motion/page"
import { OnboardingWizard } from "@/components/onboarding/wizard"

export const metadata = { title: "Get set up" }

export default function OnboardingPage() {
  return (
    <div className="min-h-dvh px-4 py-6 sm:px-8">
      <AmbientGlow subtle />
      <header style={{ viewTransitionName: "site-header" }}>
        <Logo />
      </header>
      <Page className="py-10">
        <Suspense>
          <OnboardingWizard />
        </Suspense>
      </Page>
    </div>
  )
}
