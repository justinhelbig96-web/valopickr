import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ThumbsUp, Globe, ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { getRankColor, REGIONS } from "@/lib/ranks"
import { getPlaystyle, getGender } from "@/lib/playstyles"
import { Avatar, Logo, StatTile } from "@/components/ui"
import RankIcon from "@/components/RankIcon"
import ReportButton from "@/components/ReportButton"
import Tr from "@/components/Tr"

type Props = { params: Promise<{ id: string }> }
const UUID = /^[0-9a-f-]{36}$/i

async function load(id: string) {
  if (!UUID.test(id)) return null
  const sb = await createClient()
  const [{ data: profile }, { data: stats }, { data: rep }] = await Promise.all([
    sb.from("profiles").select("*").eq("id", id).maybeSingle(),
    sb.from("valorant_stats").select("*").eq("user_id", id).maybeSingle(),
    sb.from("reputation").select("up, down").eq("user_id", id).maybeSingle(),
  ])
  return profile ? { profile, stats, rep } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).id)
  if (!data) return { title: "Spieler nicht gefunden — ValoPickr" }
  const p = data.profile
  const title = `${p.display_name}${p.rank ? ` · ${p.rank}` : ""} — ValoPickr`
  const description = p.bio || `${p.display_name} sucht ein Valorant-Duo auf ValoPickr.`
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/u/${p.id}` } }
}

export default async function PublicProfile({ params }: Props) {
  const data = await load((await params).id)
  if (!data) notFound()
  const { profile: p, stats, rep } = data
  const color = getRankColor(p.rank_tier ?? "iron")
  const ps = getPlaystyle(p.playstyle)
  const gender = getGender(p.gender)
  const total = (rep?.up ?? 0) + (rep?.down ?? 0)

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="glass border-b h-16 flex items-center" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-3xl w-full mx-auto px-4 flex items-center justify-between">
          <Logo />
          <Link href="/auth/register" className="btn btn-primary btn-sm"><Tr k="Kostenlos starten" /></Link>
        </div>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-10">
        <section className="surface relative overflow-hidden p-6 md:p-8">
          <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(500px 220px at 50% 0%, ${color}26, transparent 70%)` }} />
          <div className="relative flex flex-col sm:flex-row items-center sm:items-end gap-6 text-center sm:text-left">
            <Avatar profile={p} size={112} />
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold tracking-tight truncate">{p.display_name}</h1>
              {p.riot_name && <p className="text-sm text-muted mt-1">{p.riot_name}#{p.riot_tag}</p>}
              <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mt-3">
                {p.rank && <span className="badge" style={{ color, borderColor: `${color}45`, background: `${color}12` }}><RankIcon rank={p.rank} tier={p.rank_tier ?? "iron"} size={14} />{p.rank}</span>}
                {p.region && <span className="badge">{REGIONS.find((r) => r.value === p.region)?.label ?? p.region}</span>}
                {gender && <span className="badge"><Tr k={gender.label} /></span>}
                {ps && <span className="badge"><ps.icon size={11} />{ps.label}</span>}
                {total > 0 && <span className="badge" style={{ color: "var(--success)" }}><ThumbsUp size={11} />{Math.round(((rep?.up ?? 0) / total) * 100)}% ({total})</span>}
              </div>
            </div>
            <ReportButton userId={p.id} context="public_profile" />
          </div>
          {p.bio && <p className="relative text-muted leading-relaxed mt-6">{p.bio}</p>}
        </section>

        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <section className="surface p-5">
            <h2 className="font-semibold mb-3"><Tr k="Stats" /></h2>
            {stats ? (
              <div className="grid grid-cols-3 gap-2">
                <StatTile label="K/D" value={Number(stats.kd_ratio).toFixed(2)} />
                <StatTile label="HS%" value={`${Number(stats.headshot_rate).toFixed(1)}%`} />
                <StatTile label="Wins" value={stats.wins} />
              </div>
            ) : <p className="text-sm text-subtle"><Tr k="Keine Stats verknüpft." /></p>}
          </section>
          <section className="surface p-5">
            <h2 className="font-semibold mb-3"><Tr k="Agents & Sprachen" /></h2>
            <div className="flex flex-wrap gap-1.5">
              {p.agent_mains?.map((a) => <span key={a} className="badge">{a}</span>)}
              {p.languages?.map((l) => <span key={l} className="badge"><Globe size={10} />{l}</span>)}
              {!p.agent_mains?.length && !p.languages?.length && <p className="text-sm text-subtle"><Tr k="Keine Angaben." /></p>}
            </div>
          </section>
        </div>

        <div className="surface p-6 mt-4 text-center">
          <p className="font-semibold mb-1"><Tr k="Mit {name} spielen?" vars={{ name: p.display_name }} /></p>
          <p className="text-sm text-muted mb-4"><Tr k="Erstelle ein kostenloses Profil und finde dein Duo." /></p>
          <Link href="/discover" className="btn btn-primary"><Tr k="Zum Duo-Finder" /> <ArrowRight size={15} /></Link>
        </div>
      </main>
    </div>
  )
}
