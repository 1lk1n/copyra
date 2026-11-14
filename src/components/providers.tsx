"use client"

import { MotionConfig } from "motion/react"
import { useEffect } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { startPriceFeed } from "@/lib/prices"
import { useDemo } from "@/lib/store"

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    Promise.resolve(useDemo.persist.rehydrate()).finally(() => useDemo.getState().setHydrated())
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
