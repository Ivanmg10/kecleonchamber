"use client"

import { useParams } from "next/navigation"
import { motion } from "framer-motion"
import { ArrowLeft, ChevronRight, ArrowRightLeft } from "lucide-react"
import Link from "next/link"
import eggGroups from "@/data/egg-groups.json"
import { cn } from "@/lib/utils"
import { DEFAULT_GEN } from "@/lib/generations"
const typedEggGroups = eggGroups as Record<string, string[]>

const EGG_GROUP_NAMES: Record<string, { es: string; en: string }> = {
  monster: { es: "Monstruo", en: "Monster" },
  "water1": { es: "Agua 1", en: "Water 1" },
  bug: { es: "Bicho", en: "Bug" },
  flying: { es: "Volador", en: "Flying" },
  ground: { es: "Campo", en: "Field" },
  fairy: { es: "Hada", en: "Fairy" },
  plant: { es: "Planta", en: "Grass" },
  humanshape: { es: "Humanoide", en: "Human-Like" },
  "water3": { es: "Agua 3", en: "Water 3" },
  mineral: { es: "Mineral", en: "Mineral" },
  indeterminate: { es: "Amorfo", en: "Amorphous" },
  "water2": { es: "Agua 2", en: "Water 2" },
  ditto: { es: "Ditto", en: "Ditto" },
  dragon: { es: "Dragón", en: "Dragon" },
  "no-eggs": { es: "Desconocido", en: "Undiscovered" },
}

export default function BreedingIndexPage() {
  const params = useParams()
  const locale = typeof params?.locale === "string" ? params.locale : "es"
  const gen = typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN

  const groups = Object.entries(typedEggGroups)
    .filter(([name]) => name !== "no-eggs")
    .sort((a, b) => b[1].length - a[1].length)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link
        href={`/${locale}/${gen}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {locale === "es" ? "Volver al inicio" : "Back to home"}
      </Link>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {locale === "es" ? "Grupos huevo" : "Egg Groups"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {locale === "es" ? "Compatibilidad de cría Pokémon" : "Pokémon breeding compatibility"}
        </p>
      </motion.div>

      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href={`/${locale}/${gen}/breeding/moves`}
          className="flex items-center justify-between rounded-xl border border-pink-400/30 bg-pink-400/5 px-4 py-3.5 transition-all hover:border-pink-400/50 hover:shadow-sm sm:col-span-2 lg:col-span-3"
        >
          <div>
            <span className="font-semibold">
              {locale === "es" ? "Cadena de movimientos huevo" : "Egg Move Chain Builder"}
            </span>
            <span className="ml-2 text-xs text-muted-foreground">
              {locale === "es" ? "Descubre cómo criar un movimiento huevo" : "Discover how to breed an egg move"}
            </span>
          </div>
          <ArrowRightLeft className="size-4 text-pink-400" />
        </Link>

        {groups.map(([key, pokemon], i) => {
          const name = EGG_GROUP_NAMES[key]?.[locale as "es" | "en"] ?? key
          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link
                href={`/${locale}/${gen}/breeding/${key}`}
                className="flex items-center justify-between rounded-xl border bg-card px-4 py-3.5 transition-all hover:border-pink-400/40 hover:bg-pink-400/5 hover:shadow-sm"
              >
                <div>
                  <span className="font-semibold">{name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {pokemon.length} {locale === "es" ? "Pokémon" : "Pokémon"}
                  </span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
