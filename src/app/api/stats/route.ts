import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  const supabase = await createClient()
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })

  const { data: swipes } = await supabase.rpc("total_swipes")
  return NextResponse.json({ count: count ?? 0, swipes: swipes ?? 0 })
}
