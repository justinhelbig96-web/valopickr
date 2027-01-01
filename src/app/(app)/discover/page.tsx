"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { motion, useMotionValue, useTransform, AnimatePresence, type AnimationDefinition, type Variants } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { getRankColor, getRankIndex, RANKS, REGIONS } from "@/lib/ranks"
import RankIcon from "@/components/RankIcon"
import type { Profile, ValorantStats } from "@/types/database"
import { Heart, X, Globe, RotateCcw, SlidersHorizontal, Layers, Copy, Check, Undo2, ThumbsUp, Crown } from "lucide-react"
import Link from "next/link"
import ReportButton from "@/components/ReportButton"
import { useTr } from "@/lib/i18n"
import MatchModal from "@/components/MatchModal"
import RankFilterPanel, { type FilterValue } from "@/components/RankFilterPanel"
import { getAgentPortrait } from "@/lib/agentImages"
import { useLanguage } from "@/contexts/LanguageContext"
import { getPlaystyle, getGender, toUrl } from "@/lib/playstyles"
import { DiscordIcon, EmptyState, StatTile } from "@/components/ui"

type ProfileWithStats = Profile & { stats?: ValorantStats | null }
type PendingSwipe = { profile: ProfileWithStats; direction: "left" | "right"; phase: "animating" | "saving" }

const swipeCardVariants = {
  idle: { x: 0, rotate: 0, opacity: 1, scale: 1, y: 0 },
  left: { x: -600, rotate: -18, opacity: 0, transition: { duration: 0.32, ease: "easeIn" } },
  right: { x: 600, rotate: 18, opacity: 0, transition: { duration: 0.32, ease: "easeIn" } },
} satisfies Variants

function getCompatParts(me: Profile, other: ProfileWithStats) {
  const myL = me.languages ?? []
  const otherL = other.languages ?? []
  const diff = me.rank_tier && other.rank_tier ? Math.abs(getRankIndex(me.rank_tier) - getRankIndex(other.rank_tier)) : null
  return [
    { label: "Region", pts: me.region && me.region === other.region ? 30 : 0, max: 30 },
    { label: "Rang-Abstand", pts: diff == null ? 0 : Math.max(0, 30 - diff * 7), max: 30 },
    { label: "Spielstil", pts: me.playstyle && me.playstyle === other.playstyle ? 20 : 0, max: 20 },
    { label: "Sprachen", pts: myL.length && otherL.length ? Math.round((myL.filter((l) => otherL.includes(l)).length / Math.max(myL.length, otherL.length)) * 20) : 0, max: 20 },
  ]
}

function getCompatScore(me: Profile, other: ProfileWithStats): number {
  return Math.min(100, getCompatParts(me, other).reduce((n, p) => n + p.pts, 0))
}

function isOnline(profile: ProfileWithStats): boolean {
  if (!profile.last_seen) return false
  return Date.now() - new Date(profile.last_seen).getTime() < 30 * 60 * 1000
}

const PLACEHOLDER_AGENTS = ["Jett", "Phoenix", "Sage", "Omen", "Reyna", "Sova", "Killjoy", "Raze", "Viper", "Cypher"]
const hashId = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

const CARD = "w-[min(400px,calc(100vw-32px))] h-[min(600px,calc(100dvh-250px))] min-h-[460px]"

