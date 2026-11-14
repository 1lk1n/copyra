import { ViewTransition } from "react"

const map = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page" }

/** Wrap the top of every page.tsx (never a layout) so route changes animate. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ViewTransition enter={map} exit={map} default="none">
      <div className={className}>{children}</div>
    </ViewTransition>
  )
}

/** Shared-element morph between pages (e.g. trader avatar → profile header). Names must be unique per page. */
export function Morph({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  )
}
