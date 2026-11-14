import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"

export function LogoMark({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <Image
      src="/brand/copyra-mark.png"
      alt=""
      width={size}
      height={size}
      priority
      className={cn("select-none", className)}
      draggable={false}
    />
  )
}

export function Logo({ className, href = "/", size = 32 }: { className?: string; href?: string; size?: number }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Copyra home">
      <LogoMark size={size} className="transition-transform duration-500 group-hover:-rotate-6" />
      <span className="font-display text-xl font-bold tracking-tight text-white">Copyra</span>
    </Link>
  )
}
