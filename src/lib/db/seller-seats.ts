"use client"

import { useEffect, useState } from "react"
import { CREATOR_PLAN } from "@/lib/config"
import { supabase } from "@/lib/supabase/client"

/** Free Creator-plan spots left: the first 30 sellers who sign up (demo sellers don't count). */
export function useFreeSellerSeats() {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    let alive = true
    supabase()
      .from("traders")
      .select("id", { count: "exact", head: true })
      .eq("is_demo", false)
      .then(({ count, error }) => {
        if (alive && !error && count != null) setLeft(Math.max(0, CREATOR_PLAN.freeSeats - count))
      })
    return () => {
      alive = false
    }
  }, [])
  return left
}
