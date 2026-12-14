"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { RANKS, REGIONS } from "@/lib/ranks"
import { X, SlidersHorizontal } from "lucide-react"
import { TierIcon } from "@/components/RankIcon"
import { PLAYSTYLES, LANGUAGES } from "@/lib/playstyles"
import { useTr } from "@/lib/i18n"

export interface FilterValue {
  min: string
  max: string
  regions: string[]
  playstyles: string[]
  languages: string[]
}

interface Props {
  value: FilterValue
  onChange: (v: FilterValue) => void
  onClose: () => void
}

function countActive(f: FilterValue) {
  let n = 0
  if (f.min !== "iron" || f.max !== "radiant") n++
  if (f.regions.length) n++
  if (f.playstyles.length) n++
  if (f.languages.length) n++
  return n
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-wider text-subtle mb-3">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}

export default function RankFilterPanel({ value, onChange, onClose }: Props) {
  const tr = useTr()
  const [pending, setPending] = useState<FilterValue>({ ...value })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  function toggle<K extends "regions" | "playstyles" | "languages">(key: K, val: string) {
    setPending((p) => {
      const arr = p[key] as string[]
      return { ...p, [key]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] }
    })
  }

  const minIdx = RANKS.findIndex((r) => r.tier === pending.min)
  const maxIdx = RANKS.findIndex((r) => r.tier === pending.max)
  const active = countActive(pending)

  // Clicking a rank sets whichever end of the range is closer, so one row is enough.
  function pickRank(i: number) {
    const tier = RANKS[i].tier
    if (i < minIdx) setPending((p) => ({ ...p, min: tier }))
    else if (i > maxIdx) setPending((p) => ({ ...p, max: tier }))
    else if (i - minIdx <= maxIdx - i) setPending((p) => ({ ...p, min: tier }))
    else setPending((p) => ({ ...p, max: tier }))
  }

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }} onClick={onClose} />

      <motion.div role="dialog" aria-modal="true" aria-label="Filter"
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 32, stiffness: 320 }}
        className="fixed top-0 right-0 bottom-0 z-50 flex flex-col w-full sm:w-[400px] border-l"
        style={{ background: "var(--surface-1)", borderColor: "var(--border-bright)", boxShadow: "var(--shadow-lg)" }}>
        <div className="flex items-center justify-between px-5 h-16 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal size={17} style={{ color: "var(--accent)" }} />
            <span className="font-semibold">Filter</span>
            {active > 0 && <span className="kbd-count">{active}</span>}
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm !w-8" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-8">
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-subtle">{tr("Rang-Bereich")}</p>
              <p className="text-xs font-semibold" style={{ color: "var(--foreground)" }}>{RANKS[minIdx]?.label} – {RANKS[maxIdx]?.label}</p>
            </div>
            <div className="grid grid-cols-9 gap-1 p-1.5 rounded-xl surface-inset">
              {RANKS.map((rank, i) => {
                const inRange = i >= minIdx && i <= maxIdx
                return (
                  <button key={rank.tier} onClick={() => pickRank(i)} title={rank.label} aria-label={rank.label} aria-pressed={inRange}
                    className="aspect-square rounded-lg flex items-center justify-center transition-all"
                    style={{ background: inRange ? `${rank.color}22` : "transparent", opacity: inRange ? 1 : 0.35, boxShadow: i === minIdx || i === maxIdx ? `inset 0 0 0 1.5px ${rank.color}` : undefined }}>
                    <TierIcon tier={rank.tier} size={22} />
                  </button>
                )
              })}
            </div>
          </section>

          <Section title={tr("Region")}>
            {REGIONS.map((r) => (
              <button key={r.value} onClick={() => toggle("regions", r.value)} className="chip" data-active={pending.regions.includes(r.value)}>{r.label}</button>
            ))}
          </Section>

          <Section title={tr("Spielstil")}>
            {PLAYSTYLES.map((p) => (
              <button key={p.value} onClick={() => toggle("playstyles", p.value)} className="chip" data-active={pending.playstyles.includes(p.value)}>
                <p.icon size={13} />{p.label}
              </button>
            ))}
          </Section>

          <Section title={tr("Sprache")}>
            {LANGUAGES.map((lang) => (
              <button key={lang} onClick={() => toggle("languages", lang)} className="chip" data-active={pending.languages.includes(lang)}>{lang}</button>
            ))}
          </Section>
        </div>

        <div className="px-5 py-4 border-t flex items-center gap-3 safe-bottom" style={{ borderColor: "var(--border)" }}>
          <button onClick={() => setPending({ min: "iron", max: "radiant", regions: [], playstyles: [], languages: [] })} className="btn btn-ghost">{tr("Zurücksetzen")}</button>
          <button onClick={() => { onChange(pending); onClose() }} className="btn btn-primary flex-1">{tr("Filter anwenden")}</button>
        </div>
      </motion.div>
    </>
  )
}
