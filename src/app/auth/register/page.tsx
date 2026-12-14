"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Loader2, ArrowRight, Check } from "lucide-react"
import AuthLayout, { DiscordAuthButton, Divider, Field, FormError, PasswordInput } from "@/components/AuthLayout"

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) { setError("Passwort muss mindestens 8 Zeichen lang sein."); return }
    setLoading(true)
    const supabase = createClient()
    const { error: signUpError } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: displayName } },
    })
    if (signUpError) { setError(signUpError.message); setLoading(false); return }
    const { data: { user } } = await supabase.auth.getUser()
    if (user) await supabase.from("profiles").update({ display_name: displayName }).eq("id", user.id)
    router.push("/onboarding")
  }

  // Remember invite code until the account exists; AppShell claims it after login.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref")
    if (ref) localStorage.setItem("valopickr_ref", ref.slice(0, 16))
  }, [])

  const pwOk = password.length >= 8

  return (
    <AuthLayout title="Account erstellen" subtitle="Kostenlos. In unter einer Minute startklar.">
      <DiscordAuthButton label="Mit Discord registrieren" loadingLabel="Weiterleitung…" />
      <Divider label="oder per E-Mail" />
      <form onSubmit={handleRegister} className="flex flex-col gap-4">
        <Field label="Anzeigename">
          <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="z. B. ProPlayer123" required maxLength={32} autoComplete="nickname" className="input" />
        </Field>
        <Field label="E-Mail">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="deine@email.de" required autoComplete="email" className="input" />
        </Field>
        <Field label="Passwort">
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mindestens 8 Zeichen" required autoComplete="new-password" />
          <span className="flex items-center gap-1.5 text-xs transition-colors" style={{ color: pwOk ? "var(--success)" : "var(--subtle)" }}>
            <Check size={12} /> Mindestens 8 Zeichen
          </span>
        </Field>
        {error && <FormError>{error}</FormError>}
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg mt-2">
          {loading ? <Loader2 size={16} className="animate-spin" /> : null}
          {loading ? "Wird erstellt…" : "Account erstellen"}
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>
      <p className="text-center text-sm text-muted mt-8">
        Schon einen Account?{" "}
        <Link href="/auth/login" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>Anmelden</Link>
      </p>
    </AuthLayout>
  )
}
