"use client"

import { MotionConfig } from "motion/react"
import { useEffect } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { bootstrap } from "@/lib/db/sync"
import { startPriceFeed } from "@/lib/prices"

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void bootstrap()
    return startPriceFeed()
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={150}>
        {children}
        <Toaster position="top-right" richColors={false} />
      </TooltipProvider>
    </MotionConfig>
  )
}
