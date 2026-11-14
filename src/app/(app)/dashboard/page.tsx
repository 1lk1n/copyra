import { Page } from "@/components/motion/page"
import { Dashboard } from "./dashboard"

export const metadata = { title: "Dashboard" }

export default function DashboardPage() {
  return (
    <Page>
      <Dashboard />
    </Page>
  )
}
