"use client"

import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { PokemonCollage } from "@/components/pokemon/PokemonCollage"

export default function HomePage() {
  const params = useParams()
  const t = useTranslations("home")
  const gen = typeof params?.gen === "string" ? parseInt(params.gen) : 9

  return (
    <div className="relative flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-4 py-32">
      <PokemonCollage key={gen} gen={gen} />
      <h1 className="relative z-10 mb-2 text-center text-5xl font-extrabold tracking-tight sm:text-6xl md:text-7xl">
        {t("title")}
      </h1>
      <p className="relative z-10 text-center text-sm text-muted-foreground sm:text-base">
        {t("searchByNumber")}
      </p>
    </div>
  )
}
