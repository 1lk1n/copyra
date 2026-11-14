import { Page } from "@/components/motion/page"
import { Courses } from "./courses"

export const metadata = { title: "Courses" }

export default function CoursesPage() {
  return (
    <Page>
      <Courses />
    </Page>
  )
}
