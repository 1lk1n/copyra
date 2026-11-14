import { getPrices } from "@/lib/server/market"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    return Response.json(await getPrices(), { headers: { "Cache-Control": "public, s-maxage=2, stale-while-revalidate=10" } })
  } catch {
    return Response.json({ error: "Market data unavailable" }, { status: 503 })
  }
}
