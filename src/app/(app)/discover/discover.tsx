"use client"

import { Search } from "lucide-react"
import { useMemo, useState } from "react"
import { PageHeader } from "@/components/app/ui"
import { Stagger, StaggerItem } from "@/components/motion/primitives"
import { LeaderboardTable, Podium } from "@/components/trading/leaderboard"
import { TraderCard } from "@/components/trading/trader-card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TRADERS } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

const STYLES = ["All", "Swing", "Momentum", "Trend", "Scalping", "Macro", "Value"]

export function Discover() {
  const following = useDemo((s) => s.following)
  const [q, setQ] = useState("")
  const [style, setStyle] = useState("All")
  const [risk, setRisk] = useState<"any" | "low" | "high">("any")

  const list = useMemo(
    () =>
      TRADERS.filter(
        (t) =>
          (!q || t.name.toLowerCase().includes(q.toLowerCase())) &&
          (style === "All" || t.style === style) &&
          (risk === "any" || (risk === "low" ? t.risk <= 5 : t.risk > 5)),
      ),
    [q, style, risk],
  )
  const mine = TRADERS.filter((t) => following.some((f) => f.traderId === t.id))

  return (
    <div>
      <PageHeader title="Discover traders" sub="Every trader is KYC-verified and ranked on real account data." />
      <Tabs defaultValue="leaderboard">
        <TabsList className="mb-6">
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="all">All traders</TabsTrigger>
          <TabsTrigger value="following">Following ({mine.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="leaderboard" className="space-y-8">
          <Podium linkBase="/discover" />
          <LeaderboardTable linkBase="/discover" />
        </TabsContent>
        <TabsContent value="all">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search traders" className="h-10 rounded-xl pl-9" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button key={s} onClick={() => setStyle(s)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", style === s ? "border-brand bg-brand/15 text-white" : "border-white/10 text-muted-foreground hover:text-white")}>
                  {s}
                </button>
              ))}
            </div>
            <div className="ml-auto flex gap-1.5">
              {(["any", "low", "high"] as const).map((r) => (
                <button key={r} onClick={() => setRisk(r)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", risk === r ? "border-mint bg-mint/10 text-white" : "border-white/10 text-muted-foreground")}>
                  {r === "any" ? "Any risk" : r === "low" ? "Lower risk" : "Higher risk"}
                </button>
              ))}
            </div>
          </div>
          <Stagger onMount key={`${q}-${style}-${risk}`} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" gap={0.04}>
            {list.map((t) => (
              <StaggerItem key={t.id}>
                <TraderCard trader={t} />
              </StaggerItem>
            ))}
          </Stagger>
          {!list.length && <p className="py-10 text-center text-muted-foreground">No traders match those filters.</p>}
        </TabsContent>
        <TabsContent value="following">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((t) => (
              <TraderCard key={t.id} trader={t} />
            ))}
          </div>
          {!mine.length && <p className="py-10 text-center text-muted-foreground">You’re not following anyone yet.</p>}
        </TabsContent>
      </Tabs>
    </div>
  )
}
