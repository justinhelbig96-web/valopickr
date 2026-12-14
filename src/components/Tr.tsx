"use client"

import { useTr } from "@/lib/i18n"

/** Translated text for server components (locale lives in localStorage on the client). */
export default function Tr({ k, vars }: { k: string; vars?: Record<string, string | number> }) {
  return <>{useTr()(k, vars)}</>
}
