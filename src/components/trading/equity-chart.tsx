"use client"

import { useId, useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { pct } from "@/lib/format"
import { PERIODS, type Period } from "@/lib/mock/traders"
import { cn } from "@/lib/utils"

const DAY0 = Date.UTC(2025, 10, 14)
const label = (i: number) =>
  new Date(DAY0 + i * 86400e3).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

export function PeriodTabs({ value, onChange, className }: { value: Period; onChange: (p: Period) => void; className?: string }) {
  return (
    <div className={cn("inline-flex rounded-xl border border-white/8 bg-white/[0.02] p-1", className)}>
      {PERIODS.map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          className={cn(
            "rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
            value === p.id ? "bg-brand text-white" : "text-muted-foreground hover:text-white",
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}

export function EquityChart({
  equity,
  height = 260,
  period: controlled,
  showTabs = true,
  className,
}: {
  equity: number[]
  height?: number
  period?: Period
  showTabs?: boolean
  className?: string
}) {
  const [own, setOwn] = useState<Period>("y1")
  const period = controlled ?? own
  const gid = useId().replace(/:/g, "")
  const days = PERIODS.find((p) => p.id === period)!.days
  const data = useMemo(() => {
    const start = equity.length - days
    const base = equity[Math.max(0, start - 1)]
    return equity.slice(start).map((v, i) => ({ i: start + i, v: v / base - 1 }))
  }, [equity, days])
  const ret = data[data.length - 1].v
  const color = ret >= 0 ? "#3EE7A6" : "#FF5C7A"

  return (
    <div className={className}>
      {showTabs && !controlled && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Return ({PERIODS.find((p) => p.id === period)!.label})</p>
            <p className={cn("font-display text-2xl font-bold tabular-nums", ret >= 0 ? "text-mint" : "text-loss")}>
              {pct(ret, { sign: true })}
            </p>
          </div>
          <PeriodTabs value={period} onChange={setOwn} />
        </div>
      )}
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis
              dataKey="i"
              tickFormatter={label}
              tick={{ fill: "#A7A3D1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={40}
            />
            <YAxis
              tickFormatter={(v) => pct(v, { decimals: 0 })}
              tick={{ fill: "#A7A3D1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: "rgba(154,77,252,0.5)" }}
              contentStyle={{ background: "#0D0F26", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
              labelFormatter={(i) => label(Number(i))}
              formatter={(v) => [pct(Number(v), { sign: true }), "Return"]}
            />
            <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${gid})`} animationDuration={900} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
