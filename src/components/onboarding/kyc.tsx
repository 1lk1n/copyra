"use client"

import { DemoNote } from "@/components/app/demo-note"
import { BadgeCheck, Camera, Check, CreditCard, FileText, IdCard, Loader2, ScanFace, Upload } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDemo } from "@/lib/store"
import { cn } from "@/lib/utils"

const COUNTRIES = ["United States", "United Kingdom", "Germany", "Azerbaijan", "Turkey", "United Arab Emirates", "Spain", "Poland", "Brazil", "Singapore"]
const DOCS = [
  { id: "passport", label: "Passport", icon: FileText },
  { id: "id", label: "ID card", icon: IdCard },
  { id: "license", label: "Driver’s license", icon: CreditCard },
]
const CHECKS = ["Document authenticity", "Face match", "Sanctions and PEP screening", "Address verification"]

type Sub = "details" | "document" | "selfie" | "checks"

export function KycFlow({ onDone }: { onDone: () => void }) {
  const user = useDemo((s) => s.user)
  const verifyKyc = useDemo((s) => s.verifyKyc)
  const [sub, setSub] = useState<Sub>("details")
  const [doc, setDoc] = useState("passport")
  const [uploaded, setUploaded] = useState<"none" | "scanning" | "done">("none")
  const [selfie, setSelfie] = useState<"none" | "scanning" | "done">("none")
  const [passed, setPassed] = useState(0)

  useEffect(() => {
    if (sub !== "checks") return
    if (passed >= CHECKS.length) {
      if (useDemo.getState().kyc !== "verified") verifyKyc()
      return
    }
    const t = setTimeout(() => setPassed((p) => p + 1), 650)
    return () => clearTimeout(t)
  }, [sub, passed, verifyKyc])

  const scan = (set: (s: "none" | "scanning" | "done") => void) => {
    set("scanning")
    setTimeout(() => set("done"), 2200)
  }

  const subs: Sub[] = ["details", "document", "selfie", "checks"]

  return (
    <div>
      <DemoNote className="mb-4">Simulation: no documents are uploaded or checked in the demo version. A KYC provider (e.g. Sumsub) plugs in here.</DemoNote>
      <div className="mb-6 flex gap-1.5">
        {subs.map((s, i) => (
          <span key={s} className={cn("h-1 flex-1 rounded-full transition-colors duration-500", subs.indexOf(sub) >= i ? "bg-mint" : "bg-white/10")} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        {sub === "details" && (
          <motion.div key="details" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Legal name</Label>
                <Input defaultValue={user?.name} className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Date of birth</Label>
                <Input type="date" defaultValue="1994-05-12" className="h-11 rounded-xl" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Country of residence</Label>
              <Select defaultValue="United States">
                <SelectTrigger className="h-11 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input defaultValue="221 Market Street, San Francisco, CA" className="h-11 rounded-xl" />
            </div>
            <Button size="lg" className="w-full" onClick={() => setSub("document")}>
              Continue
            </Button>
          </motion.div>
        )}

        {sub === "document" && (
          <motion.div key="document" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {DOCS.map((d) => (
                <button key={d.id} onClick={() => setDoc(d.id)} className={cn("rounded-xl border p-3 text-left", doc === d.id ? "border-brand bg-brand/10" : "border-white/10 bg-card")}>
                  <d.icon className={cn("size-5", doc === d.id ? "text-brand-light" : "text-muted-foreground")} />
                  <p className="mt-2 text-sm font-semibold text-white">{d.label}</p>
                </button>
              ))}
            </div>
            <button
              onClick={() => uploaded === "none" && scan(setUploaded)}
              className={cn(
                "relative flex h-48 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition-colors",
                uploaded === "done" ? "border-mint/50 bg-mint/[0.05]" : "border-white/15 bg-secondary/50 hover:border-brand/50",
              )}
            >
              {uploaded === "none" && (
                <>
                  <Upload className="size-7 text-brand-light" />
                  <p className="mt-3 font-semibold text-white">Upload the front of your {DOCS.find((d) => d.id === doc)!.label.toLowerCase()}</p>
                  <p className="text-xs text-muted-foreground">Click to use the sample document · JPG, PNG or PDF</p>
                </>
              )}
              {uploaded !== "none" && (
                <div className="relative h-32 w-52 rounded-xl bg-linear-to-br from-[#2a2f5c] to-[#1a1d3a] p-3 text-left shadow-xl">
                  <div className="flex gap-2">
                    <div className="h-14 w-11 rounded-md bg-white/15" />
                    <div className="flex-1 space-y-1.5 pt-1">
                      <div className="h-2 w-20 rounded bg-white/30" />
                      <div className="h-2 w-16 rounded bg-white/20" />
                      <div className="h-2 w-24 rounded bg-white/20" />
                    </div>
                  </div>
                  <div className="mt-3 space-y-1">
                    <div className="h-1.5 w-full rounded bg-white/15" />
                    <div className="h-1.5 w-4/5 rounded bg-white/15" />
                  </div>
                  {uploaded === "scanning" && <div className="absolute inset-x-0 h-0.5 animate-scan bg-mint shadow-[0_0_16px_4px_rgb(62_231_166/0.6)]" />}
                  {uploaded === "done" && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full bg-mint">
                      <Check className="size-4 text-navy" />
                    </motion.span>
                  )}
                </div>
              )}
              {uploaded === "scanning" && <p className="mt-3 text-xs text-muted-foreground">Reading document…</p>}
              {uploaded === "done" && <p className="mt-3 text-xs text-mint">Document captured</p>}
            </button>
            <Button size="lg" className="w-full" disabled={uploaded !== "done"} onClick={() => setSub("selfie")}>
              Continue
            </Button>
          </motion.div>
        )}

        {sub === "selfie" && (
          <motion.div key="selfie" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center space-y-5 text-center">
            <div className="relative flex size-52 items-center justify-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="47"
                  fill="none"
                  stroke="#3EE7A6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: selfie === "none" ? 0 : 1 }}
                  transition={{ duration: 2.1, ease: "easeInOut" }}
                />
              </svg>
              <div className="flex size-44 items-center justify-center overflow-hidden rounded-full bg-linear-to-b from-secondary to-card">
                {selfie === "done" ? <BadgeCheck className="size-16 text-mint" /> : <ScanFace className={cn("size-16", selfie === "scanning" ? "animate-pulse text-mint" : "text-muted-foreground")} />}
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              {selfie === "none" ? "Center your face in the circle. We’ll match it to your document." : selfie === "scanning" ? "Hold still…" : "Face captured"}
            </p>
            {selfie === "done" ? (
              <Button size="lg" className="w-full" onClick={() => setSub("checks")}>
                Run verification
              </Button>
            ) : (
              <Button size="lg" variant="outline" className="w-full" disabled={selfie === "scanning"} onClick={() => scan(setSelfie)}>
                <Camera /> {selfie === "scanning" ? "Scanning…" : "Start face check"}
              </Button>
            )}
          </motion.div>
        )}

        {sub === "checks" && (
          <motion.div key="checks" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-3">
            {CHECKS.map((c, i) => (
              <div key={c} className="flex items-center gap-3 rounded-xl bg-secondary px-4 py-3">
                {passed > i ? (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex size-6 items-center justify-center rounded-full bg-mint">
                    <Check className="size-3.5 text-navy" />
                  </motion.span>
                ) : passed === i ? (
                  <Loader2 className="size-6 animate-spin text-brand-light" />
                ) : (
                  <span className="size-6 rounded-full border border-white/15" />
                )}
                <span className={cn("text-sm", passed > i ? "text-white" : "text-muted-foreground")}>{c}</span>
              </div>
            ))}
            <AnimatePresence>
              {passed >= CHECKS.length && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-mint/30 bg-mint/[0.06] p-5 text-center">
                  <BadgeCheck className="mx-auto size-10 text-mint" />
                  <p className="mt-2 text-lg font-bold text-white">Identity verified</p>
                  <p className="text-sm text-mint">+50 XP</p>
                  <Button size="lg" className="mt-4 w-full" onClick={onDone}>
                    Continue
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
