import type { Metadata, Viewport } from "next"
import { Inter, Sora } from "next/font/google"
import { Providers } from "@/components/providers"
import "./globals.css"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] })
const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["400", "600", "700", "800"] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Copyra · Follow the Moves That Matter", template: "%s · Copyra" },
  description:
    "Follow verified traders. Get their crypto and stock signals on Telegram and Gmail, or let Autopilot copy their trades for you.",
}

export const viewport: Viewport = { themeColor: "#020012" }

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${sora.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
