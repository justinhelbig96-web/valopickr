"use client"

import Link from "next/link"
import { useRef, useEffect, useState } from "react"
import { motion, useInView, animate, AnimatePresence } from "framer-motion"
import { ArrowRight, Activity, Gauge, MessageSquare, SlidersHorizontal, Users, Zap, Globe, Shield, Heart, X } from "lucide-react"
import { useRankIcons } from "@/components/RankIcon"
import { getTierIcon } from "@/lib/rankIcons"
import { RANKS } from "@/lib/ranks"
import { getAgentPortrait } from "@/lib/agentImages"
import { useLanguage } from "@/contexts/LanguageContext"
import { createClient } from "@/lib/supabase/client"
import { DiscordIcon, DISCORD_URL, LanguageSwitch, Logo } from "@/components/ui"
import { useTr } from "@/lib/i18n"

function CountUp({ target, suffix = "" }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  useEffect(() => {
    if (!inView) return
    const c = animate(0, target, { duration: 1.4, ease: "easeOut", onUpdate(v) { if (ref.current) ref.current.textContent = Math.round(v) + suffix } })
    return () => c.stop()
  }, [inView, target, suffix])
  return <span ref={ref}>0{suffix}</span>
}

const fadeUp = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" } }
const FEATURE_ICONS = [Activity, Gauge, MessageSquare, SlidersHorizontal]
const STEP_ICONS = [Shield, SlidersHorizontal, Users]

/** Illustrative product preview — shows the card layout only, no invented players or numbers. */
function HeroPreview({ label }: { label: string }) {
  const icons = useRankIcons()
  const layers = [
    { agent: "Sage", tier: "diamond", rot: -8, x: -46, z: 1 },
    { agent: "Omen", tier: "ascendant", rot: 7, x: 46, z: 2 },
    { agent: "Jett", tier: "immortal", rot: 0, x: 0, z: 3 },
  ]
  return (
    <div className="relative h-[440px] w-full max-w-[380px] mx-auto">
      <div className="absolute inset-x-6 top-16 bottom-10 rounded-full blur-3xl" style={{ background: "rgba(255,70,85,0.2)" }} />
      {layers.map((l, i) => {
        const color = RANKS.find((r) => r.tier === l.tier)!.color
        const portrait = getAgentPortrait(l.agent)
        const tierIcon = getTierIcon(icons, l.tier)
        const front = i === layers.length - 1
        return (
          <motion.div key={l.agent}
            initial={{ opacity: 0, y: 40, rotate: 0, x: 0 }}
            animate={{ opacity: front ? 1 : 0.5, y: front ? 0 : 18, rotate: l.rot, x: l.x }}
            transition={{ delay: 0.3 + i * 0.12, type: "spring", stiffness: 120, damping: 18 }}
            className="absolute left-1/2 top-0 -ml-[130px] w-[260px] h-[380px] rounded-[22px] overflow-hidden"
            style={{ zIndex: l.z, background: "var(--surface-1)", border: `1px solid ${front ? color + "55" : "var(--border)"}`, boxShadow: "var(--shadow-lg)" }}>
            <div className="relative h-[250px]" style={{ background: `linear-gradient(170deg, ${color}38, ${color}08 55%, transparent)` }}>
              {portrait && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={portrait} alt="" className="absolute inset-0 w-full h-full" style={{ objectFit: "contain", objectPosition: "bottom center" }} />
              )}
              <div className="absolute bottom-0 inset-x-0 h-20" style={{ background: "linear-gradient(to top, var(--surface-1), transparent)" }} />
              {front && <span className="badge absolute top-3 left-3 glass">{label}</span>}
              {tierIcon && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tierIcon} alt="" width={34} height={34} className="absolute top-3 right-3" />
              )}
            </div>
            <div className="px-4 pt-1 flex flex-col gap-2.5">
              <div className="h-4 w-2/3 rounded-md" style={{ background: "var(--surface-3)" }} />
              <div className="flex gap-1.5">
                <span className="h-5 w-14 rounded-md" style={{ background: `${color}22` }} />
                <span className="h-5 w-12 rounded-md" style={{ background: "var(--surface-2)" }} />
              </div>
              <div className="grid grid-cols-3 gap-1.5 mt-1">
                {[0, 1, 2].map((k) => <div key={k} className="h-10 rounded-lg" style={{ background: "var(--surface-2)" }} />)}
              </div>
            </div>
          </motion.div>
        )
      })}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
        className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-4 z-10">
        <span className="w-12 h-12 rounded-full flex items-center justify-center glass" style={{ border: "1px solid var(--border-bright)" }}><X size={20} className="text-muted" /></span>
        <span className="w-14 h-14 rounded-full flex items-center justify-center pulse-glow" style={{ background: "var(--accent)" }}><Heart size={22} fill="#fff" color="#fff" /></span>
      </motion.div>
    </div>
  )
}

