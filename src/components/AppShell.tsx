"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LayoutDashboard, Layers, MessageSquare, Trophy, User, Shield, LogOut, Users, Flag, Heart } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/types/database"
import { useLanguage } from "@/contexts/LanguageContext"
import { Avatar, DiscordIcon, DISCORD_URL, LanguageSwitch, Logo } from "@/components/ui"
import { useTr } from "@/lib/i18n"

/**
 * Authenticated app frame: sidebar on desktop, top bar + bottom tab bar on mobile.
 * Also keeps `last_seen` fresh and shows the online counter + new-match badge.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const tr = useTr()
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useLanguage()
  const [me, setMe] = useState<Profile | null>(null)
  const [online, setOnline] = useState<number | null>(null)
  const [newMatches, setNewMatches] = useState(0)
  const [authed, setAuthed] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()
    let userId: string | null = null

    async function tick() {
      if (userId) await supabase.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", userId)
      const since = new Date(Date.now() - 5 * 60 * 1000).toISOString()
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).gt("last_seen", since)
      setOnline(count ?? 0)
    }

    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setAuthed(!!user)
      if (!user) { tick(); return }
      userId = user.id
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single()
      setMe(data)
      // Claim a pending invite from /auth/register?ref=CODE (once).
      const ref = localStorage.getItem("valopickr_ref")
      if (ref) { localStorage.removeItem("valopickr_ref"); void supabase.rpc("claim_invite", { p_code: ref }) }
      tick()
      if (pathname.startsWith("/matches")) return
      const lastVisit = localStorage.getItem("lastMatchesVisit")
      let q = supabase.from("matches").select("id", { count: "exact", head: true }).or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      if (lastVisit) q = q.gt("created_at", lastVisit)
      const { count } = await q
      setNewMatches(count ?? 0)
    })()

    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [pathname])

  async function logout() {
    await createClient().auth.signOut()
    router.push("/")
  }

  const items = [
    { href: "/dashboard", label: t.ui.home, icon: LayoutDashboard },
    { href: "/discover", label: t.ui.discover, icon: Layers },
    { href: "/matches", label: t.nav.matches, icon: MessageSquare, badge: newMatches },
    { href: "/community", label: "Community", icon: Users },
    { href: "/leaderboard", label: t.nav.leaderboard, icon: Trophy },
    { href: "/profile", label: t.ui.profile, icon: User },
  ]
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/")

  return (
    <div className="min-h-dvh flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col border-r z-40"
        style={{ borderColor: "var(--border)", background: "rgba(12,13,16,0.85)" }}>
        <div className="h-16 flex items-center px-5">
          <Logo href="/dashboard" />
        </div>
        <nav className="flex-1 px-3 py-2 flex flex-col gap-0.5" aria-label="Main">
          {items.map(({ href, label, icon: Icon, badge }) => (
            <Link key={href} href={href} className="nav-item mx-0" data-active={isActive(href)}>
              <Icon size={18} strokeWidth={2} />
              <span className="flex-1">{label}</span>
              {!!badge && <span className="kbd-count">{badge > 9 ? "9+" : badge}</span>}
            </Link>
          ))}
          <Link href="/likes" className="nav-item" data-active={isActive("/likes")}><Heart size={18} /> {tr("Likes")}</Link>
          {me?.is_admin && (
            <>
              <Link href="/admin" className="nav-item" data-active={pathname === "/admin"}><Shield size={18} /> {tr("Admin")}</Link>
              <Link href="/admin/reports" className="nav-item" data-active={isActive("/admin/reports")}><Flag size={18} /> {tr("Meldungen")}</Link>
            </>
          )}
          <div className="section-divider my-3" />
          <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="nav-item">
            <DiscordIcon size={18} /> Discord
          </a>
        </nav>

        <div className="p-3 flex flex-col gap-3">
          <div className="flex items-center gap-2 px-3 text-xs text-muted">
            <span className="live-dot" />
            <span className="tabular font-semibold" style={{ color: "var(--foreground)" }}>{online ?? "–"}</span> {t.ui.playersOnline}
          </div>
          <LanguageSwitch className="self-start ml-3" />
          {authed === false ? (
            <Link href="/auth/login" className="btn btn-primary w-full">{t.nav.login}</Link>
          ) : (
          <div className="surface-2 flex items-center gap-3 p-2.5">
            <Link href="/profile" className="flex items-center gap-3 min-w-0 flex-1">
              <Avatar profile={me} size={34} />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{me?.display_name ?? "…"}</p>
                <p className="text-xs text-subtle truncate">{me?.rank ?? "Unranked"}</p>
              </div>
            </Link>
            <button onClick={logout} className="btn btn-ghost btn-sm btn-icon !w-8" aria-label={t.ui.logout} title={t.ui.logout}>
              <LogOut size={15} />
            </button>
          </div>
          )}
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col lg:pl-[248px]">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-40 glass border-b h-14 flex items-center justify-between px-4"
          style={{ borderColor: "var(--border)" }}>
          <Logo href="/dashboard" />
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-muted tabular">
              <span className="live-dot" />{online ?? "–"}
            </span>
            <LanguageSwitch />
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon !w-9 !h-9" aria-label={tr("Discord")}>
              <DiscordIcon size={17} />
            </a>
          </div>
        </header>

        <main className="flex-1 flex flex-col pb-20 lg:pb-0">
          {children}
        </main>

        {/* Mobile tab bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass border-t safe-bottom" style={{ borderColor: "var(--border)" }} aria-label="Main">
          <div className="grid grid-cols-6 h-16">
            {items.map(({ href, label, icon: Icon, badge }) => {
              const active = isActive(href)
              return (
                <Link key={href} href={href} className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors"
                  style={{ color: active ? "var(--foreground)" : "var(--subtle)" }}>
                  {active && <span className="absolute top-0 h-0.5 w-8 rounded-full" style={{ background: "var(--accent)" }} />}
                  <span className="relative">
                    <Icon size={20} strokeWidth={active ? 2.3 : 2} />
                    {!!badge && <span className="kbd-count absolute -top-1.5 -right-2.5 !min-w-4 !h-4 !text-[9px]">{badge > 9 ? "9+" : badge}</span>}
                  </span>
                  {label}
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
