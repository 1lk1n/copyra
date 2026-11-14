import {
  siApple,
  siBinance,
  siBitcoin,
  siBnbchain,
  siChainlink,
  siCoinbase,
  siDogecoin,
  siEthereum,
  siGmail,
  siKucoin,
  siNvidia,
  siOkx,
  siRobinhood,
  siSolana,
  siTelegram,
  siTesla,
  siWalletconnect,
  siXrp,
  type SimpleIcon,
} from "simple-icons"
import { cn } from "@/lib/utils"

const ICONS: Record<string, SimpleIcon> = {
  apple: siApple,
  binance: siBinance,
  bitcoin: siBitcoin,
  bnb: siBnbchain,
  chainlink: siChainlink,
  coinbase: siCoinbase,
  dogecoin: siDogecoin,
  ethereum: siEthereum,
  gmail: siGmail,
  kucoin: siKucoin,
  nvidia: siNvidia,
  okx: siOkx,
  robinhood: siRobinhood,
  solana: siSolana,
  telegram: siTelegram,
  tesla: siTesla,
  walletconnect: siWalletconnect,
  xrp: siXrp,
}

/** Brand logo from simple-icons, or a coloured monogram tile when no icon exists. */
export function BrandIcon({
  icon,
  name,
  color,
  className,
  tile = true,
}: {
  icon?: string
  name: string
  color: string
  className?: string
  tile?: boolean
}) {
  const si = icon ? ICONS[icon] : undefined
  const fill = si ? (si.hex === "000000" || si.hex === "181717" ? "#FFFFFF" : color) : color
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center overflow-hidden",
        tile && "rounded-xl border border-white/8 bg-white/[0.04]",
        className,
      )}
      style={tile ? { boxShadow: `inset 0 0 24px -12px ${color}` } : undefined}
      aria-hidden
    >
      {si ? (
        <svg viewBox="0 0 24 24" className="size-[52%]" fill={fill}>
          <path d={si.path} />
        </svg>
      ) : (
        <span className="font-display text-[0.8em] font-bold" style={{ color }}>
          {name
            .replace(/[^A-Za-z0-9 ]/g, "")
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)}
        </span>
      )}
    </span>
  )
}
