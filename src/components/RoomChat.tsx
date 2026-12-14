"use client"

import { useEffect, useRef, useState } from "react"
import { Send } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/types/database"
import { getRankColor } from "@/lib/ranks"
import { Avatar } from "@/components/ui"
import { useTr } from "@/lib/i18n"

type Msg = { id: string; user_id: string; content: string; created_at: string }
type Author = Pick<Profile, "id" | "display_name" | "avatar_url" | "rank_tier" | "rank" | "agent_mains">

/** Multi-user chat room for global chat (groupId null) or a group. */
export default function RoomChat({ groupId, myId, placeholder }: { groupId: string | null; myId: string; placeholder: string }) {
  const tr = useTr()
  const table = groupId ? "group_messages" : "global_messages"
  const supabase = useRef(createClient()).current
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [authors, setAuthors] = useState<Record<string, Author>>({})
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const authorsRef = useRef(authors)
  authorsRef.current = authors

  async function loadAuthors(ids: string[]) {
    const missing = [...new Set(ids)].filter((id) => !authorsRef.current[id])
    if (!missing.length) return
    const { data } = await supabase.from("profiles").select("id, display_name, avatar_url, rank_tier, rank, agent_mains").in("id", missing)
    setAuthors((a) => ({ ...a, ...Object.fromEntries((data ?? []).map((p) => [p.id, p])) }))
  }

  useEffect(() => {
    let q = supabase.from(table as "group_messages").select("id, user_id, content, created_at").order("created_at", { ascending: false }).limit(80)
    if (groupId) q = q.eq("group_id", groupId)
    q.then(({ data }) => {
      const list = (data ?? []).reverse() as Msg[]
      setMsgs(list)
      loadAuthors(list.map((m) => m.user_id))
      setTimeout(() => bottom.current?.scrollIntoView(), 50)
    })
    const ch = supabase.channel(`room:${table}:${groupId ?? "global"}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table, ...(groupId ? { filter: `group_id=eq.${groupId}` } : {}) }, (p) => {
        const m = p.new as Msg
        setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev.filter((x) => !(x.id.startsWith("tmp") && x.content === m.content && x.user_id === m.user_id)), m]))
        loadAuthors([m.user_id])
        setTimeout(() => bottom.current?.scrollIntoView({ behavior: "smooth" }), 50)
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const content = text.trim()
    if (!content) return
    setText(""); setError(null)
    setMsgs((p) => [...p, { id: `tmp${Date.now()}`, user_id: myId, content, created_at: new Date().toISOString() }])
    setTimeout(() => bottom.current?.scrollIntoView({ behavior: "smooth" }), 50)
    const { error } = groupId
      ? await supabase.from("group_messages").insert({ group_id: groupId, user_id: myId, content })
      : await supabase.from("global_messages").insert({ user_id: myId, content })
    if (error) {
      setError(tr("Nachricht nicht gesendet (max. 1 Nachricht alle 3 Sekunden)."))
      setMsgs((p) => p.filter((m) => !(m.id.startsWith("tmp") && m.content === content)))
    }
  }

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="flex-1 overflow-y-auto px-3 md:px-5 py-4 flex flex-col gap-3">
        {msgs.length === 0 && <p className="text-sm text-subtle text-center py-10">{tr("Noch keine Nachrichten — schreib die erste!")}</p>}
        {msgs.map((m, i) => {
          const a = authors[m.user_id]
          const cont = msgs[i - 1]?.user_id === m.user_id
          return (
            <div key={m.id} className={`flex gap-3 ${cont ? "-mt-2" : ""}`}>
              <div className="w-8 shrink-0">{!cont && <Avatar profile={a} size={32} ring={false} />}</div>
              <div className="min-w-0">
                {!cont && (
                  <p className="text-xs mb-0.5">
                    <span className="font-semibold" style={{ color: m.user_id === myId ? "var(--accent)" : "var(--foreground)" }}>{a?.display_name ?? "…"}</span>
                    {a?.rank && <span className="ml-1.5" style={{ color: getRankColor(a.rank_tier ?? "iron") }}>{a.rank}</span>}
                    <span className="ml-1.5 text-subtle tabular">{new Date(m.created_at).toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" })}</span>
                  </p>
                )}
                <p className="text-sm leading-relaxed break-words" style={{ opacity: m.id.startsWith("tmp") ? 0.6 : 1 }}>{m.content}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>
      {error && <p className="px-5 pb-1 text-xs" style={{ color: "#ff8a94" }}>{error}</p>}
      <form onSubmit={send} className="flex gap-2 px-3 md:px-5 py-3 border-t" style={{ borderColor: "var(--border)" }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={groupId ? 1000 : 500} placeholder={placeholder} className="input !rounded-full" aria-label={placeholder} />
        <button disabled={!text.trim()} className="btn btn-primary btn-icon !rounded-full !w-11 !h-11 shrink-0" aria-label="Send"><Send size={16} /></button>
      </form>
    </div>
  )
}
