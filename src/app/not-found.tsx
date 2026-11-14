import Link from "next/link"
import { LogoMark } from "@/components/brand/logo"
import { AmbientGlow } from "@/components/motion/ambient-glow"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <AmbientGlow />
      <LogoMark size={64} />
      <p className="mt-8 font-display text-7xl font-bold text-brand-light">404</p>
      <h1 className="mt-3 text-2xl font-bold text-white">This move doesn’t exist</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">The page you’re looking for has moved or never existed. The leaderboard is a good place to start.</p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/">Back home</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/leaderboard">See the leaderboard</Link>
        </Button>
      </div>
    </div>
  )
}
