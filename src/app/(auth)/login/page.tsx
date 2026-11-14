import { Page } from "@/components/motion/page"
import { LoginForm } from "@/components/onboarding/auth-forms"

export const metadata = { title: "Log in" }

export default function LoginPage() {
  return (
    <Page className="flex w-full justify-center">
      <LoginForm />
    </Page>
  )
}
