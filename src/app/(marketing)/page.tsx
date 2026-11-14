import { Logo } from "@/components/brand/logo"
import { Page } from "@/components/motion/page"
import { TRADERS } from "@/lib/mock/traders"
import { SIGNALS } from "@/lib/mock/signals"

export default function Home() {
  return (
    <Page className="p-10">
      <Logo />
      <p className="mt-4 text-muted-foreground">{TRADERS.length} traders · {SIGNALS.length} signals · {TRADERS.slice(0, 5).map((t) => `${t.name} ${Math.round(t.roi.y1 * 100)}% dd ${Math.round(t.maxDrawdown * 100)}% f${t.followers}`).join(" | ")}</p>
    </Page>
  )
}