export default function HomePage() {
  const tr = useTr()
  const icons = useRankIcons()
  const { t } = useLanguage()
  const [userCount, setUserCount] = useState(0)
  const [swipeCount, setSwipeCount] = useState(0)
  const [onlineCount, setOnlineCount] = useState<number | null>(null)
  const [wordIndex, setWordIndex] = useState(0)

  useEffect(() => {
    fetch("/api/stats").then((r) => r.json()).then((d) => { if (d.count > 0) setUserCount(d.count); if (d.swipes > 0) setSwipeCount(d.swipes) }).catch(() => {})
  }, [])

  useEffect(() => {
    async function fetchOnline() {
      try {
        const since = new Date(Date.now() - 5 * 60 * 1000).toISOString()
        const { count } = await createClient().from("profiles").select("id", { count: "exact", head: true }).gt("last_seen", since)
        setOnlineCount(count ?? 0)
      } catch { /* ignore */ }
    }
    fetchOnline()
    const id = setInterval(fetchOnline, 60_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const id = setInterval(() => setWordIndex((i) => (i + 1) % t.hero.heroWords.length), 2400)
    return () => clearInterval(id)
  }, [t.hero.heroWords.length])

  const stats = [
    { value: userCount, suffix: "", label: t.ui.statPlayers, icon: Users },
    { value: swipeCount, suffix: "", label: tr("Swipes insgesamt"), icon: Heart },
    { value: 100, suffix: "%", label: t.ui.statFree, icon: Zap },
    { value: 4, suffix: "", label: `${t.ui.statRegions} · EU NA AP KR`, icon: Globe },
  ]

  return (
    <div className="flex flex-col min-h-screen">
      <header className="glass sticky top-0 z-50 border-b" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-6xl mx-auto h-16 px-4 md:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden sm:inline-flex badge tabular" title={t.ui.playersOnline}>
              <span className="live-dot" /> {onlineCount ?? "–"} {t.ui.online}
            </span>
          </div>
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon hidden sm:inline-flex" aria-label={tr("Discord")}><DiscordIcon /></a>
            <LanguageSwitch className="hidden md:flex" />
            <Link href="/auth/login" className="btn btn-ghost btn-sm">{t.nav.login}</Link>
            <Link href="/auth/register" className="btn btn-primary btn-sm">{t.nav.register}</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-spotlight pointer-events-none" />
          <div className="absolute inset-0 grid-bg pointer-events-none" style={{ maskImage: "radial-gradient(ellipse at top, #000 30%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse at top, #000 30%, transparent 75%)" }} />
          <div className="relative max-w-6xl mx-auto px-4 md:px-8 pt-14 md:pt-24 pb-16 md:pb-24 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
            <div className="text-center lg:text-left">
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full text-xs font-semibold mb-7"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-bright)" }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--accent)" }} />
                {t.hero.badge}
              </motion.div>
              <h1 className="display uppercase text-[clamp(3.2rem,9vw,6.5rem)] mb-6">
                <motion.span initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="block">
                  {t.hero.line1} {t.hero.line2prefix}
                </motion.span>
                <span className="block h-[1em] relative overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.span key={t.hero.heroWords[wordIndex]}
                      initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="block whitespace-nowrap" style={{ color: "var(--accent)" }}>
                      {t.hero.heroWords[wordIndex]}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </h1>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
                className="text-base md:text-lg text-muted max-w-lg mx-auto lg:mx-0 mb-9 leading-relaxed">
                {t.hero.sub}
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link href="/auth/register" className="btn btn-primary btn-lg w-full sm:w-auto group">
                  {t.hero.cta} <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link href="/auth/login" className="btn btn-secondary btn-lg w-full sm:w-auto">{t.hero.ctaSub}</Link>
              </motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
                className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 mt-10 opacity-80">
                {RANKS.map((r) => {
                  const src = getTierIcon(icons, r.tier)
                  return src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={r.tier} src={src} alt={r.label} title={r.label} width={26} height={26} className="transition-transform hover:scale-125" />
                  ) : <span key={r.tier} className="w-[26px] h-[26px] rounded-full skeleton" />
                })}
              </motion.div>
            </div>
            <HeroPreview label={t.ui.previewLabel} />
          </div>
        </section>

        {/* Stats */}
        <section className="border-y" style={{ borderColor: "var(--border)", background: "var(--surface-1)" }}>
          <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4">
            {stats.map((s, i) => (
              <motion.div key={i} {...fadeUp} transition={{ delay: i * 0.06 }}
                className={`flex items-center gap-4 px-5 md:px-8 py-7 ${i % 2 === 0 ? "border-r" : "md:border-r"} ${i < 2 ? "border-b md:border-b-0" : ""} ${i === 3 ? "md:!border-r-0" : ""}`}
                style={{ borderColor: "var(--border)" }}>
                <span className="hidden sm:flex w-10 h-10 rounded-xl items-center justify-center surface-2 shrink-0"><s.icon size={18} className="text-muted" /></span>
                <div>
                  <p className="stat-number text-4xl tabular">{s.value > 0 ? <CountUp target={s.value} suffix={s.suffix} /> : <span className="text-subtle">–</span>}</p>
                  <p className="text-xs text-muted mt-1">{s.label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="max-w-6xl mx-auto px-4 md:px-8 py-20 md:py-28">
          <motion.div {...fadeUp} className="max-w-2xl mb-12">
            <p className="eyebrow mb-3">{t.ui.featuresTitle}</p>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight">{t.ui.featuresSub}</h2>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {t.ui.features.map((f, i) => {
              const Icon = FEATURE_ICONS[i]
              return (
                <motion.div key={f.title} {...fadeUp} transition={{ delay: i * 0.06 }} className="surface card-hover p-6">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center mb-5"
                    style={{ background: "var(--accent-soft)", border: "1px solid var(--accent-line)" }}>
                    <Icon size={18} style={{ color: "var(--accent)" }} />
                  </span>
                  <h3 className="font-semibold mb-1.5">{f.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* How it works */}
        <section className="border-t" style={{ borderColor: "var(--border)" }}>
          <div className="max-w-6xl mx-auto px-4 md:px-8 py-20 md:py-28">
            <motion.div {...fadeUp} className="text-center mb-14">
              <p className="eyebrow mb-3">{t.howTitle}</p>
              <h2 className="display text-5xl md:text-7xl">{t.howSub}</h2>
            </motion.div>
            <ol className="grid md:grid-cols-3 gap-4">
              {t.steps.map((step, i) => {
                const Icon = STEP_ICONS[i]
                return (
                  <motion.li key={i} {...fadeUp} transition={{ delay: i * 0.08 }} className="surface p-6 relative overflow-hidden">
                    <span className="absolute -top-3 right-3 display text-[96px] select-none" style={{ color: "rgba(255,255,255,0.03)" }}>0{i + 1}</span>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold tabular" style={{ background: "var(--accent)", color: "#fff" }}>{i + 1}</span>
                      <Icon size={18} className="text-muted" />
                    </div>
                    <h3 className="font-semibold text-lg mb-1.5">{step.title}</h3>
                    <p className="text-sm text-muted leading-relaxed">{step.desc}</p>
                  </motion.li>
                )
              })}
            </ol>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 md:px-8 pb-20 md:pb-28">
          <motion.div {...fadeUp} className="relative max-w-6xl mx-auto rounded-3xl overflow-hidden surface p-10 md:p-16 text-center">
            <div className="absolute inset-0 bg-spotlight pointer-events-none" />
            <div className="absolute inset-x-0 top-0 hairline-accent" />
            <div className="relative">
              <h2 className="display text-5xl md:text-7xl mb-4">{t.ctaBanner.title}</h2>
              <p className="text-muted text-lg mb-8 max-w-xl mx-auto">{t.ctaBanner.sub}</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/auth/register" className="btn btn-primary btn-lg">{t.ctaBanner.cta} <ArrowRight size={18} /></Link>
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="btn btn-discord btn-lg"><DiscordIcon /> {tr("Discord")}</a>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-subtle">
          <Logo />
          <p className="text-center">{t.footer}</p>
          <div className="flex items-center gap-4">
            <Link href="/leaderboard" className="hover:text-white transition-colors">{t.nav.leaderboard}</Link>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">{tr("Discord")}</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
