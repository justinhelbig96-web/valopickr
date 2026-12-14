"use client"

import Image from "next/image"
import { useState } from "react"
import Link from "next/link"
import { Loader2, type LucideIcon } from "lucide-react"
import type { Profile } from "@/types/database"
import { getRankColor } from "@/lib/ranks"
import { getAgentPortrait } from "@/lib/agentImages"
import { useLanguage } from "@/contexts/LanguageContext"
import { LOCALES } from "@/lib/translations"
import { cn } from "@/lib/utils"

export const DISCORD_URL = "https://discord.gg/aK2xNfAfEa"

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="logo-brand flex items-center gap-2.5 shrink-0" aria-label="ValoPickr">
      <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg" priority />
      {!compact && (
        <span className="font-bebas text-[22px] tracking-[0.12em] leading-none pt-0.5">
          <span style={{ color: "var(--accent)" }}>VALO</span>PICKR
        </span>
      )}
    </Link>
  )
}

export function DiscordIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  )
}

type AvatarProfile = Pick<Profile, "display_name" | "avatar_url" | "rank_tier"> & { agent_mains?: string[] | null }

/** Photo → agent portrait → initial, ringed in the rank colour. */
export function Avatar({ profile, size = 40, ring = true, className }: { profile: AvatarProfile | null | undefined; size?: number; ring?: boolean; className?: string }) {
  const color = getRankColor(profile?.rank_tier ?? "iron")
  const agent = profile?.agent_mains?.[0] ? getAgentPortrait(profile.agent_mains[0]) : null
  // Fall back to agent/initial when the stored photo URL is dead (expired CDN link, private bucket).
  const [broken, setBroken] = useState<string | null>(null)
  const photo = profile?.avatar_url && profile.avatar_url !== broken ? profile.avatar_url : null
  return (
    <span
      className={cn("relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 font-bold", className)}
      style={{
        width: size, height: size, fontSize: size * 0.4,
        background: `linear-gradient(160deg, ${color}33, ${color}0d)`, color,
        boxShadow: ring ? `0 0 0 2px var(--background), 0 0 0 3px ${color}66` : undefined,
      }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="w-full h-full object-cover" loading="lazy" onError={() => setBroken(photo)} />
      ) : agent ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={agent} alt="" className="w-full h-full" loading="lazy"
          style={{ objectFit: "contain", objectPosition: "bottom center", transform: "scale(1.6) translateY(8%)" }} />
      ) : (
        <span>{profile?.display_name?.[0]?.toUpperCase() ?? "?"}</span>
      )}
    </span>
  )
}

export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={cn("animate-spin", className)} style={{ color: "var(--accent)" }} />
}

export function PageLoader() {
  return (
    <div className="flex-1 min-h-[50vh] flex items-center justify-center">
      <Spinner size={26} />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center max-w-sm mx-auto py-12 px-4">
      <div className="relative mb-6">
        <div className="absolute inset-0 rounded-2xl blur-2xl" style={{ background: "rgba(255,70,85,0.18)" }} />
        <div className="relative w-16 h-16 rounded-2xl flex items-center justify-center surface-2">
          <Icon size={26} style={{ color: "var(--accent)" }} />
        </div>
      </div>
      <h2 className="text-lg font-bold mb-1.5">{title}</h2>
      {text && <p className="text-sm text-muted leading-relaxed mb-6 whitespace-pre-line">{text}</p>}
      {children && <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">{children}</div>}
    </div>
  )
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { locale, setLocale } = useLanguage()
  return (
    <div className={cn("flex items-center p-0.5 rounded-lg surface-2", className)} role="group" aria-label="Language">
      {LOCALES.map((l) => (
        <button key={l.code} onClick={() => setLocale(l.code)} aria-pressed={locale === l.code}
          className="h-7 px-2.5 rounded-md text-[11px] font-bold tracking-wide transition-colors"
          style={locale === l.code ? { background: "var(--surface-3)", color: "var(--foreground)" } : { color: "var(--subtle)" }}>
          {l.label}
        </button>
      ))}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl md:text-[28px] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

export function StatTile({ label, value, accent, loading }: { label: string; value: React.ReactNode; accent?: string; loading?: boolean }) {
  return (
    <div className="surface-inset px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle mb-1">{label}</p>
      {loading ? <div className="skeleton h-5 w-12" /> : (
        <p className="text-lg font-bold tabular leading-tight" style={{ color: accent ?? "var(--foreground)" }}>{value ?? "—"}</p>
      )}
    </div>
  )
}
