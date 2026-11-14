"use client"

import { Menu } from "lucide-react"
import { motion, useMotionValueEvent, useScroll } from "motion/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#how", label: "How it works" },
  { href: "/#sellers", label: "For traders" },
  { href: "/#learn", label: "Learn" },
]

export function Navbar() {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24))
  const pathname = usePathname()
  const user = useDemo((s) => s.user)
  const hydrated = useDemo((s) => s.hydrated)
  const appHref = user?.role === "trader" ? "/studio" : "/dashboard"

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3" style={{ viewTransitionName: "site-header" }}>
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "mx-auto flex h-14 max-w-6xl items-center gap-6 rounded-2xl border px-4 transition-all duration-500",
          scrolled ? "glass border-white/10 shadow-[0_8px_32px_-12px_rgb(0_0_0/0.6)]" : "border-transparent",
        )}
      >
        <Logo size={30} />
        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-white",
                pathname === l.href && "text-white",
              )}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {hydrated && user ? (
            <Button asChild size="sm" className="h-9 px-4">
              <Link href={appHref}>Open app</Link>
            </Button>
          ) : (
            <>
              <Link href="/login" className="hidden px-3 text-sm text-muted-foreground transition-colors hover:text-white sm:block">
                Log in
              </Link>
              <Button asChild size="sm" className="h-9 px-4">
                <Link href="/register">Get started</Link>
              </Button>
            </>
          )}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 border-white/10 bg-navy p-6" data-lenis-prevent>
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div className="mt-8 flex flex-col gap-1">
                {LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2.5 text-white hover:bg-white/5">
                    {l.label}
                  </Link>
                ))}
                <Link href="/login" className="rounded-lg px-3 py-2.5 text-white hover:bg-white/5">
                  Log in
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </motion.nav>
    </header>
  )
}
