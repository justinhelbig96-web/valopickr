"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, Crown, Lock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { getRankColor } from "@/lib/ranks"
import { Avatar, EmptyState, PageHeader, PageLoader } from "@/components/ui"
import { useTr } from "@/lib/i18n"

type Like = { user_id: string | null; display_name: string | null; avatar_url: string | null; rank: string | null; rank_tier: string | null; agent_mains: string[] | null; liked_at: string }

export default function LikesPage() {
  const tr = useTr()
  const router = useRouter()
  const [likes, setLikes] = useState<Like[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    createClient().rpc("likes_received").then(({ data }) => setLikes((data as Like[]) ?? []))
  }, [])

  async function likeBack(id: string) {
    setBusy(id)
    const res = await fetch("/api/swipe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ toUserId: id, direction: "right" }) })
    const data = await res.json()
    if (data.matched) router.push("/matches")
    else setLikes((l) => l?.filter((x) => x.user_id !== id) ?? null)
    setBusy(null)
  }

  if (!likes) return <PageLoader />
  const vip = likes.some((l) => l.user_id)

  return (
    <div className="page">
      <PageHeader title={tr("Wer hat mich geliked")} subtitle={tr("{n} Spieler mögen dein Profil", { n: likes.length })} />

      {likes.length === 0 ? (
        <EmptyState icon={Heart} title={tr("Noch keine Likes")} text={tr("Vervollständige dein Profil, damit dich mehr Spieler liken.")}>
          <Link href="/profile" className="btn btn-primary">{tr("Profil verbessern")}</Link>
        </EmptyState>
      ) : (
        <>
          {!vip && (
            <div className="surface p-5 mb-6 flex flex-col sm:flex-row sm:items-center gap-4 relative overflow-hidden">
              <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(400px 160px at 0% 0%, rgba(242,181,68,0.16), transparent)" }} />
              <Crown size={28} className="relative shrink-0" style={{ color: "var(--warning)" }} />
              <div className="relative flex-1">
                <p className="font-semibold">{tr("Mit VIP siehst du, wer dich geliked hat")}</p>
                <p className="text-sm text-muted">{tr("Lade 3 Freunde ein und erhalte 7 Tage VIP – inklusive Undo und Direktnachrichten.")}</p>
              </div>
              <Link href="/dashboard" className="btn btn-primary relative">{tr("VIP freischalten")}</Link>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {likes.map((l, i) => {
              const color = getRankColor(l.rank_tier ?? "iron")
              return (
                <div key={l.user_id ?? i} className="surface overflow-hidden relative">
                  <div className="aspect-[4/5] relative flex items-center justify-center" style={{ background: `linear-gradient(160deg, ${color}33, var(--surface-1))` }}>
                    {l.user_id ? <Avatar profile={{ display_name: l.display_name ?? "", avatar_url: l.avatar_url, rank_tier: l.rank_tier, agent_mains: l.agent_mains }} size={96} />
                      : <div className="w-24 h-24 rounded-full blur-md" style={{ background: `${color}66` }} />}
                    {!l.user_id && <Lock size={20} className="absolute" style={{ color: "var(--muted)" }} />}
                  </div>
                  <div className="p-3">
                    {l.user_id ? (
                      <>
                        <p className="font-semibold text-sm truncate">{l.display_name}</p>
                        <p className="text-xs truncate mb-2.5" style={{ color }}>{l.rank ?? "Unranked"}</p>
                        <button onClick={() => likeBack(l.user_id!)} disabled={busy === l.user_id} className="btn btn-primary btn-sm w-full"><Heart size={13} fill="#fff" /> {tr("Zurück liken")}</button>
                      </>
                    ) : (
                      <>
                        <div className="h-3.5 w-2/3 rounded skeleton mb-2" />
                        <div className="h-3 w-1/3 rounded" style={{ background: `${color}55` }} />
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
