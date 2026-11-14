import { notFound } from "next/navigation"
import { Page } from "@/components/motion/page"
import { TraderProfile } from "@/components/trading/trader-profile"
import { TRADERS, traderBySlug } from "@/lib/mock/traders"

export function generateStaticParams() {
  return TRADERS.map((t) => ({ slug: t.slug }))
}

export async function generateMetadata({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params
  return { title: traderBySlug(slug)?.name ?? "Trader" }
}

export default async function DiscoverTraderPage({ params }: PageProps<"/discover/[slug]">) {
  const { slug } = await params
  if (!traderBySlug(slug)) notFound()
  return (
    <Page>
      <TraderProfile slug={slug} backHref="/discover" backLabel="Discover" />
    </Page>
  )
}
