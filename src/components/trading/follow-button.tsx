"use client"

import { Check, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { traderById } from "@/lib/mock/traders"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

export function FollowButton({ traderId, className, size = "default" }: { traderId: string; className?: string; size?: "default" | "sm" | "lg" }) {
  const router = useRouter()
  const user = useDemo((s) => s.user)
  const following = useDemo((s) => s.following.some((f) => f.traderId === traderId))
  const follow = useDemo((s) => s.follow)
  const unfollow = useDemo((s) => s.unfollow)
  const t = traderById(traderId)

  return (
    <Button
      size={size}
      variant={following ? "outline" : "mint"}
      className={cn("min-w-28", className)}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        if (!user) {
          router.push(`/register?follow=${t.slug}`)
          return
        }
        if (following) {
          unfollow(traderId)
          toast(`Unfollowed ${t.name}`)
        } else {
          follow(traderId)
          toast.success(`Following ${t.name}`, { description: "You’ll get their next signal instantly." })
        }
      }}
    >
      {following ? <Check /> : <Plus />}
      {following ? "Following" : "Follow"}
    </Button>
  )
}
