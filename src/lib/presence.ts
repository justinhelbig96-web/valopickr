"use client"

import { useEffect, useState } from "react"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"

// One shared Realtime Presence channel per browser tab: every visitor (logged in or not) is
// tracked under a per-browser key, so several tabs of one person count once.
let channel: RealtimeChannel | null = null
let count: number | null = null
const listeners = new Set<(n: number) => void>()

function browserKey() {
  let k = localStorage.getItem("valopickr_presence")
  if (!k) { k = crypto.randomUUID(); localStorage.setItem("valopickr_presence", k) }
  return k
}

export function joinPresence() {
  if (channel || typeof window === "undefined") return
  channel = createClient().channel("online", { config: { presence: { key: browserKey() } } })
  channel
    .on("presence", { event: "sync" }, () => {
      count = Object.keys(channel!.presenceState()).length
      listeners.forEach((l) => l(count!))
    })
    .subscribe((status) => { if (status === "SUBSCRIBED") void channel!.track({ at: Date.now() }) })
}

/** Live number of people with the site open. null until the first sync. */
export function useOnlineCount() {
  const [n, setN] = useState<number | null>(count)
  useEffect(() => {
    joinPresence()
    listeners.add(setN)
    if (count != null) setN(count)
    return () => { listeners.delete(setN) }
  }, [])
  return n
}

/** Mounted once in the root layout so every page counts as online. */
export function PresenceTracker() {
  useEffect(() => { joinPresence() }, [])
  return null
}
