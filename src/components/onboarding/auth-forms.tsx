"use client"

import { ArrowRight, Bot, Eye, EyeOff, Megaphone, Sparkles } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { enterDemo, signIn, signUp } from "@/lib/db/sync"
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo-accounts"
import { traderBySlug } from "@/lib/mock/traders"
import { useDemo, type Role } from "@/lib/store"
import { cn } from "@/lib/utils"

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-sm text-white/80">{label}</Label>
      {children}
    </div>
  )
}

function Password({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" className="h-11 rounded-xl pr-10" />
      <button type="button" onClick={() => setShow(!show)} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-white" aria-label="Toggle password">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

const homeFor = () => {
  const s = useDemo.getState()
  return !s.onboarded ? "/onboarding" : s.user?.role === "trader" ? "/studio" : "/dashboard"
}

function DemoShortcuts() {
  const router = useRouter()
  const [busy, setBusy] = useState<Role | null>(null)
  const go = async (role: Role) => {
    setBusy(role)
    try {
      await enterDemo(role)
      router.push(role === "trader" ? "/studio" : "/dashboard")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not sign in")
      setBusy(null)
    }
  }
  return (
    <div className="rounded-2xl border border-dashed border-brand/40 bg-brand/[0.06] p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-white">
        <Sparkles className="size-4 text-brand-light" /> Shared demo accounts
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Real accounts anyone can use: {DEMO_ACCOUNTS.follower.name} follows live sellers, {DEMO_ACCOUNTS.trader.name} publishes signals. Password: <span className="font-mono text-white/80">{DEMO_PASSWORD}</span>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" disabled={!!busy} onClick={() => go("follower")}>
          <Bot /> {busy === "follower" ? "Signing in…" : "As follower"}
        </Button>
        <Button variant="outline" disabled={!!busy} onClick={() => go("trader")}>
          <Megaphone /> {busy === "trader" ? "Signing in…" : "As trader"}
        </Button>
      </div>
    </div>
  )
}

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return toast.error("Enter your email and password.")
    setLoading(true)
    try {
      await signIn(email, password)
      router.push(homeFor())
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not log in")
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
      <h1 className="text-3xl font-bold text-white">Welcome back</h1>
      <p className="mt-2 text-muted-foreground">Log in to see today’s signals.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 rounded-xl" />
        </Field>
        <Field label="Password">
          <Password value={password} onChange={setPassword} />
        </Field>
        <div className="flex justify-end">
          <button type="button" onClick={() => toast.info("Password reset is not available in the demo version.")} className="text-xs text-brand-light hover:text-white">
            Forgot password?
          </button>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Logging in…" : "Log in"} <ArrowRight />
        </Button>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-white/8" /> or <span className="h-px flex-1 bg-white/8" />
      </div>
      <DemoShortcuts />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Copyra?{" "}
        <Link href="/register" className="font-semibold text-brand-light hover:text-white">
          Create an account
        </Link>
      </p>
    </motion.div>
  )
}

export function RegisterForm() {
  const router = useRouter()
  const params = useSearchParams()
  const follow = useDemo((s) => s.follow)
  const [role, setRole] = useState<Role>(params.get("role") === "trader" ? "trader" : "follower")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [agree, setAgree] = useState(true)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return toast.error("Enter your email.")
    if (password.length < 6) return toast.error("Password must be at least 6 characters.")
    setLoading(true)
    try {
      await signUp(name || (role === "trader" ? "New Trader" : "New Follower"), email, password, role)
      const followSlug = params.get("follow")
      if (followSlug) {
        const t = traderBySlug(followSlug)
        if (t) follow(t.id)
      }
      toast.success("Account created", { description: "$10,000 in demo funds added for paper trading." })
      const plan = params.get("plan")
      router.push(plan ? `/onboarding?plan=${plan}` : "/onboarding")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the account")
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
      <h1 className="text-3xl font-bold text-white">Create your account</h1>
      <p className="mt-2 text-muted-foreground">Two minutes to set up. Cancel anytime.</p>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {(
          [
            ["follower", Bot, "Follow traders", "Get signals or copy trades"],
            ["trader", Megaphone, "Sell signals", "Earn from your track record"],
          ] as const
        ).map(([r, Icon, title, sub]) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={cn(
              "relative rounded-2xl border p-4 text-left transition-all",
              role === r ? "border-brand bg-brand/10 shadow-glow" : "border-white/10 bg-card hover:border-white/20",
            )}
          >
            <Icon className={cn("size-5", role === r ? "text-brand-light" : "text-muted-foreground")} />
            <p className="mt-3 font-semibold text-white">{title}</p>
            <p className="text-xs text-muted-foreground">{sub}</p>
            {role === r && <motion.span layoutId="role-dot" className="absolute top-3 right-3 size-2.5 rounded-full bg-mint" />}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sam Rivera" className="h-11 rounded-xl" />
        </Field>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 rounded-xl" />
        </Field>
        <Field label="Password">
          <Password value={password} onChange={setPassword} />
        </Field>
        <label className="flex items-start gap-2.5 text-xs text-muted-foreground">
          <Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} className="mt-0.5" />
          I agree to the Terms and Risk Disclosure, and understand that trading involves risk.
        </label>
        <Button type="submit" size="lg" variant="hero" className="w-full" disabled={loading || !agree}>
          {loading ? "Creating account…" : "Continue to verification"} <ArrowRight />
        </Button>
      </form>
      <div className="mt-6">
        <DemoShortcuts />
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-light hover:text-white">
          Log in
        </Link>
      </p>
    </motion.div>
  )
}