export default function DiscoverPage() {
  const tr = useTr()
  const [profiles, setProfiles] = useState<ProfileWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [matchedProfile, setMatchedProfile] = useState<ProfileWithStats | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [rankFilter, setRankFilter] = useState<FilterValue>({ min: "iron", max: "radiant", regions: [], playstyles: [], languages: [] })
  const [myProfile, setMyProfile] = useState<Profile | null>(null)
  const [swipeDir, setSwipeDir] = useState<"left" | "right" | null>(null)
  const [swipeError, setSwipeError] = useState<string | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [statsLoading, setStatsLoading] = useState<Set<string>>(new Set())
  const [copied, setCopied] = useState(false)
  const [lastSwiped, setLastSwiped] = useState<ProfileWithStats | null>(null)
  const [undoMsg, setUndoMsg] = useState<string | null>(null)
  const [rep, setRep] = useState<Record<string, { up: number; down: number }>>({})
  const { t } = useLanguage()
  const swipingRef = useRef<PendingSwipe | null>(null)
  const undoingRef = useRef(false)
  const completedProfileIds = useRef(new Set<string>())
  const profilesRequest = useRef(0)
  const myIdRef = useRef<string | null>(null)

  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 220], [-14, 14])
  const likeOpacity = useTransform(x, [30, 120], [0, 1])
  const nopeOpacity = useTransform(x, [-120, -30], [1, 0])

  const fetchProfiles = useCallback(async (reset = false) => {
    if (swipingRef.current || undoingRef.current) return
    const request = ++profilesRequest.current
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { if (request === profilesRequest.current) setLoading(false); return }

    const { data: me } = await supabase.from("profiles").select("*").eq("id", user.id).single()
    if (request !== profilesRequest.current) return
    setMyProfile(me)
    myIdRef.current = user.id

    const { data: swipes } = await supabase.from("swipes").select("to_user_id").eq("from_user_id", user.id)
    const swipedIds = swipes?.map((s) => s.to_user_id) ?? []

    let query = supabase
      .from("profiles")
      .select("*, valorant_stats(*)")
      .neq("id", user.id)
      .not("display_name", "is", null)
      .order("created_at", { ascending: false })

    if (swipedIds.length > 0) {
      query = query.not("id", "in", `(${swipedIds.join(",")})`)
    }

    const minIdx = RANKS.findIndex((r) => r.tier === rankFilter.min)
    const maxIdx = RANKS.findIndex((r) => r.tier === rankFilter.max)
    const allowedTiers = RANKS.slice(Math.max(0, minIdx), Math.min(RANKS.length, maxIdx + 1)).map((r) => r.tier)
    if (allowedTiers.length < RANKS.length) query = query.in("rank_tier", allowedTiers)
    if (rankFilter.regions.length > 0) query = query.in("region", rankFilter.regions)
    if (rankFilter.playstyles.length > 0) query = query.in("playstyle", rankFilter.playstyles)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (rankFilter.languages.length > 0) query = (query as any).overlaps("languages", rankFilter.languages)

    const { data } = await query.limit(50)
    if (request !== profilesRequest.current) return
    const mapped: ProfileWithStats[] = (data ?? []).map((p: Record<string, unknown>) => ({
      ...(p as Profile),
      stats: Array.isArray(p.valorant_stats) ? (p.valorant_stats[0] as ValorantStats ?? null) : null,
    }))
    const available = mapped.filter(p => !completedProfileIds.current.has(p.id))
    setProfiles(previous => {
      if (reset) return available
      // New arrivals belong behind the current queue, rather than replacing
      // the card the user is about to swipe.
      const byId = new Map(available.map(p => [p.id, p]))
      const retained = previous.filter(p => byId.has(p.id)).map(p => byId.get(p.id)!)
      const retainedIds = new Set(retained.map(p => p.id))
      return [...retained, ...available.filter(p => !retainedIds.has(p.id))]
    })
    if (mapped.length) {
      supabase.from("reputation").select("user_id, up, down").in("user_id", mapped.map((m) => m.id))
        .then(({ data }) => setRep(Object.fromEntries((data ?? []).map((r) => [r.user_id, r]))))
    }
    setSwipeDir(null)
    x.set(0)
    setLoading(false)

    const missing = mapped.filter((p) => p.riot_name && p.riot_tag && !p.stats)
    if (missing.length > 0) autoFetchStats(missing, supabase)
  }, [rankFilter, x])

  async function autoFetchStats(list: ProfileWithStats[], supabase: ReturnType<typeof createClient>) {
    const valid = list.filter((p) => p.riot_name && p.riot_tag)
    if (valid.length === 0) return
    setStatsLoading((prev) => { const next = new Set(prev); valid.forEach((p) => next.add(p.id)); return next })

    let i = 0
    async function fetchOne(p: ProfileWithStats) {
      try {
        const region = p.region?.toLowerCase() ?? "eu"
        const res = await fetch(`/api/valorant/player?name=${encodeURIComponent(p.riot_name!)}&tag=${encodeURIComponent(p.riot_tag!)}&region=${region}`)
        if (!res.ok) throw new Error("not ok")
        const data = await res.json()
        if (!data.stats) throw new Error("no stats")
        const statsRow = {
          user_id: p.id,
          wins: data.stats.wins ?? 0,
          losses: data.stats.losses ?? 0,
          kd_ratio: data.stats.kd ?? 0,
          headshot_rate: data.stats.headshotRate ?? 0,
          avg_score: data.stats.avgScore ?? 0,
          matches_played: data.stats.matchesPlayed ?? 0,
          playtime_hours: 0,
          updated_at: new Date().toISOString(),
        }
        await supabase.from("valorant_stats").upsert(statsRow, { onConflict: "user_id" })
        setProfiles((prev) => prev.map((pr) => pr.id === p.id ? { ...pr, stats: { ...statsRow, id: pr.id } as ValorantStats } : pr))
      } catch {
        /* stats stay empty — card shows "—" */
      } finally {
        setStatsLoading((prev) => { const next = new Set(prev); next.delete(p.id); return next })
      }
    }
    async function worker() { while (i < valid.length) await fetchOne(valid[i++]) }
    await Promise.all(Array.from({ length: Math.min(3, valid.length) }, worker))
  }

  useEffect(() => { void fetchProfiles(true) }, [fetchProfiles])
  useEffect(() => () => {
    profilesRequest.current += 1
    swipingRef.current = null
  }, [])

  // Realtime: show match animation for the FIRST swiper when the other person completes the match
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("matches-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "matches" }, async (payload) => {
        const myId = myIdRef.current
        if (!myId) return
        const row = payload.new as { user1_id: string; user2_id: string }
        if (row.user1_id !== myId && row.user2_id !== myId) return
        const partnerId = row.user1_id === myId ? row.user2_id : row.user1_id
        const { data: partner } = await supabase.from("profiles").select("*, valorant_stats(*)").eq("id", partnerId).single()
        if (partner) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const raw = partner as any
          const stats = Array.isArray(raw.valorant_stats) ? (raw.valorant_stats[0] ?? null) : null
          setMatchedProfile((prev) => prev ?? { ...raw, stats })
        }
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [])

  const triggerSwipe = useCallback((direction: "left" | "right") => {
    const profile = profiles[0]
    if (swipingRef.current || undoingRef.current || loading || matchedProfile || !profile || completedProfileIds.current.has(profile.id)) return
    swipingRef.current = { profile, direction, phase: "animating" }
    setSwipeError(null)
    setSwipeDir(direction)
  }, [profiles, loading, matchedProfile])

  // Keyboard shortcuts: ← pass, → like
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat || showFilters || matchedProfile || (e.target instanceof Element && e.target.closest("input,textarea,[contenteditable=true]"))) return
      if (e.key === "ArrowLeft") triggerSwipe("left")
      if (e.key === "ArrowRight") triggerSwipe("right")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [triggerSwipe, showFilters, matchedProfile])

  async function onAnimationComplete(profileId: string, definition: AnimationDefinition) {
    const swipe = swipingRef.current
    if (!swipe || swipe.phase !== "animating" || swipe.profile.id !== profileId || definition !== swipe.direction) return
    // Claim completion before awaiting: duplicate or stale animation callbacks
    // must not save the same swipe twice or advance another person's card.
    swipe.phase = "saving"
    try {
      const res = await fetch("/api/swipe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: swipe.profile.id, direction: swipe.direction }),
      })
      if (!res.ok) throw new Error("Swipe failed")
      const data = await res.json()
      if (swipingRef.current !== swipe) return
      if (data.matched) setMatchedProfile(swipe.profile)
      setLastSwiped(swipe.profile)
      completedProfileIds.current.add(swipe.profile.id)
      setProfiles(previous => previous.filter(p => p.id !== swipe.profile.id))
      setCopied(false)
    } catch {
      if (swipingRef.current === swipe) setSwipeError(tr("Swipe konnte nicht gespeichert werden. Bitte erneut versuchen."))
    } finally {
      if (swipingRef.current === swipe) {
        x.set(0)
        setSwipeDir(null)
        swipingRef.current = null
      }
    }
  }

  async function undo() {
    if (!lastSwiped || swipingRef.current || undoingRef.current || matchedProfile) return
    const back = lastSwiped
    undoingRef.current = true
    setUndoing(true)
    try {
      const { error } = await createClient().rpc("vip_undo_swipe")
      if (error) {
        setUndoMsg(error.message.includes("VIP") ? tr("Undo ist ein VIP-Feature") : tr("Undo nicht möglich"))
        setTimeout(() => setUndoMsg(null), 2500)
        return
      }
      completedProfileIds.current.delete(back.id)
      setProfiles(previous => [back, ...previous.filter(p => p.id !== back.id)])
      setLastSwiped(null)
      setCopied(false)
      x.set(0)
    } catch {
      setUndoMsg(tr("Undo nicht möglich"))
    } finally {
      undoingRef.current = false
      setUndoing(false)
    }
  }

  function handleDragEnd(_: unknown, info: { offset: { x: number }; velocity: { x: number } }) {
    const threshold = Math.abs(info.velocity.x) > 400 ? 60 : 110
    if (info.offset.x > threshold) triggerSwipe("right")
    else if (info.offset.x < -threshold) triggerSwipe("left")
    else x.set(0)
  }

  const p = profiles[0]
  const rankColor = getRankColor(p?.rank_tier ?? "iron")
  const compat = myProfile && p ? getCompatScore(myProfile, p) : null
  const compatColor = compat == null ? "" : compat >= 70 ? "var(--success)" : compat >= 45 ? "var(--warning)" : "#f97316"
  const activeFilters = [rankFilter.min !== "iron" || rankFilter.max !== "radiant", rankFilter.regions.length > 0, rankFilter.playstyles.length > 0, rankFilter.languages.length > 0].filter(Boolean).length
  const remaining = profiles.length
  const statsPending = !!p && !p.stats && !!p.riot_name && statsLoading.has(p.id)
  const ps = getPlaystyle(p?.playstyle)

  return (
    <div className="flex-1 flex flex-col">
      {/* Toolbar */}
      <div className="sticky top-14 lg:top-0 z-30 glass border-b" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-6xl mx-auto px-4 md:px-8 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="font-semibold">{t.ui.discover}</h1>
            {!loading && <span className="badge tabular">{remaining}</span>}
          </div>
          <div className="flex items-center gap-2">
            <Link href="/likes" className="btn btn-ghost btn-sm"><Heart size={14} /><span className="hidden sm:inline">{tr("Likes")}</span></Link>
            <button onClick={() => void fetchProfiles()} disabled={swipeDir !== null || undoing} className="btn btn-ghost btn-sm" aria-label={t.ui.refresh}><RotateCcw size={14} /><span className="hidden sm:inline">{t.ui.refresh}</span></button>
            <button onClick={() => setShowFilters(true)} disabled={swipeDir !== null || undoing} className={`btn btn-sm ${activeFilters ? "btn-secondary" : "btn-ghost"}`} style={activeFilters ? { borderColor: "var(--accent-line)", color: "#fff" } : undefined}>
              <SlidersHorizontal size={14} /> {t.discover.filter}
              {activeFilters > 0 && <span className="kbd-count">{activeFilters}</span>}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && <RankFilterPanel value={rankFilter} onChange={value => { if (!swipingRef.current && !undoingRef.current) setRankFilter(value) }} onClose={() => setShowFilters(false)} />}
      </AnimatePresence>

      <div className="relative flex-1 flex items-center justify-center gap-10 px-4 py-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none transition-[background] duration-700" style={{ background: p ? `radial-gradient(700px 500px at 50% 40%, ${rankColor}1c, transparent 70%)` : undefined }} />
        <div className="absolute inset-0 grid-bg pointer-events-none" style={{ maskImage: "radial-gradient(ellipse at center, #000 20%, transparent 70%)", WebkitMaskImage: "radial-gradient(ellipse at center, #000 20%, transparent 70%)" }} />
        <div className="relative flex flex-col items-center">
        {loading ? (
          <div className={`${CARD} rounded-[22px] surface overflow-hidden flex flex-col`} aria-busy="true" aria-label={t.discover.loading}>
            <div className="skeleton !rounded-none flex-1" />
            <div className="p-5 flex flex-col gap-3">
              <div className="skeleton h-6 w-1/2" />
              <div className="skeleton h-4 w-1/3" />
              <div className="grid grid-cols-3 gap-2"><div className="skeleton h-14" /><div className="skeleton h-14" /><div className="skeleton h-14" /></div>
            </div>
          </div>
        ) : !p ? (
          <EmptyState icon={Layers} title={t.discover.emptyTitle} text={t.discover.emptySub}>
            <button onClick={() => void fetchProfiles()} className="btn btn-primary"><RotateCcw size={15} />{t.discover.reload}</button>
            <button onClick={() => setShowFilters(true)} className="btn btn-secondary"><SlidersHorizontal size={15} />{t.discover.adjustFilters}</button>
          </EmptyState>
        ) : (
          <>
            <div className={`relative ${CARD}`}>
              {/* Stack behind */}
              {[2, 1].map((d) => profiles[d] && (
                <div key={d} className="absolute inset-0 rounded-[22px] surface"
                  style={{ transform: `scale(${1 - d * 0.04}) translateY(${d * 12}px)`, opacity: 1 - d * 0.3, zIndex: 3 - d }} />
              ))}

              <AnimatePresence>
                <motion.article
                  key={p.id}
                  drag={swipeDir ? false : "x"}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.8}
                  initial={{ scale: 0.96, opacity: 0, y: 8 }}
                  variants={swipeCardVariants}
                  animate={swipeDir ?? "idle"}
                  onAnimationComplete={definition => void onAnimationComplete(p.id, definition)}
                  onDragEnd={handleDragEnd}
                  className="absolute inset-0 rounded-[22px] overflow-hidden cursor-grab active:cursor-grabbing select-none flex flex-col"
                  style={{ x, rotate, zIndex: 10, background: "var(--surface-1)", border: `1px solid ${rankColor}40`, boxShadow: `var(--shadow-lg), 0 0 60px -20px ${rankColor}55` }}
                >
                  {/* Stamps */}
                  <motion.div className="absolute top-6 left-5 z-20 px-3 py-1 rounded-lg font-black text-2xl tracking-wider pointer-events-none"
                    style={{ opacity: likeOpacity, border: "3px solid var(--success)", color: "var(--success)", rotate: -14 }}>
                    {t.discover.likeStamp}
                  </motion.div>
                  <motion.div className="absolute top-6 right-5 z-20 px-3 py-1 rounded-lg font-black text-2xl tracking-wider pointer-events-none"
                    style={{ opacity: nopeOpacity, border: "3px solid var(--accent)", color: "var(--accent)", rotate: 14 }}>
                    {t.discover.nopeStamp}
                  </motion.div>

                  {/* Visual */}
                  <div className="relative flex-1 min-h-0 overflow-hidden" style={{ background: `linear-gradient(165deg, ${rankColor}30 0%, ${rankColor}08 45%, var(--surface-1) 100%)` }}>
                    {p.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.avatar_url} alt={p.display_name} className="w-full h-full object-cover" draggable={false} />
                    ) : (() => {
                      const portrait = p.agent_mains?.[0] ? getAgentPortrait(p.agent_mains[0]) : null
                      return portrait ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={portrait} alt={p.agent_mains![0]} draggable={false} className="absolute inset-0 w-full h-full"
                          style={{ objectFit: "contain", objectPosition: "bottom center", filter: `drop-shadow(0 0 32px ${rankColor}60)` }} />
                      ) : (
                        <div className="absolute inset-0 overflow-hidden">
                          <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: `repeating-linear-gradient(-45deg, ${rankColor} 0 2px, transparent 2px 22px)` }} />
                          <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full blur-3xl" style={{ background: `${rankColor}40` }} />
                          {/* Placeholder figure: a dark agent silhouette, clearly not a real portrait */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={getAgentPortrait(PLACEHOLDER_AGENTS[hashId(p.id) % PLACEHOLDER_AGENTS.length]) ?? ""} alt="" draggable={false}
                            className="absolute inset-0 w-full h-full" style={{ objectFit: "contain", objectPosition: "bottom center", filter: `brightness(0) drop-shadow(0 0 1px ${rankColor}) drop-shadow(0 0 28px ${rankColor}90)`, opacity: 0.9 }} />
                          {p.rank && <span className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 float"><RankIcon rank={p.rank} tier={p.rank_tier ?? "iron"} size={96} /></span>}
                        </div>
                      )
                    })()}
                    <div className="absolute inset-x-0 bottom-0 h-2/3 pointer-events-none" style={{ background: "linear-gradient(to top, var(--surface-1) 8%, rgba(16,18,22,0.6) 45%, transparent)" }} />

                    {/* Top chips */}
                    <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                      {p.rank ? (
                        <span className="badge glass !h-7 !text-xs" style={{ color: rankColor, borderColor: `${rankColor}50` }}>
                          <RankIcon rank={p.rank} tier={p.rank_tier ?? "iron"} size={16} /> {p.rank}
                        </span>
                      ) : <span />}
                      {compat !== null && (
                        <span className="badge glass !h-7 !text-xs tabular" style={{ color: compatColor }}>{compat}% {t.ui.compat}</span>
                      )}
                    </div>

                    {/* Identity overlay */}
                    <div className="absolute inset-x-0 bottom-0 px-5 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-[26px] font-bold tracking-tight leading-tight truncate">{p.display_name}</h2>
                        {isOnline(p) && <span className="live-dot" title={t.discover.online} />}
                        {rep[p.id] && rep[p.id].up + rep[p.id].down > 0 && (
                          <span className="badge !h-6 tabular" style={{ color: "var(--success)" }} title={tr("Positive Bewertungen von Mitspielern")}>
                            <ThumbsUp size={11} /> {Math.round((rep[p.id].up / (rep[p.id].up + rep[p.id].down)) * 100)}%
                          </span>
                        )}
                        <ReportButton userId={p.id} context="discover" className="ml-auto" />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        {p.region && <span className="uppercase font-semibold">{REGIONS.find((r) => r.value === p.region)?.label ?? p.region}</span>}
                        {p.riot_name && <><span className="text-subtle">·</span><span className="truncate">{p.riot_name}#{p.riot_tag}</span></>}
                      </div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="px-5 pb-5 pt-2 flex flex-col gap-3 shrink-0">
                    {(ps || p.gender || p.languages?.length || p.agent_mains?.length) ? (
                      <div className="flex flex-wrap gap-1.5">
                        {getGender(p.gender) && <span className="badge">{tr(getGender(p.gender)!.label)}</span>}
                        {ps && <span className="badge" style={{ color: "#fff", background: "var(--accent-soft)", borderColor: "var(--accent-line)" }}><ps.icon size={11} />{ps.label}</span>}
                        {p.agent_mains?.slice(0, 3).map((a) => <span key={a} className="badge">{a}</span>)}
                        {p.languages?.slice(0, 2).map((l) => <span key={l} className="badge"><Globe size={10} />{l}</span>)}
                      </div>
                    ) : null}

                    {p.bio && <p className="text-sm text-muted leading-snug line-clamp-2">{p.bio}</p>}

                    {(p.stats || statsPending) ? <div className="grid grid-cols-3 gap-2">
                      <StatTile label="K/D" loading={statsPending} value={p.stats?.kd_ratio != null ? Number(p.stats.kd_ratio).toFixed(2) : null} accent={Number(p.stats?.kd_ratio) >= 1 ? rankColor : undefined} />
                      <StatTile label="HS%" loading={statsPending} value={p.stats?.headshot_rate != null ? `${Number(p.stats.headshot_rate).toFixed(1)}%` : null} accent={Number(p.stats?.headshot_rate) >= 20 ? rankColor : undefined} />
                      <StatTile label="Wins" loading={statsPending} value={p.stats?.wins != null ? p.stats.wins : null} />
                    </div> : (
                      <p className="text-xs text-subtle surface-inset px-3 py-2.5">{p.riot_name ? tr("Stats noch nicht synchronisiert") : tr("Noch kein Riot-Account verknüpft")}</p>
                    )}

                    {(p.discord_tag || p.instagram_url || p.reddit_url || p.github_url) && (
                      <div className="flex items-center gap-1.5 flex-wrap" onPointerDown={(e) => e.stopPropagation()}>
                        {p.discord_tag && (
                          <button className="badge !h-7 interactive" style={{ color: "#a5acf7" }}
                            onClick={() => { navigator.clipboard.writeText(p.discord_tag!); setCopied(true) }}>
                            <DiscordIcon size={12} />{p.discord_tag}{copied ? <Check size={11} /> : <Copy size={11} />}
                          </button>
                        )}
                        {p.instagram_url && <a href={toUrl(p.instagram_url)} target="_blank" rel="noopener noreferrer" className="badge !h-7 interactive">Instagram</a>}
                        {p.reddit_url && <a href={toUrl(p.reddit_url)} target="_blank" rel="noopener noreferrer" className="badge !h-7 interactive">Reddit</a>}
                        {p.github_url && <a href={toUrl(p.github_url)} target="_blank" rel="noopener noreferrer" className="badge !h-7 interactive">GitHub</a>}
                      </div>
                    )}
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-4 mt-6">
              <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }} onClick={undo} disabled={!lastSwiped || swipeDir !== null || undoing || matchedProfile !== null} aria-label={tr("Undo (VIP)")} title={tr("Letzten Swipe zurücknehmen (VIP)")}
                className="relative w-12 h-12 rounded-full flex items-center justify-center surface disabled:opacity-40" style={{ borderRadius: 999, borderColor: "rgba(242,181,68,0.35)" }}>
                <Undo2 size={18} style={{ color: "var(--warning)" }} />
                <Crown size={10} className="absolute -top-0.5 -right-0.5" style={{ color: "var(--warning)" }} />
              </motion.button>
              <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }} onClick={() => triggerSwipe("left")} disabled={swipeDir !== null || undoing || matchedProfile !== null} aria-label={t.ui.pass}
                className="w-16 h-16 rounded-full flex items-center justify-center surface" style={{ borderRadius: 999, borderColor: "var(--border-bright)" }}>
                <X size={26} style={{ color: "var(--muted)" }} />
              </motion.button>
              <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }} onClick={() => triggerSwipe("right")} disabled={swipeDir !== null || undoing || matchedProfile !== null} aria-label={t.ui.like}
                className="w-20 h-20 rounded-full flex items-center justify-center pulse-glow" style={{ background: "var(--accent)" }}>
                <Heart size={32} fill="#fff" color="#fff" />
              </motion.button>
              <motion.button whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.9 }} onClick={() => setShowFilters(true)} disabled={swipeDir !== null || undoing} aria-label={t.discover.filter}
                className="w-16 h-16 rounded-full flex items-center justify-center surface" style={{ borderRadius: 999, borderColor: "var(--border-bright)" }}>
                <SlidersHorizontal size={22} style={{ color: "var(--muted)" }} />
              </motion.button>
            </div>
            {undoMsg ? <Link href="/dashboard" className="text-xs mt-4" style={{ color: "var(--warning)" }}>{undoMsg} {tr("– per Einladung freischalten")}</Link>
              : <p className="hidden md:block text-xs text-subtle mt-4">{t.ui.shortcuts}</p>}
          </>
        )}
        </div>

        {/* Why you match (desktop) */}
        {p && myProfile && !loading && (
          <aside className="relative hidden xl:flex flex-col gap-4 w-[280px] self-center">
            <div className="glass-card p-5">
              <div className="flex items-baseline justify-between mb-4">
                <h3 className="font-semibold text-sm">{tr("Warum ihr passt")}</h3>
                <span className="text-2xl font-bold tabular" style={{ color: compatColor }}>{compat}%</span>
              </div>
              <ul className="flex flex-col gap-3">
                {getCompatParts(myProfile, p).map((c) => (
                  <li key={c.label}>
                    <div className="flex justify-between text-xs mb-1.5"><span className="text-muted">{tr(c.label)}</span><span className="tabular font-semibold">{c.pts}/{c.max}</span></div>
                    <div className="h-1 rounded-full overflow-hidden" style={{ background: "var(--surface-3)" }}>
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(c.pts / c.max) * 100}%`, background: compatColor }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass-card p-5 text-xs text-muted flex flex-col gap-2">
              <p className="font-semibold text-sm text-white mb-1">{tr("Als Nächstes")}</p>
              {profiles.slice(1, 4).map((n) => (
                <div key={n.id} className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: getRankColor(n.rank_tier ?? "iron") }} />
                  <span className="truncate flex-1">{n.display_name}</span>
                  <span style={{ color: getRankColor(n.rank_tier ?? "iron") }}>{n.rank ?? "—"}</span>
                </div>
              ))}
              {remaining <= 1 && <p>{tr("Keine weiteren Profile.")}</p>}
            </div>
          </aside>
        )}
      </div>

      <AnimatePresence>
        {matchedProfile && <MatchModal profile={matchedProfile} myProfile={myProfile} onClose={() => setMatchedProfile(null)} />}
      </AnimatePresence>
      {swipeError && <p role="alert" className="px-4 pb-6 text-center text-sm" style={{ color: "var(--accent)" }}>{swipeError}</p>}
    </div>
  )
}
