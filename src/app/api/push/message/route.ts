import { NextRequest, NextResponse } from "next/server"
// Same untyped service client as /api/swipe, to match sendPushToUser's signature.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createClient: createServiceClient } = require("@supabase/supabase-js")
import { createClient } from "@/lib/supabase/server"
import { sendPushToUser } from "@/lib/webpush"

/** Notifies the other match partner about a new chat message. */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 })

  const { matchId, preview } = await request.json().catch(() => ({}))
  if (typeof matchId !== "string") return NextResponse.json({ error: "bad request" }, { status: 400 })

  // RLS only returns matches the caller belongs to, so this also authorises the request.
  const { data: match } = await supabase.from("matches").select("user1_id, user2_id").eq("id", matchId).maybeSingle()
  if (!match) return NextResponse.json({ error: "not found" }, { status: 404 })
  const partnerId = match.user1_id === user.id ? match.user2_id : match.user1_id

  try {
    const sb = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
    const { data: me } = await sb.from("profiles").select("display_name").eq("id", user.id).single()
    await sendPushToUser(sb, partnerId, {
      title: me?.display_name ?? "Neue Nachricht",
      body: typeof preview === "string" ? preview.slice(0, 120) : "Neue Nachricht",
      icon: "/logo.png",
      url: "/matches",
      tag: `msg-${matchId}`,
    })
  } catch { /* push is best effort */ }
  return NextResponse.json({ ok: true })
}
