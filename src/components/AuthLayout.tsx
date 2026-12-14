"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Eye, EyeOff, Loader2, Activity, Gauge, MessageSquare } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { DiscordIcon, Logo } from "@/components/ui"
import { useLanguage } from "@/contexts/LanguageContext"

/** Split-screen auth frame: brand panel (desktop) + form card. */
export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { t } = useLanguage()
  const icons = [Activity, Gauge, MessageSquare]
  return (
    <main className="min-h-dvh grid lg:grid-cols-2">
      <aside className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 border-r" style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}>
        <div className="absolute inset-0 bg-spotlight pointer-events-none" />
        <div className="absolute inset-0 grid-bg pointer-events-none opacity-70" />
        <div className="relative"><Logo /></div>
        <div className="relative max-w-md">
          <h2 className="display text-6xl uppercase mb-8">{t.hero.line1} {t.hero.line2prefix} <span style={{ color: "var(--accent)" }}>{t.hero.heroWords[0]}</span></h2>
          <ul className="flex flex-col gap-4">
            {t.ui.features.slice(0, 3).map((f, i) => {
              const Icon = icons[i]
              return (
                <li key={f.title} className="flex gap-3">
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--accent-soft)", border: "1px solid var(--accent-line)" }}>
                    <Icon size={16} style={{ color: "var(--accent)" }} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{f.title}</p>
                    <p className="text-sm text-muted">{f.desc}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
        <p className="relative text-xs text-subtle">{t.footer}</p>
      </aside>

      <section className="flex flex-col items-center justify-center px-4 py-10 relative">
        <div className="absolute inset-0 bg-spotlight lg:hidden pointer-events-none" />
        <div className="lg:hidden mb-8 relative"><Logo /></div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-[400px]">
          <h1 className="text-2xl font-bold tracking-tight mb-1.5">{title}</h1>
          <p className="text-sm text-muted mb-8">{subtitle}</p>
          {children}
        </motion.div>
      </section>
    </main>
  )
}

export function DiscordAuthButton({ label, loadingLabel }: { label: string; loadingLabel: string }) {
  const [loading, setLoading] = useState(false)
  async function go() {
    setLoading(true)
    await createClient().auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/auth/callback`, queryParams: { prompt: "none" } },
    })
  }
  return (
    <button type="button" onClick={go} disabled={loading} className="btn btn-discord btn-lg w-full">
      {loading ? <Loader2 size={18} className="animate-spin" /> : <DiscordIcon size={18} />}
      {loading ? loadingLabel : label}
    </button>
  )
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 my-6">
      <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
      <span className="text-xs text-subtle">{label}</span>
      <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
    </div>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className="input pr-11" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 btn btn-ghost btn-sm btn-icon !w-8">
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-sm px-3.5 py-2.5 rounded-lg" style={{ background: "var(--accent-soft)", color: "#ff8a94", border: "1px solid var(--accent-line)" }}>
      {children}
    </p>
  )
}
