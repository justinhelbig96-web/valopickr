"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Flag, Check, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Profile, Report } from "@/types/database"
import { Avatar, EmptyState, PageHeader, PageLoader } from "@/components/ui"
import { useTr } from "@/lib/i18n"

const LABEL: Record<string, string> = { toxic: "Toxisch", cheating: "Cheating", spam: "Spam", inappropriate: "Unangemessen", fake: "Fake", other: "Sonstiges" }
type P = Pick<Profile, "id" | "display_name" | "avatar_url" | "rank_tier" | "agent_mains">

export default function AdminReportsPage() {
  const tr = useTr()
  const sb = createClient()
  const [reports, setReports] = useState<Report[] | null>(null)
  const [people, setPeople] = useState<Record<string, P>>({})
  const [status, setStatus] = useState("open")

  useEffect(() => {
    setReports(null)
    sb.from("reports").select("*").eq("status", status).order("created_at", { ascending: false }).limit(100).then(async ({ data }) => {
      const list = data ?? []
      setReports(list)
      const ids = [...new Set(list.flatMap((r) => [r.reporter_id, r.reported_id]))]
      if (ids.length) {
        const { data: ps } = await sb.from("profiles").select("id, display_name, avatar_url, rank_tier, agent_mains").in("id", ids)
        setPeople(Object.fromEntries((ps ?? []).map((p) => [p.id, p])))
      }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  async function setReportStatus(id: string, s: string) {
    await sb.from("reports").update({ status: s }).eq("id", id)
    setReports((r) => r?.filter((x) => x.id !== id) ?? null)
  }

  // Non-admins get an empty list from RLS.
  return (
    <div className="page">
      <PageHeader title={tr("Meldungen")} subtitle={tr("Von Spielern gemeldete Accounts")}
        actions={<div className="flex p-0.5 rounded-lg surface-2">
          {[["open", "Offen"], ["resolved", "Erledigt"], ["dismissed", "Verworfen"]].map(([v, l]) => (
            <button key={v} onClick={() => setStatus(v)} className="h-8 px-3 rounded-md text-xs font-semibold"
              style={status === v ? { background: "var(--surface-3)", color: "var(--foreground)" } : { color: "var(--subtle)" }}>{l}</button>
          ))}
        </div>} />
      {!reports ? <PageLoader /> : reports.length === 0 ? <EmptyState icon={Flag} title={tr("Keine Meldungen")} /> : (
        <ul className="flex flex-col gap-2">
          {reports.map((r) => {
            const who = people[r.reported_id], by = people[r.reporter_id]
            return (
              <li key={r.id} className="surface p-4 flex flex-col md:flex-row md:items-center gap-4">
                <Link href={`/u/${r.reported_id}`} className="flex items-center gap-3 min-w-0 md:w-56">
                  <Avatar profile={who} size={40} />
                  <div className="min-w-0"><p className="font-semibold truncate">{who?.display_name ?? r.reported_id.slice(0, 8)}</p><p className="text-xs text-subtle">{tr("gemeldet")}</p></div>
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="badge" style={{ color: "#ff8a94", borderColor: "var(--accent-line)" }}>{tr(LABEL[r.reason] ?? r.reason)}</span>
                    {r.context && <span className="badge">{r.context.split(":")[0]}</span>}
                    <span className="text-xs text-subtle">{tr("von {name}", { name: by?.display_name ?? "?" })} · {new Date(r.created_at).toLocaleString("de")}</span>
                  </div>
                  {r.details && <p className="text-sm text-muted mt-2">{r.details}</p>}
                </div>
                {status === "open" && (
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => setReportStatus(r.id, "resolved")} className="btn btn-secondary btn-sm"><Check size={14} /> {tr("Erledigt")}</button>
                    <button onClick={() => setReportStatus(r.id, "dismissed")} className="btn btn-ghost btn-sm"><X size={14} /> {tr("Verwerfen")}</button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
