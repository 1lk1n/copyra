"use client"

import { CandlestickSeries, ColorType, createChart, LineStyle, type UTCTimestamp } from "lightweight-charts"
import { useEffect, useRef } from "react"
import { mulberry32 } from "@/lib/mock/seed"

/** Candles with entry / target / stop lines. Crypto uses real 1h Binance candles; stocks use sample candles. */
export function CandleChart({
  seed,
  last,
  lines,
  height = 300,
  symbol,
}: {
  seed: number
  last: number
  lines: { price: number; color: string; title: string }[]
  height?: number
  symbol?: string
}) {
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!el.current) return
    const chart = createChart(el.current, {
      height,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#A7A3D1", fontFamily: "inherit", attributionLogo: false },
      grid: { vertLines: { color: "rgba(255,255,255,0.04)" }, horzLines: { color: "rgba(255,255,255,0.04)" } },
      rightPriceScale: { borderColor: "rgba(255,255,255,0.08)" },
      timeScale: { borderColor: "rgba(255,255,255,0.08)", timeVisible: true },
      autoSize: true,
    })
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#3EE7A6",
      downColor: "#FF5C7A",
      borderVisible: false,
      wickUpColor: "#3EE7A6",
      wickDownColor: "#FF5C7A",
    })
    let alive = true
    const sample = () => {
      // stocks: sample candles built backwards from the current price
      const r = mulberry32(seed)
      const n = 90
      const closes: number[] = [last]
      for (let i = 1; i < n; i++) closes.unshift(closes[0] * (1 + (r() - 0.5) * 0.018))
      const now = Math.floor(Date.now() / 3600e3) * 3600
      series.setData(
        closes.map((c, i) => {
          const o = i ? closes[i - 1] : c * (1 + (r() - 0.5) * 0.01)
          const hi = Math.max(o, c) * (1 + r() * 0.006)
          const lo = Math.min(o, c) * (1 - r() * 0.006)
          return { time: (now - (n - 1 - i) * 3600) as UTCTimestamp, open: o, high: hi, low: lo, close: c }
        }),
      )
      chart.timeScale().fitContent()
    }
    if (symbol) {
      fetch(`/api/candles?symbol=${symbol}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((rows: { openTime: number; open: number; high: number; low: number; close: number }[]) => {
          if (!alive) return
          series.setData(rows.map((k) => ({ time: (k.openTime / 1000) as UTCTimestamp, open: k.open, high: k.high, low: k.low, close: k.close })))
          chart.timeScale().fitContent()
        })
        .catch(() => alive && sample())
    } else sample()
    for (const l of lines) series.createPriceLine({ price: l.price, color: l.color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: l.title })
    return () => {
      alive = false
      chart.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed])

  return <div ref={el} style={{ height }} className="w-full" />
}
