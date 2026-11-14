import Link from "next/link"
import { Logo } from "@/components/brand/logo"

const COLS = [
  { title: "Product", links: [["Leaderboard", "/leaderboard"], ["Pricing", "/pricing"], ["Courses", "/courses"], ["Feed", "/feed"]] },
  { title: "Traders", links: [["Become a seller", "/register?role=trader"], ["Creator plan", "/pricing#creator"], ["Verification", "/#security"]] },
  { title: "Company", links: [["About", "/#"], ["Careers", "/#"], ["Press kit", "/#"], ["Contact", "/#"]] },
]

export function Footer() {
  return (
    <footer className="relative mt-24 border-t border-white/6 bg-navy/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">Follow the Moves That Matter. Verified traders, real-time signals and Autopilot copy-trading for crypto and stocks.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="eyebrow mb-4 text-muted-foreground">{c.title}</p>
            <ul className="space-y-2.5">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="text-sm text-white/80 transition-colors hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/6">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-6 text-xs leading-relaxed text-muted-foreground/80 md:px-6">
          <p>
            Trading crypto and stocks involves risk, and you can lose money. Past performance, including the results shown on Copyra, does not guarantee future
            results. Signals are the opinions of independent traders, not financial advice. Copyra never holds withdrawal permissions on your connected accounts.
          </p>
          <p>
            Pitch demo: all traders, results and transactions shown are simulated. Exchange and broker names and logos belong to their owners. © 2026 Copyra.
          </p>
        </div>
      </div>
    </footer>
  )
}
