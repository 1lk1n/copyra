import { Page } from "@/components/motion/page"
import { Feed } from "./feed"

export const metadata = { title: "Feed" }

export default function FeedPage() {
  return (
    <Page>
      <Feed />
    </Page>
  )
}
