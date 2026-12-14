"use client"

import { motion } from "framer-motion"
import Link from "next/link"
import { Heart, MessageSquare } from "lucide-react"
import type { Profile } from "@/types/database"
import { getRankColor } from "@/lib/ranks"
import { Avatar } from "@/components/ui"
import { useTr } from "@/lib/i18n"

interface Props {
  profile: Profile & { stats?: unknown }
  myProfile?: Profile | null
  onClose: () => void
}

export default function MatchModal({ profile, myProfile, onClose }: Props) {
  const tr = useTr()
  const color = getRankColor(profile.rank_tier ?? "iron")
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden px-4"
      style={{ background: "rgba(6,7,9,0.88)", backdropFilter: "blur(10px)" }}
      onClick={onClose} role="dialog" aria-modal="true" aria-label="It's a match">
      {[0, 1, 2].map((i) => (
        <motion.div key={i} className="absolute rounded-full border pointer-events-none" style={{ borderColor: "rgba(255,70,85,0.3)" }}
          initial={{ width: 120, height: 120, opacity: 0.9 }} animate={{ width: 560 + i * 160, height: 560 + i * 160, opacity: 0 }}
          transition={{ duration: 1.6 + i * 0.25, delay: i * 0.18, ease: "easeOut" }} />
      ))}

      <motion.div initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="relative w-full max-w-sm surface p-8 text-center overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="absolute inset-0 bg-spotlight pointer-events-none" />
        <div className="relative flex items-center justify-center mb-7">
          <motion.div initial={{ x: -80, opacity: 0, rotate: -12 }} animate={{ x: 0, opacity: 1, rotate: -6 }} transition={{ type: "spring", stiffness: 210, damping: 20 }} style={{ marginRight: -18 }}>
            <Avatar profile={myProfile} size={96} />
          </motion.div>
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 14, delay: 0.3 }}
            className="relative z-10 w-12 h-12 rounded-full flex items-center justify-center pulse-glow" style={{ background: "var(--accent)", boxShadow: "0 0 0 4px var(--surface-1)" }}>
            <Heart size={20} fill="#fff" color="#fff" />
          </motion.span>
          <motion.div initial={{ x: 80, opacity: 0, rotate: 12 }} animate={{ x: 0, opacity: 1, rotate: 6 }} transition={{ type: "spring", stiffness: 210, damping: 20 }} style={{ marginLeft: -18 }}>
            <Avatar profile={profile} size={96} />
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="relative">
          <h2 className="display text-6xl" style={{ color: "var(--accent)" }}>IT&apos;S A MATCH</h2>
          <p className="text-sm text-muted mt-2">
            Du und <strong className="text-white">{profile.display_name}</strong> habt euch gegenseitig geliked.
          </p>
          {profile.rank && <span className="badge mt-3" style={{ color, borderColor: `${color}45`, background: `${color}14` }}>{profile.rank}</span>}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="relative flex flex-col gap-2 mt-7">
          <Link href="/matches" onClick={onClose} className="btn btn-primary btn-lg"><MessageSquare size={17} /> {tr("Jetzt schreiben")}</Link>
          <button onClick={onClose} className="btn btn-ghost btn-lg">{tr("Weiter swipen")}</button>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
