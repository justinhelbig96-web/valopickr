"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Check, Heart, Layers, MessageSquare, Trophy, Activity, Circle, Gift, Copy, Crown } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Profile, ValorantStats, Match } from "@/types/database"
import { getRankColor, REGIONS } from "@/lib/ranks"
import RankIcon from "@/components/RankIcon"
import { Avatar, PageLoader, StatTile } from "@/components/ui"
import { useLanguage } from "@/contexts/LanguageContext"
import { profileChecklist } from "@/lib/profile"
import { useTr } from "@/lib/i18n"

type Recent = Match & { partner: Profile | undefined }

export default function DashboardPage() {
  const tr = useTr()
  const { t } = useLanguage()
  const [me, setMe] = useState<Profile | null>(null)
  const [stats, setStats] = useState<ValorantStats | null>(null)
  const [recent, setRecent] = useState<Recent[]>([])
  const [matchCount, setMatchCount] = useState(0)
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [invites, setInvites] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    ;(async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const [{ data: p }, { data: s }, { data: m }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("valorant_stats").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("matches").select("*").or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`).order("created_at", { ascending: false }),
      ])
      setMe(p); setStats(s)
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("invited_by", user.id).then(({ count }) => setInvites(count ?? 0))
      const rows = m ?? []
      setMatchCount(rows.length)
      if (rows.length) {
        const top = rows.slice(0, 4)
        const ids = top.map((r) => (r.user1_id === user.id ? r.user2_id : r.user1_id))
        const [{ data: partners }, { count }] = await Promise.all([
          supabase.from("profiles").select("*").in("id", ids),
          supabase.from("messages").select("id", { count: "exact", head: true })
            .in("match_id", rows.map((r) => r.id)).neq("sender_id", user.id).eq("read", false),
        ])
        const map = Object.fromEntries((partners ?? []).map((x) => [x.id, x]))
        setRecent(top.map((r) => ({ ...r, partner: map[r.user1_id === user.id ? r.user2_id : r.user1_id] })))
        setUnread(count ?? 0)
      }
      setLoading(false)
    })()
  }, [])

  if (loading) return <PageLoader />

  const checklist = profileChecklist(me)
  const pct = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100)
  const rankColor = getRankColor(me?.rank_tier ?? "iron")
  const vipActive = !!me?.vip_until && new Date(me.vip_until) > new Date()
  const winrate = stats && stats.wins + stats.losses > 0 ? Math.round((stats.wins / (stats.wins + stats.losses)) * 100) : null
  const item = (i: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.35 } })

  return (
    <div className="page">
      {/* Hero */}
      <motion.section {...item(0)} className="relative overflow-hidden surface p-6 md:p-8 mb-6">
        <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(600px 260px at 85% 0%, ${rankColor}1f, transparent 70%)` }} />
        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          <Avatar profile={me} size={72} />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-muted">{t.ui.welcome}</p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight truncate">{me?.display_name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {me?.rank && (
                <span className="badge" style={{ color: rankColor, borderColor: `${rankColor}40`, background: `${rankColor}12` }}>
                  <RankIcon rank={me.rank} tier={me.rank_tier ?? "iron"} size={14} /> {me.rank}
                </span>
              )}
              {me?.region && <span className="badge uppercase">{REGIONS.find((r) => r.value === me.region)?.label ?? me.region}</span>}
              {me?.riot_name && <span className="badge">{me.riot_name}#{me.riot_tag}</span>}
            </div>
          </div>
          <Link href="/discover" className="btn btn-primary btn-lg group">
            <Layers size={18} /> {t.ui.findDuo} <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </motion.section>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { label: t.ui.totalMatches, value: matchCount, icon: Heart, href: "/matches" },
          { label: t.ui.unread, value: unread, icon: MessageSquare, href: "/matches", hot: unread > 0 },
          { label: "K/D", value: stats?.kd_ratio != null ? Number(stats.kd_ratio).toFixed(2) : "—", icon: Activity, href: "/profile" },
          { label: "Winrate", value: winrate != null ? `${winrate}%` : "—", icon: Trophy, href: "/profile" },
        ].map((k, i) => (
          <motion.div key={k.label} {...item(i + 1)}>
            <Link href={k.href} className="surface card-hover p-4 md:p-5 flex flex-col gap-3 h-full">
              <span className="flex items-center justify-between text-xs font-semibold text-muted">
                {k.label}
                <k.icon size={15} style={{ color: k.hot ? "var(--accent)" : "var(--subtle)" }} />
              </span>
              <span className="text-3xl font-bold tabular tracking-tight" style={{ color: k.hot ? "var(--accent)" : undefined }}>{k.value}</span>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
        {/* Recent matches */}
        <motion.section {...item(5)} className="surface p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">{t.ui.recentMatches}</h2>
            {matchCount > 0 && <Link href="/matches" className="btn btn-ghost btn-sm">{t.ui.viewAll} <ArrowRight size={14} /></Link>}
          </div>
          {recent.length === 0 ? (
            <div className="surface-inset p-8 text-center">
              <Heart size={22} className="mx-auto mb-3" style={{ color: "var(--accent)" }} />
              <p className="text-sm text-muted mb-4">{t.ui.noMatchesYet}</p>
              <Link href="/discover" className="btn btn-primary btn-sm">{t.ui.findDuo}</Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-1">
              {recent.map((m) => (
                <li key={m.id}>
                  <Link href="/matches" className="flex items-center gap-3 p-2.5 -mx-2.5 rounded-xl interactive border border-transparent">
                    <Avatar profile={m.partner} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{m.partner?.display_name ?? "—"}</p>
                      <p className="text-xs truncate" style={{ color: getRankColor(m.partner?.rank_tier ?? "iron") }}>{m.partner?.rank ?? "Unranked"}</p>
                    </div>
                    <span className="text-xs text-subtle tabular">{new Date(m.created_at).toLocaleDateString("de", { day: "2-digit", month: "2-digit" })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </motion.section>

        <div className="flex flex-col gap-6">
          {/* Invite + VIP */}
          <motion.section {...item(5)} className="surface p-5 md:p-6 relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(300px 140px at 100% 0%, rgba(242,181,68,0.14), transparent)" }} />
            <div className="relative">
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-semibold flex items-center gap-2"><Gift size={16} style={{ color: "var(--warning)" }} /> {tr("Freunde einladen")}</h2>
                {vipActive && <span className="badge" style={{ color: "var(--warning)", borderColor: "rgba(242,181,68,0.4)" }}><Crown size={11} /> VIP bis {new Date(me!.vip_until!).toLocaleDateString("de")}</span>}
              </div>
              <p className="text-xs text-muted mb-4">{tr("Alle 3 Einladungen: 7 Tage VIP. VIPs können jeden direkt anschreiben – ohne Match.")}</p>
              <div className="flex gap-1.5 mb-3">
                {[0, 1, 2].map((i) => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < invites % 3 ? "var(--warning)" : "var(--surface-3)" }} />)}
              </div>
              <p className="text-xs text-subtle mb-3 tabular">{tr("{n} eingeladen · noch {m} bis zum nächsten Bonus", { n: invites, m: 3 - (invites % 3) })}</p>
              {me?.invite_code ? (
                <button onClick={() => { navigator.clipboard.writeText(`${location.origin}/auth/register?ref=${me.invite_code}`); setCopied(true) }} className="btn btn-secondary btn-sm w-full">
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? tr("Link kopiert") : tr("Einladungslink kopieren")}
                </button>
              ) : <p className="text-xs text-subtle">{tr("Einladungscode wird nach dem Datenbank-Update verfügbar.")}</p>}
            </div>
          </motion.section>

          {/* Profile strength */}
          <motion.section {...item(6)} className="surface p-5 md:p-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-semibold">{t.ui.completeness}</h2>
              <span className="text-sm font-bold tabular" style={{ color: pct === 100 ? "var(--success)" : "var(--accent)" }}>{pct}%</span>
            </div>
            <p className="text-xs text-muted mb-4">{t.ui.completeHint}</p>
            <div className="h-1.5 rounded-full overflow-hidden mb-4" style={{ background: "var(--surface-3)" }}>
              <motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                style={{ background: pct === 100 ? "var(--success)" : "var(--accent)" }} />
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm" style={{ color: c.done ? "var(--foreground)" : "var(--subtle)" }}>
                  {c.done ? <Check size={14} style={{ color: "var(--success)" }} /> : <Circle size={14} />}
                  {tr(c.label)}
                </li>
              ))}
            </ul>
            {pct < 100 && <Link href="/profile" className="btn btn-secondary btn-sm w-full mt-5">{t.profile.tabEdit} <ArrowRight size={14} /></Link>}
          </motion.section>

          {/* Stats */}
          <motion.section {...item(7)} className="surface p-5 md:p-6">
            <h2 className="font-semibold mb-4">{t.ui.yourStats}</h2>
            {stats ? (
              <div className="grid grid-cols-3 gap-2">
                <StatTile label="HS%" value={stats.headshot_rate != null ? `${Number(stats.headshot_rate).toFixed(1)}%` : null} />
                <StatTile label="Wins" value={stats.wins} />
                <StatTile label="Matches" value={stats.matches_played} />
              </div>
            ) : (
              <div className="surface-inset p-5 text-center">
                <p className="text-sm text-muted mb-3">{t.ui.statsEmpty}</p>
                <Link href={me?.riot_name ? "/profile" : "/onboarding"} className="btn btn-secondary btn-sm">{t.ui.linkRiot}</Link>
              </div>
            )}
          </motion.section>
        </div>
      </div>
    </div>
  )
}
