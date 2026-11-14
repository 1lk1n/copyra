export type Market = "crypto" | "stocks"

export interface Asset {
  symbol: string
  name: string
  market: Market
  base: number // seed price; crypto is replaced by live prices when available
  icon?: string
  color: string
}

export const ASSETS: Asset[] = [
  { symbol: "BTC", name: "Bitcoin", market: "crypto", base: 96480, icon: "bitcoin", color: "#F7931A" },
  { symbol: "ETH", name: "Ethereum", market: "crypto", base: 3462, icon: "ethereum", color: "#8C8CFF" },
  { symbol: "SOL", name: "Solana", market: "crypto", base: 186.4, icon: "solana", color: "#14F195" },
  { symbol: "BNB", name: "BNB", market: "crypto", base: 642.1, icon: "bnb", color: "#F0B90B" },
  { symbol: "XRP", name: "XRP", market: "crypto", base: 2.34, icon: "xrp", color: "#FFFFFF" },
  { symbol: "DOGE", name: "Dogecoin", market: "crypto", base: 0.312, icon: "dogecoin", color: "#C2A633" },
  { symbol: "LINK", name: "Chainlink", market: "crypto", base: 19.52, icon: "chainlink", color: "#375BD2" },
  { symbol: "AVAX", name: "Avalanche", market: "crypto", base: 34.1, color: "#E84142" },
  { symbol: "AAPL", name: "Apple", market: "stocks", base: 238.6, icon: "apple", color: "#E5E5E5" },
  { symbol: "TSLA", name: "Tesla", market: "stocks", base: 342.2, icon: "tesla", color: "#E31937" },
  { symbol: "NVDA", name: "NVIDIA", market: "stocks", base: 182.4, icon: "nvidia", color: "#76B900" },
  { symbol: "MSFT", name: "Microsoft", market: "stocks", base: 468.3, color: "#00A4EF" },
  { symbol: "AMZN", name: "Amazon", market: "stocks", base: 226.1, color: "#FF9900" },
  { symbol: "META", name: "Meta", market: "stocks", base: 712.5, color: "#0866FF" },
  { symbol: "SPY", name: "S&P 500 ETF", market: "stocks", base: 668.2, color: "#9A4DFC" },
  { symbol: "AMD", name: "AMD", market: "stocks", base: 214.7, color: "#ED1C24" },
]

export const assetBySymbol = (s: string) => ASSETS.find((a) => a.symbol === s)!
export const CRYPTO = ASSETS.filter((a) => a.market === "crypto").map((a) => a.symbol)
export const STOCKS = ASSETS.filter((a) => a.market === "stocks").map((a) => a.symbol)
