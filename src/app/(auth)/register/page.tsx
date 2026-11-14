import { Suspense } from "react"
import { Page } from "@/components/motion/page"
import { RegisterForm } from "@/components/onboarding/auth-forms"

export const metadata = { title: "Create account" }

export default function RegisterPage() {
  return (
    <Page className="flex w-full justify-center">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </Page>
  )
}
