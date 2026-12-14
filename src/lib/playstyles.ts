import { Coffee, Trophy, Cloud, Flame, Crosshair, Zap, type LucideIcon } from "lucide-react"

export const PLAYSTYLES: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "casual", label: "Casual", icon: Coffee },
  { value: "competitive", label: "Competitive", icon: Trophy },
  { value: "chill", label: "Chill", icon: Cloud },
  { value: "sweat", label: "Sweat", icon: Flame },
  { value: "igl", label: "IGL", icon: Crosshair },
  { value: "entry", label: "Entry Fragger", icon: Zap },
]

export const LANGUAGES = [
  "Deutsch", "English", "Français", "Español", "Türkçe",
  "Русский", "Polski", "Português", "Italiano", "العربية",
]

export const GENDERS = [
  { value: "male", label: "Männlich" },
  { value: "female", label: "Weiblich" },
  { value: "diverse", label: "Divers" },
]

export function getGender(v: string | null | undefined) {
  return GENDERS.find((g) => g.value === v)
}

export function getPlaystyle(value: string | null | undefined) {
  return PLAYSTYLES.find((p) => p.value === value)
}

/** Normalises user-entered social links to an absolute https URL. */
export function toUrl(v: string) {
  return v.startsWith("http") ? v : `https://${v}`
}
