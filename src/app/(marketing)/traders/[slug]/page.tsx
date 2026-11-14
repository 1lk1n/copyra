import { notFound } from "next/navigation"
import { Page } from "@/components/motion/page"
import { TraderProfile } from "@/components/trading/trader-profile"
import { TRADERS, traderBySlug } from "@/lib/mock/traders"

export function generateStaticParams() {
  return TRADERS.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: PageProps<"/traders/[slug]">) {
  const { slug } = await params
  const t = traderBySlug(slug)
  return { title: t ? `${t.name} · Verified trader` : "Trader" }
}

export default async function TraderPage({ params }: PageProps<"/traders/[slug]">) {
  const { slug } = await params
  if (!traderBySlug(slug)) notFound()
  return (
    <Page className="mx-auto max-w-6xl px-4 pt-28 pb-10 md:px-6">
      <TraderProfile slug={slug} backHref="/leaderboard" backLabel="Leaderboard" />
    </Page>
  )
}
