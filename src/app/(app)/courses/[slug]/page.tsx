import { notFound } from "next/navigation"
import { Page } from "@/components/motion/page"
import { COURSES, courseBySlug } from "@/lib/mock/courses"
import { CourseDetail } from "../course-detail"

export function generateStaticParams() {
  return COURSES.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params
  return { title: courseBySlug(slug)?.title ?? "Course" }
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params
  if (!courseBySlug(slug)) notFound()
  return (
    <Page>
      <CourseDetail slug={slug} />
    </Page>
  )
}
