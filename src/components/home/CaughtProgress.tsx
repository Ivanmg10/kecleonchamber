"use client"

import { useMemo } from "react"
import { useLocale, useTranslations } from "next-intl"
import Link from "next/link"
import { useCaughtPokemon } from "@/hooks/useCaughtPokemon"

export default function CaughtProgress({ gen, total }: { gen: number; total: number }) {
  const t = useTranslations("home")
  const locale = useLocale()
  const { caught, loaded } = useCaughtPokemon(gen)
  const n = useMemo(() => {
    let c = 0
    for (const id of caught) if (id <= total) c++
    return c
  }, [caught, total])
  const pct = total > 0 ? Math.min(100, Math.round((n / total) * 100)) : 0

  return (
    <div className="mx-auto mt-8 w-full max-w-md rounded-2xl border bg-card/60 p-4 backdrop-blur">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{t("progress")}</span>
        <Link
          href={`/${locale}/${gen}/pokedex`}
          className="font-semibold tabular-nums text-emerald-500 hover:underline"
        >
          {loaded ? `${n} / ${total}` : "…"}
        </Link>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
