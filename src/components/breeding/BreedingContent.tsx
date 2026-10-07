"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useParams } from "next/navigation"
import { motion } from "framer-motion"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { fadeUp, staggerGrid, staggerGridItem } from "@/lib/animations"
import { getGenSpriteUrl, getHomeSpriteUrl, DEFAULT_GEN } from "@/lib/generations"
import { TYPE_COLORS } from "@/lib/pokemon-types"
import type { PokemonSearchEntry } from "@/types/search"
import searchIndex from "@/data/pokemon-search.json"
import eggGroups from "@/data/egg-groups.json"
import moveData from "@/data/move-data.json"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

const typedIndex = searchIndex as PokemonSearchEntry[]
const typedEggGroups = eggGroups as Record<string, string[]>
const typedMoveData = moveData as Record<string, { type: string; category: string; power: number | null; accuracy: number | null }>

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

interface Props {
  locale: string
  eggGroup: string
}

export function BreedingContent({ locale, eggGroup }: Props) {
  const router = useRouter()
  const params = useParams()
  const gen = typeof params?.gen === "string" ? parseInt(params.gen) : DEFAULT_GEN
  const [searchQuery, setSearchQuery] = useState("")

  const groupName = EGG_GROUP_NAMES[eggGroup]?.[locale as "es" | "en"] ?? eggGroup

  const pokemonList = useMemo(() => {
    const slugs = typedEggGroups[eggGroup]
    if (!slugs) return []
    const slugSet = new Set(slugs)
    return typedIndex.filter((p) => slugSet.has(p.slug))
  }, [eggGroup])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return pokemonList
    return pokemonList.filter((p) =>
      p.nameEs.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.nationalNumber.toLowerCase().includes(q)
    )
  }, [pokemonList, searchQuery])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link
        href={`/${locale}/${gen}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {locale === "es" ? "Volver al inicio" : "Back to home"}
      </Link>

      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <h1 className="text-3xl font-extrabold tracking-tight">
          {locale === "es" ? "Grupo huevo" : "Egg group"}: {groupName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {filtered.length} {locale === "es" ? "Pokémon" : "Pokémon"}
        </p>
      </motion.div>

      <div className="mt-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={locale === "es" ? "Buscar Pokémon..." : "Search Pokémon..."}
            className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8">
        {filtered.map((pokemon) => {
          const spriteUrl = gen <= 5 ? getGenSpriteUrl(pokemon.id, gen) : getHomeSpriteUrl(pokemon.id)
          return (
            <motion.button
              key={pokemon.id}
              variants={staggerGridItem}
              initial="hidden"
              animate="visible"
              onClick={() => router.push(`/${locale}/${gen}/pokemon/${pokemon.slug}`)}
              className="flex flex-col items-center gap-1 rounded-xl border border-border/50 bg-muted/20 p-2 pt-3 transition-all hover:bg-muted/40"
            >
              <img
                src={spriteUrl ?? getHomeSpriteUrl(pokemon.id)}
                alt={pokemon.nameEs}
                className="h-14 w-14 object-contain drop-shadow-md"
                style={{ imageRendering: gen <= 5 ? "pixelated" : "auto" }}
                loading="lazy"
              />
              <span className="text-[11px] font-medium text-muted-foreground">
                {pokemon.nationalNumber}
              </span>
              <span className="line-clamp-1 text-xs font-semibold">
                {locale === "es" ? pokemon.nameEs : pokemon.nameEn}
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
