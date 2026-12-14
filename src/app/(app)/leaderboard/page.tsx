"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Trophy, Crown, Send } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { getRankColor, REGIONS } from "@/lib/ranks"
import RankIcon from "@/components/RankIcon"
import { Avatar, EmptyState, PageHeader } from "@/components/ui"
import { useLanguage } from "@/contexts/LanguageContext"
import { useTr } from "@/lib/i18n"

type LeaderboardEntry = {
  id: string
  display_name: string
  rank: string | null
  rank_tier: string | null
  region: string | null
  avatar_url: string | null
  agent_mains: string[] | null
  position: number
  stats: { wins: number; losses: number; kd_ratio: number; headshot_rate: number; matches_played: number } | null
}

type SortKey = "rank" | "kd" | "hs" | "wins"
const MEDAL = ["#F5C451", "#C9CED6", "#CD8A4B"]

export default function LeaderboardPage() {
  const tr = useTr()
  const { t } = useLanguage()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [region, setRegion] = useState<string>("all")
  const [sort, setSort] = useState<SortKey>("rank")
  const [vip, setVip] = useState<{ id: string; active: boolean } | null>(null)
  const router = useRouter()

  useEffect(() => {
    const sb = createClient()
    sb.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await sb.from("profiles").select("vip_until").eq("id", user.id).single()
      setVip({ id: user.id, active: !!data?.vip_until && new Date(data.vip_until) > new Date() })
    })
  }, [])

  async function directMessage(id: string) {
    if (!vip?.active) return router.push("/dashboard")
    const { error } = await createClient().rpc("vip_start_chat", { p_target: id })
    if (!error) router.push("/matches")
  }

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((data) => { setEntries(data.leaderboard ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const list = useMemo(() => {
    const val = (e: LeaderboardEntry) =>
      sort === "kd" ? Number(e.stats?.kd_ratio ?? -1) : sort === "hs" ? Number(e.stats?.headshot_rate ?? -1) : sort === "wins" ? Number(e.stats?.wins ?? -1) : -e.position
    return entries.filter((e) => region === "all" || e.region === region).sort((a, b) => val(b) - val(a))
  }, [entries, region, sort])

  const sorts: { key: SortKey; label: string }[] = [
    { key: "rank", label: t.ui.sortRank }, { key: "kd", label: "K/D" }, { key: "hs", label: "HS%" }, { key: "wins", label: "Wins" },
  ]

  return (
    <div className="page">
      <PageHeader title={t.ui.lbTitle} subtitle={t.ui.lbSub} />

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          <button className="chip shrink-0" data-active={region === "all"} onClick={() => setRegion("all")}>{t.ui.allRegions}</button>
          {REGIONS.map((r) => (
            <button key={r.value} className="chip shrink-0 uppercase" data-active={region === r.value} onClick={() => setRegion(r.value)}>{r.value}</button>
          ))}
        </div>
        <div className="flex p-0.5 rounded-lg surface-2 self-start" role="group" aria-label="Sort">
          {sorts.map((s) => (
            <button key={s.key} onClick={() => setSort(s.key)} aria-pressed={sort === s.key}
              className="h-8 px-3 rounded-md text-xs font-semibold transition-colors"
              style={sort === s.key ? { background: "var(--surface-3)", color: "var(--foreground)" } : { color: "var(--subtle)" }}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-16 !rounded-xl" />)}</div>
      ) : list.length === 0 ? (
        <EmptyState icon={Trophy} title={t.ui.empty} />
      ) : (
        <>
          {/* Podium */}
          <div className="grid grid-cols-3 gap-2 md:gap-4 mb-6 items-end">
            {[list[1], list[0], list[2]].map((e, i) => {
              if (!e) return <div key={i} />
              const place = [2, 1, 3][i]
              const medal = MEDAL[place - 1]
              const color = getRankColor(e.rank_tier ?? "iron")
              return (
                <motion.div key={e.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}
                  className="surface relative overflow-hidden flex flex-col items-center text-center px-2 md:px-4 pb-4 md:pb-5"
                  style={{ paddingTop: place === 1 ? 32 : 20, borderColor: `${medal}40` }}>
                  <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${medal}, transparent)` }} />
                  <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(240px 120px at 50% 0%, ${medal}18, transparent)` }} />
                  {place === 1 && <Crown size={18} className="absolute top-3" style={{ color: medal }} />}
                  <Avatar profile={e} size={place === 1 ? 68 : 52} />
                  <p className="text-sm font-semibold truncate w-full mt-3">{e.display_name}</p>
                  <span className="flex items-center gap-1 text-xs mt-1 truncate max-w-full" style={{ color }}>
                    {e.rank && <RankIcon rank={e.rank} tier={e.rank_tier ?? "iron"} size={14} />}{e.rank ?? "—"}
                  </span>
                  <span className="display text-3xl mt-2" style={{ color: medal }}>#{place}</span>
                </motion.div>
              )
            })}
          </div>

          {/* Table */}
          <div className="surface overflow-hidden">
            <div className="hidden sm:grid grid-cols-[48px_1fr_80px_80px_80px] gap-3 px-4 h-10 items-center text-[11px] font-semibold uppercase tracking-wider text-subtle border-b" style={{ borderColor: "var(--border)" }}>
              <span>#</span><span>Player</span><span className="text-right">K/D</span><span className="text-right">HS%</span><span className="text-right">Wins</span>
            </div>
            <ol>
              {list.map((e, i) => {
                const color = getRankColor(e.rank_tier ?? "iron")
                const pos = i + 1
                return (
                  <motion.li key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 15) * 0.02 }}
                    className="grid grid-cols-[36px_1fr_64px] sm:grid-cols-[48px_1fr_80px_80px_80px] gap-3 px-4 py-3 items-center border-b last:border-b-0 hover:bg-white/[0.02] transition-colors"
                    style={{ borderColor: "var(--border)" }}>
                    <span className="text-sm font-bold tabular" style={{ color: pos <= 3 ? MEDAL[pos - 1] : "var(--subtle)" }}>{pos}</span>
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar profile={e} size={36} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{e.display_name}</p>
                        <p className="flex items-center gap-1.5 text-xs truncate" style={{ color }}>
                          {e.rank && <RankIcon rank={e.rank} tier={e.rank_tier ?? "iron"} size={13} />}{e.rank ?? "Unranked"}
                          {e.region && <span className="text-subtle uppercase">· {e.region}</span>}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold tabular text-right flex items-center justify-end gap-2" style={{ color: Number(e.stats?.kd_ratio) >= 1 ? "var(--foreground)" : "var(--muted)" }}>
                      {vip && e.id !== vip.id && (
                        <button onClick={() => directMessage(e.id)} title={vip.active ? tr("Direkt anschreiben (VIP)") : "VIP: über Einladungen freischalten"}
                          className="btn btn-ghost btn-icon btn-sm !w-7 !h-7" style={{ color: vip.active ? "var(--warning)" : "var(--subtle)" }} aria-label={tr("Direkt anschreiben")}>
                          <Send size={13} />
                        </button>
                      )}
                      {e.stats?.kd_ratio != null ? Number(e.stats.kd_ratio).toFixed(2) : "—"}
                    </span>
                    <span className="hidden sm:block text-sm tabular text-right text-muted">{e.stats?.headshot_rate != null ? `${Number(e.stats.headshot_rate).toFixed(1)}%` : "—"}</span>
                    <span className="hidden sm:block text-sm tabular text-right text-muted">{e.stats?.wins ?? "—"}</span>
                  </motion.li>
                )
              })}
            </ol>
          </div>
        </>
      )}
    </div>
  )
}
