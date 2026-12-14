"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { Heart, MessageSquare, Search } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Match, Profile, Message } from "@/types/database"
import { getRankColor } from "@/lib/ranks"
import ChatWindow from "@/components/ChatWindow"
import { useLanguage } from "@/contexts/LanguageContext"
import { Avatar, EmptyState, PageLoader } from "@/components/ui"

type MatchWithPartner = Match & { partner: Profile; lastMessage?: Message | null; unread: number }

function timeLabel(iso: string) {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("de", { day: "2-digit", month: "2-digit" })
}

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchWithPartner[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [myId, setMyId] = useState("")
  const [query, setQuery] = useState("")
  const { t } = useLanguage()

  useEffect(() => {
    // Clear unread badge when user visits this page
    localStorage.setItem("lastMatchesVisit", new Date().toISOString())
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setMyId(user.id)

      const { data: matchRows } = await supabase
        .from("matches").select("*")
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order("created_at", { ascending: false })

      if (!matchRows?.length) { setLoading(false); return }

      const partnerIds = matchRows.map((m) => (m.user1_id === user.id ? m.user2_id : m.user1_id))
      const [{ data: partners }, { data: unreadRows }] = await Promise.all([
        supabase.from("profiles").select("*").in("id", partnerIds),
        supabase.from("messages").select("match_id").in("match_id", matchRows.map((m) => m.id)).neq("sender_id", user.id).eq("read", false),
      ])
      const partnerMap = Object.fromEntries((partners ?? []).map((p) => [p.id, p]))
      const unreadMap: Record<string, number> = {}
      for (const r of unreadRows ?? []) unreadMap[r.match_id] = (unreadMap[r.match_id] ?? 0) + 1

      const enriched = await Promise.all(matchRows.map(async (m) => {
        const { data: lastMsg } = await supabase.from("messages").select("*").eq("match_id", m.id)
          .order("created_at", { ascending: false }).limit(1).maybeSingle()
        return { ...m, partner: partnerMap[m.user1_id === user.id ? m.user2_id : m.user1_id], lastMessage: lastMsg ?? null, unread: unreadMap[m.id] ?? 0 }
      }))
      // Most recent activity first
      enriched.sort((a, b) => +new Date(b.lastMessage?.created_at ?? b.created_at) - +new Date(a.lastMessage?.created_at ?? a.created_at))
      setMatches(enriched.filter((m) => m.partner))
      setLoading(false)
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? matches.filter((m) => m.partner.display_name?.toLowerCase().includes(q) || m.partner.rank?.toLowerCase().includes(q)) : matches
  }, [matches, query])

  const active = matches.find((m) => m.id === activeId) ?? null

  function open(id: string) {
    setActiveId(id)
    setMatches((prev) => prev.map((m) => (m.id === id ? { ...m, unread: 0 } : m)))
  }

  if (loading) return <PageLoader />

  if (matches.length === 0) {
    return (
      <div className="page flex-1 flex items-center">
        <EmptyState icon={Heart} title={t.matches.emptyTitle} text={t.matches.emptySub}>
          <Link href="/discover" className="btn btn-primary">{t.matches.toDiscover}</Link>
        </EmptyState>
      </div>
    )
  }

  const totalUnread = matches.reduce((n, m) => n + m.unread, 0)

  return (
    <div className="flex-1 flex min-h-0 lg:h-dvh">
      {/* List */}
      <section className="w-full lg:w-[360px] lg:shrink-0 lg:border-r flex flex-col min-h-0" style={{ borderColor: "var(--border)" }}>
        <div className="px-4 pt-5 pb-3 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h1 className="text-xl font-bold tracking-tight">{t.matches.title}</h1>
            <span className="text-xs text-muted tabular">
              {matches.length} {matches.length === 1 ? t.matches.matchSingular : t.matches.matchPlural}
              {totalUnread > 0 && <> · <span style={{ color: "var(--accent)" }}>{totalUnread} {t.ui.unread.toLowerCase()}</span></>}
            </span>
          </div>
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.ui.searchMatches} className="input !h-10 pl-10" aria-label={t.ui.searchMatches} />
          </div>
        </div>

        {/* New matches strip */}
        {!query && (
          <div className="px-4 pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle mb-2.5">{t.matches.newMatches}</p>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {matches.slice(0, 12).map((m) => (
                <button key={m.id} onClick={() => open(m.id)} className="flex flex-col items-center gap-1.5 shrink-0 w-14 group">
                  <span className="relative transition-transform group-hover:-translate-y-0.5">
                    <Avatar profile={m.partner} size={52} />
                    {m.unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full" style={{ background: "var(--accent)", boxShadow: "0 0 0 2px var(--background)" }} />}
                  </span>
                  <span className="text-[11px] text-muted truncate w-full text-center">{m.partner.display_name?.split(/\s|#/)[0]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="px-2 pb-4 flex-1 overflow-y-auto">
          <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-subtle mb-1.5">{t.matches.messages}</p>
          {filtered.length === 0 && <p className="px-2 py-6 text-sm text-subtle text-center">—</p>}
          <ul className="flex flex-col gap-0.5">
            {filtered.map((m, i) => {
              const rankColor = getRankColor(m.partner.rank_tier ?? "iron")
              const selected = m.id === activeId
              return (
                <motion.li key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
                  <button onClick={() => open(m.id)}
                    className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition-colors hover:bg-white/[0.04]"
                    style={selected ? { background: "rgba(255,255,255,0.06)" } : undefined}>
                    <Avatar profile={m.partner} size={44} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm truncate ${m.unread ? "font-bold" : "font-semibold"}`}>{m.partner.display_name}</p>
                        <span className="text-[11px] text-subtle shrink-0 tabular">{timeLabel(m.lastMessage?.created_at ?? m.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs truncate flex-1" style={{ color: m.unread ? "var(--foreground)" : "var(--subtle)" }}>
                          {m.lastMessage ? `${m.lastMessage.sender_id === myId ? "Du: " : ""}${m.lastMessage.content}` : <span style={{ color: rankColor }}>{m.partner.rank ?? "Unranked"} · {t.matches.writeFirst}</span>}
                        </p>
                        {m.unread > 0 && <span className="kbd-count">{m.unread}</span>}
                      </div>
                    </div>
                  </button>
                </motion.li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* Chat pane (desktop) */}
      <section className="hidden lg:flex flex-1 min-w-0 flex-col">
        {active ? (
          <ChatWindow key={active.id} match={active} partner={active.partner} myId={myId} onBack={() => setActiveId(null)} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState icon={MessageSquare} title={t.ui.selectChat} text={t.ui.selectChatSub} />
          </div>
        )}
      </section>

      {/* Chat overlay (mobile) */}
      {active && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col" style={{ background: "var(--background)" }}>
          <ChatWindow key={active.id} match={active} partner={active.partner} myId={myId} onBack={() => setActiveId(null)} />
        </div>
      )}
    </div>
  )
}
