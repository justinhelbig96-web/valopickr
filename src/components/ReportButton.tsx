"use client"

import { useState } from "react"
import { Flag, X, Check } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useTr } from "@/lib/i18n"

const REASONS = [
  { value: "toxic", label: "Toxisch / Beleidigung" },
  { value: "cheating", label: "Cheating / Smurfing" },
  { value: "spam", label: "Spam / Werbung" },
  { value: "inappropriate", label: "Unangemessene Inhalte" },
  { value: "fake", label: "Fake-Profil" },
  { value: "other", label: "Sonstiges" },
]

/** Flag button + modal; reports land in /admin/reports. */
export default function ReportButton({ userId, context, className = "" }: { userId: string; context: string; className?: string }) {
  const tr = useTr()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("toxic")
  const [details, setDetails] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle")

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState("sending")
    const sb = createClient()
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return setState("error")
    const { error } = await sb.from("reports").insert({ reporter_id: user.id, reported_id: userId, reason, details: details.trim() || null, context })
    setState(error ? "error" : "done")
    if (!error) setTimeout(() => { setOpen(false); setState("idle"); setDetails("") }, 1400)
  }

  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true) }} onPointerDown={(e) => e.stopPropagation()}
        className={`btn btn-ghost btn-icon btn-sm !w-8 ${className}`} aria-label={tr("Melden")} title={tr("Melden")}>
        <Flag size={14} />
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
          onClick={() => setOpen(false)} onPointerDown={(e) => e.stopPropagation()}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="surface w-full max-w-sm p-5 flex flex-col gap-4" role="dialog" aria-modal="true" aria-label={tr("Spieler melden")}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2"><Flag size={15} style={{ color: "var(--accent)" }} /> {tr("Spieler melden")}</h3>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-icon btn-sm !w-8" aria-label={tr("Schließen")}><X size={16} /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              {REASONS.map((r) => <button key={r.value} type="button" className="chip" data-active={reason === r.value} onClick={() => setReason(r.value)}>{tr(r.label)}</button>)}
            </div>
            <textarea className="input" rows={3} maxLength={500} placeholder={tr("Details (optional)")} value={details} onChange={(e) => setDetails(e.target.value)} />
            {state === "error" && <p className="text-xs" style={{ color: "#ff8a94" }}>{tr("Meldung fehlgeschlagen. Bitte später erneut versuchen.")}</p>}
            <button disabled={state === "sending" || state === "done"} className="btn btn-primary">
              {state === "done" ? <><Check size={15} /> {tr("Gemeldet – danke!")}</> : state === "sending" ? tr("Wird gesendet…") : tr("Meldung absenden")}
            </button>
          </form>
        </div>
      )}
    </>
  )
}
