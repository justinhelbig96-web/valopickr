"use client"

import { useCallback, useEffect, useState } from "react"
import { Globe, Users, Plus, ArrowLeft, LogOut, Crown, Megaphone } from "lucide-react"
import LfgBoard from "@/components/LfgBoard"
import { createClient } from "@/lib/supabase/client"
import type { Group } from "@/types/database"
import { REGIONS } from "@/lib/ranks"
import RoomChat from "@/components/RoomChat"
import { EmptyState, PageLoader } from "@/components/ui"
import { useTr } from "@/lib/i18n"

type GroupRow = Group & { count: number; member: boolean }

export default function CommunityPage() {
  const tr = useTr()
  const supabase = createClient()
  const [myId, setMyId] = useState("")
  const [tab, setTab] = useState<"global" | "groups" | "lfg">("lfg")
  const [isAdmin, setIsAdmin] = useState(false)
  const [groups, setGroups] = useState<GroupRow[] | null>(null)
  const [active, setActive] = useState<GroupRow | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: "", description: "", region: "eu", max: 5 })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      setMyId(data.user?.id ?? "")
      if (data.user) {
        const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", data.user.id).single()
        setIsAdmin(!!p?.is_admin)
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadGroups = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    const [{ data: g }, { data: m }] = await Promise.all([
      supabase.from("groups").select("*").order("created_at", { ascending: false }).limit(60),
      supabase.from("group_members").select("group_id, user_id"),
    ])
    const counts: Record<string, number> = {}
    const mine = new Set<string>()
    for (const r of m ?? []) { counts[r.group_id] = (counts[r.group_id] ?? 0) + 1; if (r.user_id === user?.id) mine.add(r.group_id) }
    setGroups((g ?? []).map((x) => ({ ...x, count: counts[x.id] ?? 0, member: mine.has(x.id) })).sort((a, b) => +b.member - +a.member))
  }, [supabase])

  useEffect(() => { if (tab === "groups") loadGroups() }, [tab, loadGroups])

  async function create(e: React.FormEvent) {
    e.preventDefault(); setError(null)
    const { error } = await supabase.rpc("create_group", { p_name: form.name, p_description: form.description, p_region: form.region, p_max: form.max })
    if (error) return setError(error.message)
    setCreating(false); setForm({ name: "", description: "", region: "eu", max: 5 }); loadGroups()
  }
  async function join(g: GroupRow) {
    setError(null)
    const { error } = await supabase.rpc("join_group", { p_group: g.id })
    if (error) return setError(error.message)
    await loadGroups(); setActive({ ...g, member: true, count: g.count + 1 })
  }
  async function leave(g: GroupRow) {
    await supabase.from("group_members").delete().eq("group_id", g.id).eq("user_id", myId)
    setActive(null); loadGroups()
  }

  if (!myId) return <PageLoader />

  return (
    <div className="flex-1 flex flex-col min-h-0 lg:h-dvh">
      <div className="px-4 md:px-8 pt-5 pb-3 flex items-center justify-between gap-3 border-b" style={{ borderColor: "var(--border)" }}>
        {active ? (
          <div className="flex items-center gap-2 min-w-0">
            <button onClick={() => setActive(null)} className="btn btn-ghost btn-icon btn-sm !w-9" aria-label="Back"><ArrowLeft size={17} /></button>
            <div className="min-w-0">
              <h1 className="font-semibold truncate">{active.name}</h1>
              <p className="text-xs text-muted">{active.count}/{active.max_members} · {active.region?.toUpperCase()}</p>
            </div>
          </div>
        ) : (
          <div className="flex p-0.5 rounded-lg surface-2">
            {([["lfg", "LFG", Megaphone], ["global", "Chat", Globe], ["groups", "Gruppen", Users]] as const).map(([k, l, I]) => (
              <button key={k} onClick={() => setTab(k)} className="h-9 px-3.5 rounded-md text-sm font-semibold flex items-center gap-2 transition-colors"
                style={tab === k ? { background: "var(--surface-3)", color: "var(--foreground)" } : { color: "var(--subtle)" }}>
                <I size={15} />{l}
              </button>
            ))}
          </div>
        )}
        {active ? (
          active.owner_id !== myId && <button onClick={() => leave(active)} className="btn btn-ghost btn-sm"><LogOut size={14} /> {tr("Verlassen")}</button>
        ) : tab === "groups" && (
          <button onClick={() => setCreating((c) => !c)} className="btn btn-primary btn-sm"><Plus size={15} /> {tr("Gruppe")}</button>
        )}
      </div>

      {active ? (
        <RoomChat groupId={active.id} myId={myId} placeholder={`Nachricht an ${active.name}…`} />
      ) : tab === "lfg" ? (
        <LfgBoard myId={myId} isAdmin={isAdmin} />
      ) : tab === "global" ? (
        <RoomChat groupId={null} myId={myId} placeholder={tr("Schreib in den globalen Chat…")} />
      ) : (
        <div className="page !pt-5 overflow-y-auto">
          {error && <p className="text-sm mb-4" style={{ color: "#ff8a94" }}>{error}</p>}
          {creating && (
            <form onSubmit={create} className="surface p-5 mb-5 grid md:grid-cols-[1fr_1fr_120px_100px_auto] gap-3 items-end">
              <label className="flex flex-col gap-1.5"><span className="label">{tr("Name")}</span>
                <input className="input" required minLength={3} maxLength={40} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={tr("z. B. EU Diamond Grind")} /></label>
              <label className="flex flex-col gap-1.5"><span className="label">{tr("Beschreibung")}</span>
                <input className="input" maxLength={200} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={tr("Wer passt rein?")} /></label>
              <label className="flex flex-col gap-1.5"><span className="label">{tr("Region")}</span>
                <select className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}>
                  {REGIONS.map((r) => <option key={r.value} value={r.value}>{r.value.toUpperCase()}</option>)}
                </select></label>
              <label className="flex flex-col gap-1.5"><span className="label">{tr("Plätze")}</span>
                <input className="input" type="number" min={2} max={10} value={form.max} onChange={(e) => setForm({ ...form, max: +e.target.value })} /></label>
              <button className="btn btn-primary h-11">{tr("Erstellen")}</button>
            </form>
          )}
          {groups === null ? <PageLoader /> : groups.length === 0 ? (
            <EmptyState icon={Users} title={tr("Noch keine Gruppen")} text={tr("Erstelle die erste Gruppe und such dir ein Team.")} />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {groups.map((g) => {
                const full = g.count >= g.max_members
                return (
                  <div key={g.id} className="surface card-hover p-5 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold truncate">{g.name}</h3>
                      <span className="badge uppercase shrink-0">{g.region ?? "—"}</span>
                    </div>
                    {g.description && <p className="text-sm text-muted line-clamp-2">{g.description}</p>}
                    <div className="flex items-center justify-between mt-auto pt-1">
                      <span className="text-xs text-muted tabular flex items-center gap-1.5">
                        {g.owner_id === myId && <Crown size={12} style={{ color: "var(--warning)" }} />}<Users size={12} /> {g.count}/{g.max_members}
                      </span>
                      {g.member ? <button onClick={() => setActive(g)} className="btn btn-secondary btn-sm">{tr("Öffnen")}</button>
                        : <button onClick={() => join(g)} disabled={full} className="btn btn-primary btn-sm">{full ? tr("Voll") : tr("Beitreten")}</button>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
