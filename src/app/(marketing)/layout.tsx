import { Footer } from "@/components/marketing/footer"
import { Navbar } from "@/components/marketing/navbar"
import { AmbientGlow } from "@/components/motion/ambient-glow"
import { SmoothScroll } from "@/components/motion/smooth-scroll"

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <SmoothScroll>
      <AmbientGlow />
      <Navbar />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </SmoothScroll>
  )
}
