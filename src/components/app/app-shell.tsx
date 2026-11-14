"use client"

import {
  Bell,
  Bot,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessagesSquare,
  PlusCircle,
  Settings,
  Signal,
  Wallet,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"
import { Logo } from "@/components/brand/logo"
import { UserAvatar } from "@/components/brand/trader-avatar"
import { AmbientGlow } from "@/components/motion/ambient-glow"
import { LiveDot } from "@/components/trading/bits"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { planById } from "@/lib/config"
import { fireSignal, manageTick } from "@/lib/engine"
import { usePrices } from "@/lib/prices"
import { levelOf, useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"
import { DemoPill } from "./demo-pill"

const FOLLOWER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/signals", label: "Signals", icon: Signal },
  { href: "/autopilot", label: "Autopilot", icon: Bot },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/feed", label: "Feed", icon: MessagesSquare },
  { href: "/courses", label: "Courses", icon: GraduationCap },
]
const TRADER_NAV = [
  { href: "/studio", label: "Studio", icon: Megaphone },
  { href: "/studio/new-signal", label: "New signal", icon: PlusCircle },
  { href: "/feed", label: "Feed", icon: MessagesSquare },
  { href: "/courses", label: "Courses", icon: GraduationCap },
  { href: "/discover", label: "Leaderboard", icon: Compass },
  { href: "/wallet", label: "Wallet", icon: Wallet },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const hydrated = useDemo((s) => s.hydrated)
  const user = useDemo((s) => s.user)
  const plan = useDemo((s) => s.plan)
  const xp = useDemo((s) => s.xp)
  const logout = useDemo((s) => s.logout)
  const source = usePrices((s) => s.source)

  useEffect(() => {
    if (hydrated && !user) router.replace("/login")
  }, [hydrated, user, router])

  // Live engine: followed traders publish signals; Autopilot copies and manages them.
  const role = user?.role
  useEffect(() => {
    if (!hydrated || role !== "follower") return
    let t: ReturnType<typeof setTimeout>
    const loop = (delay: number) => {
      t = setTimeout(() => {
        fireSignal()
        loop(16000 + Math.random() * 8000)
      }, delay)
    }
    loop(8000)
    const manage = setInterval(manageTick, 5000)
    return () => {
      clearTimeout(t)
      clearInterval(manage)
    }
  }, [hydrated, role])

  const nav = user?.role === "trader" ? TRADER_NAV : FOLLOWER_NAV
  const isActive = (href: string) => pathname === href || (href !== "/studio" && pathname.startsWith(href + "/"))
  const level = levelOf(xp)

  return (
    <div className="flex min-h-dvh">
      <AmbientGlow subtle />
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/6 bg-sidebar/80 px-4 py-5 backdrop-blur lg:flex" style={{ viewTransitionName: "app-sidebar" }}>
        <Logo href={user?.role === "trader" ? "/studio" : "/dashboard"} className="px-2" />
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive(n.href) ? "bg-white/[0.07] text-white" : "text-muted-foreground hover:bg-white/[0.04] hover:text-white",
              )}
            >
              {isActive(n.href) && <span className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-brand-light" />}
              <n.icon className={cn("size-4.5", isActive(n.href) && "text-brand-light")} />
              {n.label}
            </Link>
          ))}
          <Link
            href="/settings"
            className={cn(
              "mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
              pathname === "/settings" ? "bg-white/[0.07] text-white" : "text-muted-foreground hover:text-white",
            )}
          >
            <Settings className="size-4.5" /> Settings
          </Link>
        </nav>
        {hydrated && user && (
          <div className="mt-4 rounded-2xl border border-white/8 bg-card p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Lv {level.index} · {level.name}
              </span>
              <span className="text-mint">{xp} XP</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-mint transition-all duration-700" style={{ width: `${level.progress * 100}%` }} />
            </div>
            {level.next && <p className="mt-1.5 text-[11px] text-muted-foreground">{level.toNext} XP to {level.next}</p>}
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/6 bg-navy/70 px-4 backdrop-blur-xl md:px-8" style={{ viewTransitionName: "site-header" }}>
          <div className="lg:hidden">
            <Logo size={26} href="/dashboard" />
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-white/8 px-2.5 py-1 text-[11px] text-muted-foreground sm:inline-flex">
            <LiveDot className="size-1.5" /> {source === "live" ? "Live market data" : "Simulated market data"}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {user?.role === "follower" && plan && (
              <Link href="/settings" className="hidden rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold text-brand-light sm:inline-flex">
                {planById(plan)?.name} plan
              </Link>
            )}
            <button onClick={() => user?.role === "follower" && fireSignal()} className="relative flex size-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-white/5 hover:text-white" aria-label="Notifications">
              <Bell className="size-4.5" />
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-mint" />
            </button>
            {hydrated && user && (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-xl p-1 hover:bg-white/5">
                  <UserAvatar name={user.name} size={32} />
                  <span className="hidden text-sm font-semibold text-white md:block">{user.name}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="text-white">{user.name}</p>
                    <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/settings")}>
                    <Settings /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/")}>
                    <Compass /> Public site
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      logout()
                      router.push("/")
                    }}
                  >
                    <LogOut /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-28 md:px-8 lg:pb-10">{hydrated && user ? children : <ShellSkeleton />}</main>
      </div>

      {/* mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/8 bg-navy/90 px-2 pt-2 pb-[max(env(safe-area-inset-bottom),8px)] backdrop-blur-xl lg:hidden">
        {nav.slice(0, 5).map((n) => (
          <Link key={n.href} href={n.href} className={cn("flex flex-col items-center gap-0.5 px-2 py-1 text-[10px]", isActive(n.href) ? "text-brand-light" : "text-muted-foreground")}>
            <n.icon className="size-5" />
            {n.label}
          </Link>
        ))}
      </nav>
      {hydrated && user && <DemoPill />}
    </div>
  )
}

function ShellSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-white/5" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/[0.04]" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-white/[0.04]" />
    </div>
  )
}
