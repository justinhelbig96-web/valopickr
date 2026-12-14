"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Plus, Send, Trash2, Users, Clock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { LfgPost, Profile } from "@/types/database"
import { RANKS, REGIONS, getRankColor } from "@/lib/ranks"
import { Avatar, EmptyState, PageLoader } from "@/components/ui"
import ReportButton from "@/components/ReportButton"
import { useTr } from "@/lib/i18n"

type Author = Pick<Profile, "id" | "display_name" | "avatar_url" | "rank" | "rank_tier" | "agent_mains">
type Reply = { id: string; user_id: string; content: string; created_at: string }
const MODES = [["competitive", "Competitive"], ["unrated", "Unrated"], ["premier", "Premier"], ["swiftplay", "Swiftplay"], ["other", "Sonstiges"]] as const

function ago(iso: string, tr: (k: string, v?: Record<string, number>) => string) {
  const m = Math.round((Date.now() - +new Date(iso)) / 60000)
  return m < 60 ? tr("vor {n} Min.", { n: Math.max(1, m) }) : tr("vor {n} Std.", { n: Math.round(m / 60) })
}

/** LFG threads: post a search ("need 2 for comp, Diamond+"), others reply in the thread. */
export default function LfgBoard({ myId, isAdmin }: { myId: string; isAdmin: boolean }) {
  const tr = useTr()
  const sb = useRef(createClient()).current
  const [posts, setPosts] = useState<LfgPost[] | null>(null)
  const [authors, setAuthors] = useState<Record<string, Author>>({})
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [open, setOpen] = useState<LfgPost | null>(null)
  const [replies, setReplies] = useState<Reply[]>([])
  const [reply, setReply] = useState("")
  const [creating, setCreating] = useState(false)
  const [region, setRegion] = useState("all")
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ title: "", body: "", region: "eu", mode: "competitive", rank_min: "", rank_max: "", slots: 1 })

  const loadAuthors = useCallback(async (ids: string[]) => {
    const missing = [...new Set(ids)].filter((i) => !authors[i])
    if (!missing.length) return
    const { data } = await sb.from("profiles").select("id, display_name, avatar_url, rank, rank_tier, agent_mains").in("id", missing)
    setAuthors((a) => ({ ...a, ...Object.fromEntries((data ?? []).map((p) => [p.id, p])) }))
  }, [sb, authors])

  const load = useCallback(async () => {
    const { data } = await sb.from("lfg_posts").select("*").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(60)
    const list = data ?? []
    setPosts(list)
    loadAuthors(list.map((p) => p.user_id))
    if (list.length) {
      const { data: r } = await sb.from("lfg_replies").select("post_id").in("post_id", list.map((p) => p.id))
      const c: Record<string, number> = {}
      for (const x of r ?? []) c[x.post_id] = (c[x.post_id] ?? 0) + 1
      setCounts(c)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!open) return
    sb.from("lfg_replies").select("id, user_id, content, created_at").eq("post_id", open.id).order("created_at").then(({ data }) => {
      setReplies(data ?? []); loadAuthors((data ?? []).map((r) => r.user_id))
    })
    const ch = sb.channel(`lfg:${open.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "lfg_replies", filter: `post_id=eq.${open.id}` }, (p) => {
        const r = p.new as Reply
        setReplies((prev) => (prev.some((x) => x.id === r.id) ? prev : [...prev, r]))
        loadAuthors([r.user_id])
      }).subscribe()
    return () => { sb.removeChannel(ch) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id])

  async function create(e: React.FormEvent) {
    e.preventDefault(); setError(null)
    const { error } = await sb.from("lfg_posts").insert({ user_id: myId, title: form.title.trim(), body: form.body.trim() || null, region: form.region, mode: form.mode, rank_min: form.rank_min || null, rank_max: form.rank_max || null, slots: form.slots })
    if (error) return setError(tr("Konnte nicht posten (max. 3 aktive Posts)."))
    setCreating(false); setForm({ ...form, title: "", body: "" }); load()
  }
  async function sendReply(e: React.FormEvent) {
    e.preventDefault()
    const content = reply.trim()
    if (!content || !open) return
    setReply("")
    const { data } = await sb.from("lfg_replies").insert({ post_id: open.id, user_id: myId, content }).select("id, user_id, content, created_at").single()
    if (data) setReplies((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data]))
  }
  async function remove(p: LfgPost) {
    await sb.from("lfg_posts").delete().eq("id", p.id)
    setOpen(null); load()
  }

  if (!posts) return <PageLoader />

  if (open) {
    const a = authors[open.user_id]
    return (
      <div className="flex flex-col min-h-0 flex-1">
        <div className="px-4 md:px-8 py-4 border-b flex items-start gap-3" style={{ borderColor: "var(--border)" }}>
          <button onClick={() => setOpen(null)} className="btn btn-ghost btn-icon btn-sm !w-9" aria-label={tr("Zurück")}><ArrowLeft size={17} /></button>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold">{open.title}</h2>
            {open.body && <p className="text-sm text-muted mt-1 whitespace-pre-line">{open.body}</p>}
            <div className="flex flex-wrap gap-1.5 mt-2">
              <PostBadges p={open} />
              <Link href={`/u/${open.user_id}`} className="badge interactive">{a?.display_name ?? "…"}</Link>
            </div>
          </div>
          {(open.user_id === myId || isAdmin) ? <button onClick={() => remove(open)} className="btn btn-ghost btn-icon btn-sm !w-8" aria-label={tr("Löschen")}><Trash2 size={14} /></button>
            : <ReportButton userId={open.user_id} context={`lfg:${open.id}`} />}
        </div>
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-4 flex flex-col gap-3">
          {replies.length === 0 && <p className="text-sm text-subtle text-center py-8">{tr("Noch keine Antworten – sei der Erste!")}</p>}
          {replies.map((r) => {
            const ra = authors[r.user_id]
            return (
              <div key={r.id} className="flex gap-3">
                <Link href={`/u/${r.user_id}`}><Avatar profile={ra} size={32} ring={false} /></Link>
                <div className="min-w-0">
                  <p className="text-xs"><span className="font-semibold">{ra?.display_name ?? "…"}</span>
                    {ra?.rank && <span className="ml-1.5" style={{ color: getRankColor(ra.rank_tier ?? "iron") }}>{ra.rank}</span>}
                    <span className="ml-1.5 text-subtle">{ago(r.created_at, tr)}</span></p>
                  <p className="text-sm break-words">{r.content}</p>
                </div>
              </div>
            )
          })}
        </div>
        <form onSubmit={sendReply} className="flex gap-2 px-4 md:px-8 py-3 border-t" style={{ borderColor: "var(--border)" }}>
          <input value={reply} onChange={(e) => setReply(e.target.value)} maxLength={500} placeholder={tr("Antworten… z. B. „Bin dabei, add mich“")} className="input !rounded-full" />
          <button disabled={!reply.trim()} className="btn btn-primary btn-icon !rounded-full !w-11 !h-11 shrink-0" aria-label={tr("Senden")}><Send size={16} /></button>
        </form>
      </div>
    )
  }

  const list = posts.filter((p) => region === "all" || p.region === region)
  return (
    <div className="page !pt-5 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          <button className="chip shrink-0" data-active={region === "all"} onClick={() => setRegion("all")}>{tr("Alle")}</button>
          {REGIONS.map((r) => <button key={r.value} className="chip shrink-0 uppercase" data-active={region === r.value} onClick={() => setRegion(r.value)}>{r.value}</button>)}
        </div>
        <button onClick={() => setCreating((c) => !c)} className="btn btn-primary btn-sm"><Plus size={15} /> {tr("Suche posten")}</button>
      </div>
      {error && <p className="text-sm mb-4" style={{ color: "#ff8a94" }}>{error}</p>}
      {creating && (
        <form onSubmit={create} className="surface p-5 mb-5 grid gap-3 md:grid-cols-4">
          <input className="input md:col-span-4" required minLength={3} maxLength={80} placeholder={tr("Titel, z. B. „Suche 2 für Comp, Diamond+, heute 20 Uhr“")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea className="input md:col-span-4" rows={2} maxLength={1000} placeholder={tr("Details (optional): Rollen, Mic, Zeiten…")} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <select className="input" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>{MODES.map(([v, l]) => <option key={v} value={v}>{tr(l)}</option>)}</select>
          <select className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}>{REGIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
          <select className="input" value={form.rank_min} onChange={(e) => setForm({ ...form, rank_min: e.target.value })}><option value="">{tr("Rang ab…")}</option>{RANKS.map((r) => <option key={r.tier} value={r.tier}>{r.label}</option>)}</select>
          <select className="input" value={form.slots} onChange={(e) => setForm({ ...form, slots: +e.target.value })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{tr("{n} gesucht", { n })}</option>)}</select>
          <button className="btn btn-primary md:col-span-4">{tr("Posten (24 h sichtbar)")}</button>
        </form>
      )}
      {list.length === 0 ? <EmptyState icon={Users} title={tr("Keine aktiven Suchen")} text={tr("Poste die erste Suche – sie bleibt 24 Stunden sichtbar.")} /> : (
        <ul className="flex flex-col gap-2">
          {list.map((p) => {
            const a = authors[p.user_id]
            return (
              <li key={p.id}>
                <button onClick={() => setOpen(p)} className="w-full text-left surface card-hover p-4 flex items-center gap-4">
                  <Avatar profile={a} size={40} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{p.title}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <PostBadges p={p} />
                      <span className="text-xs text-subtle">{a?.display_name} · {ago(p.created_at, tr)}</span>
                    </div>
                  </div>
                  <span className="badge tabular shrink-0">{counts[p.id] ?? 0} {tr("Antw.")}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function PostBadges({ p }: { p: LfgPost }) {
  const tr = useTr()
  const min = RANKS.find((r) => r.tier === p.rank_min)
  return (
    <>
      {p.mode && <span className="badge" style={{ color: "#fff", background: "var(--accent-soft)", borderColor: "var(--accent-line)" }}>{tr(MODES.find(([v]) => v === p.mode)?.[1] ?? "")}</span>}
      {p.region && <span className="badge uppercase">{p.region}</span>}
      {min && <span className="badge" style={{ color: min.color }}>{min.label}+</span>}
      <span className="badge"><Users size={10} />{tr("{n} gesucht", { n: p.slots })}</span>
      <span className="badge"><Clock size={10} />{Math.max(0, Math.round((+new Date(p.expires_at) - Date.now()) / 3600000))} h</span>
    </>
  )
}
