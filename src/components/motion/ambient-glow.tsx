import { cn } from "@/lib/utils"

/** Purple glow top-left + mint glow bottom-right, mirroring the logo banner. */
export function AmbientGlow({ subtle = false, className }: { subtle?: boolean; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)}>
      <div
        className="absolute -top-[20%] -left-[15%] size-[70vmax] rounded-full"
        style={{
          background: "radial-gradient(closest-side, rgb(115 56 250 / 0.55), rgb(71 26 183 / 0.2) 45%, transparent 75%)",
          opacity: subtle ? 0.35 : 0.8,
        }}
      />
      <div
        className="absolute -right-[20%] -bottom-[30%] size-[60vmax] rounded-full"
        style={{
          background: "radial-gradient(closest-side, rgb(62 231 166 / 0.4), rgb(62 231 166 / 0.08) 50%, transparent 75%)",
          opacity: subtle ? 0.25 : 0.6,
        }}
      />
      {!subtle && (
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgb(255 255 255 / 0.6) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.6) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, black, transparent)",
          }}
        />
      )}
    </div>
  )
}
