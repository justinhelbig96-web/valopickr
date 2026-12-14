import type { Profile } from "@/types/database"

/** Profile checklist — shared with the profile page so both show the same score. */
export function profileChecklist(p: Profile | null) {
  return [
    { label: "Profilbild", done: !!p?.avatar_url },
    { label: "Bio", done: !!p?.bio },
    { label: "Riot ID", done: !!p?.riot_name },
    { label: "Discord", done: !!p?.discord_tag },
    { label: "Spielstil", done: !!p?.playstyle },
    { label: "Sprachen", done: !!p?.languages?.length },
    { label: "Agent-Mains", done: !!p?.agent_mains?.length },
  ]
}
