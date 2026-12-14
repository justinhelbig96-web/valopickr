"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { Match, Profile, Message } from "@/types/database"
import { getRankColor } from "@/lib/ranks"
import { ArrowLeft, Send, Copy, Check, CheckCheck, ThumbsUp, ThumbsDown, ExternalLink } from "lucide-react"
import Link from "next/link"
import ReportButton from "@/components/ReportButton"
import { Avatar, DiscordIcon } from "@/components/ui"
import { toUrl } from "@/lib/playstyles"
import { useLanguage } from "@/contexts/LanguageContext"
import { useTr } from "@/lib/i18n"

interface Props {
  match: Match
  partner: Profile
  myId: string
  onBack: () => void
}

export default function ChatWindow({ match, partner, myId, onBack }: Props) {
  const tr = useTr()
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const supabase = useRef(createClient()).current
  const rankColor = getRankColor(partner.rank_tier ?? "iron")
  const { t } = useLanguage()
  const [myRating, setMyRating] = useState<number | null>(null)

  useEffect(() => {
    supabase.from("ratings").select("score").eq("rater_id", myId).eq("rated_id", partner.id).maybeSingle()
      .then(({ data }) => setMyRating(data?.score ?? null))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partner.id])

  async function rate(score: number) {
    setMyRating(score)
    await supabase.from("ratings").upsert({ rater_id: myId, rated_id: partner.id, score }, { onConflict: "rater_id,rated_id" })
  }

  useEffect(() => {
    supabase.from("messages").select("*").eq("match_id", match.id).order("created_at", { ascending: true })
      .then(({ data }) => {
        const msgs = data ?? []
        setMessages(msgs)
        setTimeout(() => bottomRef.current?.scrollIntoView(), 50)
        const unreadIds = msgs.filter((m) => m.sender_id !== myId && !m.read).map((m) => m.id)
        if (unreadIds.length > 0) supabase.from("messages").update({ read: true }).in("id", unreadIds).then(() => {})
      })

    const channel = supabase
      .channel(`chat:${match.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${match.id}` }, (payload) => {
        const newMsg = payload.new as Message
        if (newMsg.sender_id === myId) return
        setMessages((prev) => [...prev, newMsg])
        supabase.from("messages").update({ read: true }).eq("id", newMsg.id).then(() => {})
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50)
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `match_id=eq.${match.id}` }, (payload) => {
        const updated = payload.new as Message
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? { ...m, read: updated.read } : m)))
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id])

  async function send(content: string) {
    content = content.trim()
    if (!content || sending) return
    setSending(true)
    setText("")
    setMessages((prev) => [...prev, { id: `optimistic-${Date.now()}`, match_id: match.id, sender_id: myId, content, read: false, created_at: new Date().toISOString() }])
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50)
    const { error } = await supabase.from("messages").insert({ match_id: match.id, sender_id: myId, content })
    if (!error) void fetch("/api/push/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ matchId: match.id, preview: content }) })
    setSending(false)
    inputRef.current?.focus()
  }

  function copyDiscord() {
    if (!partner.discord_tag) return
    navigator.clipboard.writeText(partner.discord_tag)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const grouped: { date: string; msgs: Message[] }[] = []
  messages.forEach((msg) => {
    const d = new Date(msg.created_at).toLocaleDateString("de", { day: "2-digit", month: "short" })
    const last = grouped[grouped.length - 1]
    if (last?.date === d) last.msgs.push(msg)
    else grouped.push({ date: d, msgs: [msg] })
  })

  const socials = [
    { url: partner.instagram_url, label: "IG" },
    { url: partner.reddit_url, label: "Reddit" },
    { url: partner.github_url, label: "GitHub" },
  ].filter((s) => s.url)

  return (
    <div className="flex flex-col h-full min-h-0 flex-1">
      {/* Header */}
      <div className="flex items-center gap-3 px-3 md:px-5 h-16 border-b shrink-0 glass" style={{ borderColor: "var(--border)" }}>
        <button onClick={onBack} className="btn btn-ghost btn-icon btn-sm !w-9 lg:hidden" aria-label="Back"><ArrowLeft size={18} /></button>
        <Avatar profile={partner} size={38} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm leading-tight truncate">{partner.display_name}</p>
          <p className="text-xs leading-tight truncate" style={{ color: rankColor }}>{partner.rank ?? "Unranked"}{partner.riot_name && <span className="text-subtle"> · {partner.riot_name}#{partner.riot_tag}</span>}</p>
        </div>
        {partner.discord_tag && (
          <button onClick={copyDiscord} className="btn btn-sm btn-secondary !text-[#a5acf7]" title={partner.discord_tag}>
            <DiscordIcon size={14} />
            <span className="hidden sm:inline max-w-[140px] truncate">{copied ? t.ui.copied : partner.discord_tag}</span>
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>
        )}
        <div className="hidden sm:flex items-center rounded-lg surface-2 p-0.5" title={tr("Mitspieler bewerten")}>
          <button onClick={() => rate(1)} aria-label={tr("Positiv bewerten")} className="btn btn-sm btn-icon !w-8 !h-7" style={{ color: myRating === 1 ? "var(--success)" : "var(--subtle)" }}><ThumbsUp size={14} /></button>
          <button onClick={() => rate(-1)} aria-label={tr("Negativ bewerten")} className="btn btn-sm btn-icon !w-8 !h-7" style={{ color: myRating === -1 ? "var(--accent)" : "var(--subtle)" }}><ThumbsDown size={14} /></button>
        </div>
        <Link href={`/u/${partner.id}`} className="btn btn-ghost btn-icon btn-sm !w-8" aria-label={tr("Profil ansehen")} title={tr("Profil ansehen")}><ExternalLink size={14} /></Link>
        <ReportButton userId={partner.id} context={`chat:${match.id}`} />
        {socials.map((s) => (
          <a key={s.label} href={toUrl(s.url!)} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost hidden md:inline-flex">{s.label}</a>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 md:px-6 py-4 flex flex-col">
        <div className="flex flex-col items-center py-8">
          <Avatar profile={partner} size={72} />
          <p className="font-semibold mt-3">{partner.display_name}</p>
          <div className="flex sm:hidden items-center gap-2 mt-3">
            <button onClick={() => rate(1)} className="chip !h-8" data-active={myRating === 1}><ThumbsUp size={13} /> {tr("Guter Mate")}</button>
            <button onClick={() => rate(-1)} className="chip !h-8" data-active={myRating === -1}><ThumbsDown size={13} /></button>
          </div>
          <p className="text-xs text-muted mt-1">
            {t.ui.matchedSince} {new Date(match.created_at).toLocaleDateString("de", { day: "2-digit", month: "long", year: "numeric" })}
          </p>
        </div>

        {grouped.map(({ date, msgs }) => (
          <div key={date}>
            <div className="flex justify-center my-4">
              <span className="badge">{date}</span>
            </div>
            {msgs.map((msg, i) => {
              const isMe = msg.sender_id === myId
              const next = msgs[i + 1]
              const lastInRun = !next || next.sender_id !== msg.sender_id
              return (
                <div key={msg.id} className={`flex items-end gap-2 ${lastInRun ? "mb-3" : "mb-0.5"} ${isMe ? "justify-end" : "justify-start"}`}>
                  {!isMe && <div className="w-7 shrink-0">{lastInRun && <Avatar profile={partner} size={28} ring={false} />}</div>}
                  <div className={`flex flex-col max-w-[78%] md:max-w-[65%] ${isMe ? "items-end" : "items-start"}`}>
                    <div className="px-3.5 py-2 text-[14px] leading-relaxed break-words"
                      style={isMe
                        ? { background: "var(--accent)", color: "#fff", borderRadius: lastInRun ? "16px 16px 4px 16px" : 16 }
                        : { background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: lastInRun ? "16px 16px 16px 4px" : 16 }}>
                      {msg.content}
                    </div>
                    {lastInRun && (
                      <span className="flex items-center gap-1 text-[10px] text-subtle mt-1 px-1 tabular">
                        {new Date(msg.created_at).toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" })}
                        {isMe && (msg.read ? <CheckCheck size={12} style={{ color: "#7c8cf8" }} /> : <Check size={12} />)}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}

        {messages.length === 0 && <p className="text-center text-sm text-subtle">{t.ui.firstMsg}</p>}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div className="border-t shrink-0 safe-bottom" style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}>
        {messages.length < 4 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-3 md:px-5 pt-3">
            {t.ui.quick.map((q) => (
              <button key={q} onClick={() => send(q)} className="chip shrink-0 !h-8 !text-xs">{q}</button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(text) }} className="flex items-center gap-2 px-3 md:px-5 py-3">
          <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.ui.messagePh}
            autoComplete="off" maxLength={1000} className="input !rounded-full" aria-label={t.ui.messagePh} />
          <button type="submit" disabled={!text.trim() || sending} className="btn btn-primary btn-icon !rounded-full shrink-0 !w-11 !h-11" aria-label="Send">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  )
}
