import { COINS, getCandles } from "@/lib/server/market"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const u = new URL(req.url)
  const symbol = u.searchParams.get("symbol") ?? ""
  if (!COINS.includes(symbol)) return Response.json({ error: "Unsupported symbol" }, { status: 400 })
  try {
    const rows = await getCandles(symbol, "1h", 120)
    return Response.json(rows, { headers: { "Cache-Control": "public, s-maxage=30" } })
  } catch {
    return Response.json({ error: "Market data unavailable" }, { status: 503 })
  }
}
