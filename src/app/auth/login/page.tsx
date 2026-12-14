"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Loader2, ArrowRight } from "lucide-react"
import AuthLayout, { DiscordAuthButton, Divider, Field, FormError, PasswordInput } from "@/components/AuthLayout"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error: signInError } = await createClient().auth.signInWithPassword({ email, password })
    if (signInError) { setError("E-Mail oder Passwort falsch."); setLoading(false); return }
    router.push("/dashboard")
    router.refresh()
  }

  return (
    <AuthLayout title="Willkommen zurück" subtitle="Melde dich an und finde dein nächstes Duo.">
      <DiscordAuthButton label="Mit Discord anmelden" loadingLabel="Weiterleitung…" />
      <Divider label="oder per E-Mail" />
      <form onSubmit={handleLogin} className="flex flex-col gap-4">
        <Field label="E-Mail">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="deine@email.de" required autoComplete="email" className="input" />
        </Field>
        <Field label="Passwort">
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Dein Passwort" required autoComplete="current-password" />
        </Field>
        {error && <FormError>{error}</FormError>}
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg mt-2">
          {loading ? <Loader2 size={16} className="animate-spin" /> : null}
          {loading ? "Anmeldung…" : "Anmelden"}
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>
      <p className="text-center text-sm text-muted mt-8">
        Noch kein Account?{" "}
        <Link href="/auth/register" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>Kostenlos registrieren</Link>
      </p>
    </AuthLayout>
  )
}
