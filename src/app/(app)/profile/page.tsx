"use client"

import { useEffect, useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import type { Profile, ValorantStats } from "@/types/database"
import { getRankColor, REGIONS } from "@/lib/ranks"
import RankIcon from "@/components/RankIcon"
import { Loader2, RefreshCw, LogOut, Save, Shield, Activity, User, Check, Camera } from "lucide-react"
import Link from "next/link"
import { motion } from "framer-motion"
import { useLanguage } from "@/contexts/LanguageContext"
import { PLAYSTYLES, LANGUAGES, GENDERS } from "@/lib/playstyles"
import { profileChecklist } from "@/lib/profile"
import { Avatar, PageHeader, PageLoader, StatTile } from "@/components/ui"
import { useTr } from "@/lib/i18n"

const AGENTS = [
  // Duelists
  "Jett", "Reyna", "Phoenix", "Raze", "Yoru", "Neon", "Iso",
  // Initiators
  "Sova", "Breach", "Skye", "KAY/O", "Fade", "Gekko",
  // Controllers
  "Brimstone", "Viper", "Omen", "Astra", "Harbor", "Clove",
  // Sentinels
  "Killjoy", "Cypher", "Sage", "Chamber", "Deadlock", "Vyse",
]

export default function ProfilePage() {
  const tr = useTr()
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [stats, setStats] = useState<ValorantStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { t } = useLanguage()

  const [displayName, setDisplayName] = useState("")
  const [bio, setBio] = useState("")
  const [discordTag, setDiscordTag] = useState("")
  const [instagramUrl, setInstagramUrl] = useState("")
  const [redditUrl, setRedditUrl] = useState("")
  const [githubUrl, setGithubUrl] = useState("")
  const [playstyle, setPlaystyle] = useState<string>("")
  const [gender, setGender] = useState<string>("")
  const [languages, setLanguages] = useState<string[]>([])
  const [agentMains, setAgentMains] = useState<string[]>([])

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push("/auth/login"); return }

      const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single()

      const { data: s } = await supabase
        .from("valorant_stats")
        .select("*")
        .eq("user_id", user.id)
        .single()

      setProfile(p)
      setStats(s)
      setDisplayName(p?.display_name ?? "")
      setBio(p?.bio ?? "")
      setDiscordTag(p?.discord_tag ?? "")
      setInstagramUrl(p?.instagram_url ?? "")
      setRedditUrl(p?.reddit_url ?? "")
      setGithubUrl(p?.github_url ?? "")
      setPlaystyle(p?.playstyle ?? "")
      setGender(p?.gender ?? "")
      setLanguages(p?.languages ?? [])
      setAgentMains(p?.agent_mains ?? [])
      setLoading(false)

      // Auto-Sync: wenn riot_name vorhanden und letzte Sync > 1h her (oder nie)
      if (p?.riot_name && p?.riot_tag) {
        const lastSync = p.last_synced_at ? new Date(p.last_synced_at).getTime() : 0
        const oneHourAgo = Date.now() - 60 * 60 * 1000
        if (lastSync < oneHourAgo) {
          syncStats(p)
        }
      }
    }
    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !profile) return
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { alert(tr("Bitte ein Bild unter 5 MB wählen.")); return }
    setUploadingAvatar(true)
    const supabase = createClient()
    const ext = file.name.split(".").pop()
    const path = `${profile.id}/avatar.${ext}`
    const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true })
    if (!upErr) {
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path)
      const url = `${publicUrl}?t=${Date.now()}`
      await supabase.from("profiles").update({ avatar_url: url }).eq("id", profile.id)
      setProfile((p) => p ? { ...p, avatar_url: url } : p)
    } else {
      alert(tr("Upload fehlgeschlagen: {e}", { e: upErr.message }))
    }
    setUploadingAvatar(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  async function handleSave() {
    if (!profile) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from("profiles").update({
      display_name: displayName,
      bio,
      discord_tag: discordTag,
      instagram_url: instagramUrl.trim() || null,
      reddit_url: redditUrl.trim() || null,
      github_url: githubUrl.trim() || null,
      playstyle: playstyle || null,
      gender: gender || null,
      languages: languages.length > 0 ? languages : null,
      agent_mains: agentMains.length > 0 ? agentMains : null,
      updated_at: new Date().toISOString(),
    }).eq("id", profile.id)
    setSaved(true)
    setProfile((p) => p ? { ...p, display_name: displayName, bio, discord_tag: discordTag, instagram_url: instagramUrl.trim() || null, reddit_url: redditUrl.trim() || null, github_url: githubUrl.trim() || null, playstyle, languages, agent_mains: agentMains } : p)
    setTimeout(() => setSaved(false), 2500)
    setSaving(false)
  }

  async function syncStats(p: typeof profile) {
    if (!p?.riot_name || !p?.riot_tag) return
    setSyncing(true)
    const supabase = createClient()
    const res = await fetch(
      `/api/valorant/player?name=${encodeURIComponent(p.riot_name)}&tag=${encodeURIComponent(p.riot_tag)}&region=${p.region ?? "eu"}`
    )
    const data = await res.json()
    if (res.ok) {
      await supabase.from("profiles").update({
        rank: data.rank,
        rank_tier: data.rankTier,
        peak_rank: data.peakRank,
        last_synced_at: new Date().toISOString(),
      }).eq("id", p.id)

      if (data.stats) {
        const mapped = {
          user_id: p.id,
          wins: data.stats.wins,
          losses: data.stats.losses,
          kd_ratio: data.stats.kd,
          headshot_rate: data.stats.headshotRate,
          avg_score: data.stats.avgScore,
          matches_played: data.stats.matchesPlayed,
          updated_at: new Date().toISOString(),
        }
        await supabase.from("valorant_stats").upsert(mapped)
        setStats((prev) => prev ? { ...prev, ...mapped } : (mapped as unknown as ValorantStats))
      }
      setProfile((prev) => prev ? { ...prev, rank: data.rank, rank_tier: data.rankTier } : prev)
    }
    setSyncing(false)
  }

  async function handleSyncStats() {
    await syncStats(profile)
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.assign("/")
  }

  if (loading) return <PageLoader />

  const rankColor = getRankColor(profile?.rank_tier ?? "iron")
  const checklist = profileChecklist(profile ? { ...profile, display_name: displayName, bio, discord_tag: discordTag, playstyle, languages, agent_mains: agentMains } : null)
  const pct = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100)
  const socials = [
    { label: "Instagram", value: instagramUrl, set: setInstagramUrl, placeholder: "instagram.com/username" },
    { label: "Reddit", value: redditUrl, set: setRedditUrl, placeholder: "reddit.com/u/username" },
    { label: "GitHub", value: githubUrl, set: setGithubUrl, placeholder: "github.com/username" },
  ]

  return (
    <div className="page">
      <PageHeader title={t.ui.profile} subtitle={profile?.riot_name ? `${profile.riot_name}#${profile.riot_tag}` : undefined}
        actions={<>
          {profile && <Link href={`/u/${profile.id}`} className="btn btn-secondary btn-sm">{tr("Öffentliches Profil")}</Link>}
          {profile?.is_admin && <Link href="/admin" className="btn btn-secondary btn-sm"><Shield size={14} /> {tr("Admin")}</Link>}
          <button onClick={handleLogout} className="btn btn-ghost btn-sm"><LogOut size={14} /> {t.profile.logout}</button>
        </>} />

      <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Left column: identity + Valorant */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-6">
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="surface relative overflow-hidden p-6 text-center">
            <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(300px 180px at 50% 0%, ${rankColor}22, transparent 70%)` }} />
            <div className="relative">
              <button onClick={() => fileInputRef.current?.click()} className="relative mx-auto block rounded-full group" title={t.profile.changePhoto} aria-label={t.profile.changePhoto}>
                <Avatar profile={profile ? { ...profile, agent_mains: agentMains } : null} size={104} />
                <span className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: "rgba(0,0,0,0.55)" }}>
                  {uploadingAvatar ? <Loader2 size={20} className="animate-spin text-white" /> : <Camera size={20} color="white" />}
                </span>
                <span className="absolute bottom-0.5 right-0.5 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "var(--surface-3)", border: "2px solid var(--surface-1)" }}>
                  <Camera size={14} />
                </span>
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              <h2 className="text-xl font-bold mt-4 truncate">{displayName || t.profile.noName}</h2>
              <div className="flex flex-wrap justify-center gap-1.5 mt-2">
                {profile?.rank && (
                  <span className="badge" style={{ color: rankColor, borderColor: `${rankColor}45`, background: `${rankColor}12` }}>
                    <RankIcon rank={profile.rank} tier={profile.rank_tier ?? "iron"} size={14} /> {profile.rank}
                  </span>
                )}
                {profile?.region && <span className="badge uppercase">{profile.region}</span>}
              </div>

              <div className="mt-6 text-left">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-muted">{t.ui.completeness}</span>
                  <span className="font-bold tabular" style={{ color: pct === 100 ? "var(--success)" : "var(--accent)" }}>{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface-3)" }}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: pct === 100 ? "var(--success)" : "var(--accent)" }} />
                </div>
                {pct < 100 && (
                  <p className="text-xs text-subtle mt-2">
                    {checklist.filter((c) => !c.done).map((c) => c.label).join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </motion.section>

          {/* Valorant */}
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="surface p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold flex items-center gap-2"><Activity size={16} className="text-muted" /> {t.profile.valorantAccount}</h3>
              {profile?.riot_name && (
                <button onClick={handleSyncStats} disabled={syncing} className="btn btn-ghost btn-sm">
                  <RefreshCw size={13} className={syncing ? "animate-spin" : ""} />
                  {syncing ? t.profile.syncing : t.profile.syncStats}
                </button>
              )}
            </div>
            {profile?.riot_name ? (
              <>
                <div className="surface-inset flex items-center gap-3 p-3 mb-3">
                  {profile.rank && <RankIcon rank={profile.rank} tier={profile.rank_tier ?? "iron"} size={36} />}
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{profile.riot_name}<span className="text-subtle">#{profile.riot_tag}</span></p>
                    <p className="text-xs text-subtle mt-0.5">
                      {REGIONS.find((r) => r.value === profile.region)?.label ?? profile.region}
                      {profile.last_synced_at && ` · ${new Date(profile.last_synced_at).toLocaleDateString("de")}`}
                    </p>
                  </div>
                </div>
                {stats ? (
                  <div className="grid grid-cols-3 gap-2">
                    <StatTile label="K/D" value={stats.kd_ratio != null ? Number(stats.kd_ratio).toFixed(2) : null} accent={Number(stats.kd_ratio) >= 1 ? rankColor : undefined} />
                    <StatTile label="HS%" value={stats.headshot_rate != null ? `${Number(stats.headshot_rate).toFixed(1)}%` : null} accent={Number(stats.headshot_rate) >= 20 ? rankColor : undefined} />
                    <StatTile label="Ø Score" value={stats.avg_score} />
                    <StatTile label="Wins" value={stats.wins} />
                    <StatTile label="Losses" value={stats.losses} />
                    <StatTile label="Matches" value={stats.matches_played} />
                  </div>
                ) : (
                  <p className="text-sm text-center text-muted py-4">{t.profile.noStats}</p>
                )}
              </>
            ) : (
              <div className="surface-inset p-6 text-center">
                <p className="text-sm text-muted mb-4">{t.profile.noAccount}</p>
                <Link href="/onboarding" className="btn btn-primary btn-sm">{t.profile.linkAccount}</Link>
              </div>
            )}
          </motion.section>
        </div>

        {/* Right column: edit form */}
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="surface">
          <div className="px-5 md:px-6 h-14 flex items-center border-b" style={{ borderColor: "var(--border)" }}>
            <h3 className="font-semibold flex items-center gap-2"><User size={16} className="text-muted" /> {t.profile.tabEdit}</h3>
          </div>
          <div className="p-5 md:p-6 flex flex-col gap-6">
            <div className="grid md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="label">{t.profile.labelDisplayName}</span>
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={32} className="input" placeholder={t.profile.placeholderDisplayName} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="label">{t.profile.labelDiscord}</span>
                <input value={discordTag} onChange={(e) => setDiscordTag(e.target.value)} placeholder="@username" className="input" />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="label flex justify-between">{t.profile.labelBio}<span className="text-subtle tabular">{bio.length}/300</span></span>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={300} placeholder={t.profile.placeholderBio} className="input" />
            </label>

            <div className="flex flex-col gap-2.5">
              <span className="label">{tr("Geschlecht")} <span className="text-subtle font-normal">{tr("(optional)")}</span></span>
              <div className="flex flex-wrap gap-2">
                {GENDERS.map((g) => (
                  <button key={g.value} type="button" onClick={() => setGender(gender === g.value ? "" : g.value)} className="chip" data-active={gender === g.value}>{tr(g.label)}</button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="label">{t.profile.labelPlaystyle}</span>
              <div className="flex flex-wrap gap-2">
                {PLAYSTYLES.map((p) => (
                  <button key={p.value} type="button" onClick={() => setPlaystyle(playstyle === p.value ? "" : p.value)} className="chip" data-active={playstyle === p.value}>
                    <p.icon size={13} />{p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="label">{t.profile.labelLanguages}</span>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => {
                  const active = languages.includes(lang)
                  return (
                    <button key={lang} type="button" className="chip" data-active={active}
                      onClick={() => setLanguages(active ? languages.filter((l) => l !== lang) : [...languages, lang])}>
                      {lang}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="label flex justify-between">{t.profile.labelAgentMains}<span className="text-subtle tabular">{agentMains.length}/3</span></span>
              <div className="flex flex-wrap gap-2">
                {AGENTS.map((agent) => {
                  const active = agentMains.includes(agent)
                  return (
                    <button key={agent} type="button" className="chip" data-active={active} disabled={!active && agentMains.length >= 3}
                      onClick={() => setAgentMains(active ? agentMains.filter((a) => a !== agent) : [...agentMains, agent])}>
                      {agent}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="label">{t.profile.labelSocialLinks} <span className="text-subtle font-normal">{t.profile.labelSocialLinksOptional}</span></span>
              <div className="grid md:grid-cols-3 gap-2">
                {socials.map((s) => (
                  <input key={s.label} value={s.value} onChange={(e) => s.set(e.target.value)} placeholder={s.placeholder} aria-label={s.label} className="input" />
                ))}
              </div>
            </div>
          </div>
          <div className="px-5 md:px-6 py-4 border-t flex items-center justify-end gap-3 sticky bottom-16 lg:bottom-0 rounded-b-2xl glass" style={{ borderColor: "var(--border)" }}>
            {saved && <span className="text-sm flex items-center gap-1.5" style={{ color: "var(--success)" }}><Check size={15} /> {t.profile.saved}</span>}
            <button onClick={handleSave} disabled={saving} className="btn btn-primary">
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? t.profile.saving : t.profile.saveChanges}
            </button>
          </div>
        </motion.section>
      </div>
    </div>
  )
}
