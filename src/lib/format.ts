// Always format with an explicit locale so server and client output match.
const LOCALE = "en-US"

const usd0 = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const usd2 = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const compactFmt = new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 1 })
const intFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })

export function usd(n: number, opts: { decimals?: boolean; sign?: boolean; compact?: boolean } = {}) {
  const abs = Math.abs(n)
  let body: string
  if (opts.compact && abs >= 10_000) body = "$" + compactFmt.format(abs)
  else body = (opts.decimals ? usd2 : usd0).format(abs)
  const sign = n < 0 ? "−" : opts.sign ? "+" : ""
  return sign + body
}

export function pct(n: number, opts: { sign?: boolean; decimals?: number } = {}) {
  const d = opts.decimals ?? 1
  const v = Math.abs(n * 100).toFixed(d)
  const sign = n < 0 ? "−" : opts.sign ? "+" : ""
  return `${sign}${v}%`
}

export const compact = (n: number) => compactFmt.format(n)
export const int = (n: number) => intFmt.format(n)

export function price(n: number) {
  const abs = Math.abs(n)
  const d = abs >= 1000 ? 2 : abs >= 1 ? 2 : abs >= 0.1 ? 4 : 5
  return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d }).format(n)
}

export function maskUser(seed: number) {
  return `User ••••${String(1000 + (Math.abs(Math.floor(seed)) % 9000)).padStart(4, "0")}`
}

export function ago(seconds: number) {
  if (seconds < 10) return "just now"
  if (seconds < 60) return `${Math.floor(seconds)}s ago`
  const m = Math.floor(seconds / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
