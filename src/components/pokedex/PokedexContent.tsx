"use client"

import { useState, useMemo, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import {
  getGenSpriteUrl,
  getGenGameSpriteUrl,
  GEN_GAMES,
} from "@/lib/generations"
import { REGIONAL_DEX_NAMES, GAME_POKEDEX, NATIONAL_MAX, type DexType } from "@/lib/pokedex-data"
import { GEN_SPRITE_GAME } from "@/lib/generations"
import { useCaughtPokemon } from "@/hooks/useCaughtPokemon"
import { fadeUp, fadeDown } from "@/lib/animations"
import type { PokemonSearchEntry } from "@/types/search"
import searchIndex from "@/data/pokemon-search.json"
import { ArrowLeft, Monitor, Search, X } from "lucide-react"
import Link from "next/link"

const typedIndex = searchIndex as PokemonSearchEntry[]

interface Props {
  locale: string
  gen: number
  regionalEntries: Record<string, { slug: string; entryNumber: number }[]>
}

export function PokedexContent({ locale, gen, regionalEntries }: Props) {
  const router = useRouter()
  const t = useTranslations("pokedex")
  const { caught, toggleCaught } = useCaughtPokemon()

  const [dexType, setDexType] = useState<DexType>("regional")
  const [selectedGame, setSelectedGame] = useState<string | null>(null)
  const [navigating, setNavigating] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    return () => setNavigating(false)
  }, [])

  const genGames = useMemo(() => (gen >= 1 && gen <= 5 ? (GEN_GAMES[gen] ?? []) : []), [gen])

  const defaultGameKey = useMemo(
    () => genGames[0]?.key ?? GEN_SPRITE_GAME[gen] ?? "",
    [genGames, gen]
  )

  const resolveRegionalName = useCallback(
    (gameKey: string | null) => {
      const key = gameKey ?? defaultGameKey
      const mapping = GAME_POKEDEX[key]
      if (mapping) return mapping.name
      return locale === "es"
        ? (REGIONAL_DEX_NAMES[gen]?.es ?? "Regional")
        : (REGIONAL_DEX_NAMES[gen]?.en ?? "Regional")
    },
    [defaultGameKey, gen, locale]
  )

  const pokemonList = useMemo(() => {
    if (dexType === "regional") {
      const gameKey = selectedGame ?? defaultGameKey
      const entries = regionalEntries[gameKey]
      if (!entries || entries.length === 0) return []
      const bySlug = new Map(typedIndex.map((p) => [p.slug, p]))
      return entries
        .map((e) => {
          const pokemon = bySlug.get(e.slug)
          return pokemon ? { ...pokemon, entryNumber: e.entryNumber } : null
        })
        .filter((p): p is PokemonSearchEntry & { entryNumber: number } => p != null)
    }
    const maxId = NATIONAL_MAX[gen]
    if (!maxId) return []
    return typedIndex.filter((p) => p.id <= maxId)
  }, [dexType, gen, selectedGame, regionalEntries, defaultGameKey])

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return pokemonList
    return pokemonList.filter((p) =>
      p.nameEs.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.nationalNumber.toLowerCase().includes(q) ||
      ("entryNumber" in p && String(p.entryNumber).padStart(3, "0").includes(q))
    )
  }, [pokemonList, searchQuery])

  const getSpriteUrl = (id: number): string | null => {
    if (gen >= 1 && gen <= 5) {
      const game = selectedGame
      if (game) {
        return getGenGameSpriteUrl(id, gen, game, false, false)
      }
      return getGenSpriteUrl(id, gen)
    }
    const entry = typedIndex.find((p) => p.id === id)
    return entry?.spriteUrl ?? getGenSpriteUrl(id, gen)
  }

  const dexTitle =
    dexType === "regional"
      ? resolveRegionalName(selectedGame)
      : locale === "es"
        ? "Nacional"
        : "National"

  const showGameFilter = genGames.length > 1

  const handlePokemonClick = (pokemon: PokemonSearchEntry) => {
    setNavigating(true)
    router.push(`/${locale}/${gen}/pokemon/${pokemon.slug}`)
  }

  const gridKey = `${dexType}-${selectedGame ?? defaultGameKey}-${searchQuery}`

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <Link
          href={`/${locale}/${gen}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t("back")}
        </Link>
      </motion.div>

      {/* Header section */}
      <motion.div className="mb-8" variants={fadeDown} initial="hidden" animate="visible">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              {t("title")}: {dexTitle}
            </h1>
            <div className="mt-1 flex items-baseline gap-1 text-sm text-muted-foreground">
              <AnimatePresence mode="wait">
                <motion.span
                  key={caught.size}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="font-semibold text-emerald-500 tabular-nums"
                >
                  {caught.size}
                </motion.span>
              </AnimatePresence>
              <span>{t("caught")} / {filteredList.length} {t("total")}</span>
            </div>
          </div>

          {/* Dex type toggle */}
          <div className="flex flex-wrap gap-2">
            <span
              className={cn(
                "inline-flex rounded-xl p-[2px] transition-all",
                dexType === "regional"
                  ? "bg-gradient-to-r from-blue-500 to-indigo-500 shadow-sm"
                  : "opacity-60 hover:opacity-100"
              )}
            >
              <button
                onClick={() => setDexType("regional")}
                className={cn(
                  "rounded-[10px] px-4 py-1.5 text-sm font-bold transition-all cursor-pointer",
                  dexType === "regional"
                    ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                    : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                )}
              >
                {t("regional")}
              </button>
            </span>
            <span
              className={cn(
                "inline-flex rounded-xl p-[2px] transition-all",
                dexType === "national"
                  ? "bg-gradient-to-r from-violet-500 to-purple-500 shadow-sm"
                  : "opacity-60 hover:opacity-100"
              )}
            >
              <button
                onClick={() => setDexType("national")}
                className={cn(
                  "rounded-[10px] px-4 py-1.5 text-sm font-bold transition-all cursor-pointer",
                  dexType === "national"
                    ? "bg-gradient-to-r from-violet-500 to-purple-500 text-white"
                    : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                )}
              >
                {t("national")}
              </button>
            </span>
          </div>
        </div>

        {/* Game filter */}
        {showGameFilter && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedGame(null)}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                !selectedGame
                  ? "bg-foreground text-background"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted/80"
              )}
            >
              <Monitor className="size-3" />
              {t("default")}
            </button>
            {genGames.map((game) => {
              const isActive = selectedGame === game.key
              return (
                <span
                  key={game.key}
                  className={cn(
                    "inline-flex rounded-xl p-[2px] transition-all",
                    isActive
                      ? `bg-gradient-to-r ${game.gradient} shadow-sm`
                      : "opacity-60 hover:opacity-100"
                  )}
                >
                  <button
                    onClick={() => setSelectedGame(game.key)}
                    className={cn(
                      "rounded-[10px] px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                      isActive
                        ? `bg-gradient-to-r ${game.gradient} text-white`
                        : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                    )}
                  >
                    {game.label}
                  </button>
                </span>
              )
            })}
          </div>
        )}

        {/* Search bar */}
        <div className="mt-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-9 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-ring focus:ring-2 focus:ring-ring/20"
              autoComplete="off"
              spellCheck={false}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Pokedex grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={gridKey}
          className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-6 lg:grid-cols-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {filteredList.map((pokemon) => {
            const isCaught = caught.has(pokemon.id)
            const spriteUrl = getSpriteUrl(pokemon.id)

            return (
              <motion.div
                key={pokemon.id}
                initial={{ opacity: 0, scale: 0.92 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-20px" }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="group relative"
              >
                <button
                  onClick={() => toggleCaught(pokemon.id)}
                  className={cn(
                    "flex w-full flex-col items-center gap-1 rounded-xl border p-2 pt-8 transition-all cursor-pointer",
                    isCaught
                      ? "border-emerald-500/60 bg-emerald-500/10 hover:bg-emerald-500/20"
                      : "border-border/50 bg-muted/20 hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-center justify-center">
                    {spriteUrl ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handlePokemonClick(pokemon)
                        }}
                        className="cursor-pointer rounded-lg transition-transform hover:scale-110"
                      >
                        <img
                          src={spriteUrl}
                          alt={locale === "es" ? pokemon.nameEs : pokemon.nameEn}
                          loading="lazy"
                          onError={(e) => {
                            const fallback = getGenSpriteUrl(pokemon.id, gen)
                            if (fallback && e.currentTarget.src !== fallback) {
                              e.currentTarget.src = fallback
                            }
                          }}
                          className={cn(
                            "object-contain drop-shadow-md",
                            gen <= 5 ? "h-16 w-16" : "h-14 w-14"
                          )}
                          style={{ imageRendering: gen <= 5 ? "pixelated" : "auto" }}
                        />
                      </button>
                    ) : (
                      <div className={cn("flex items-center justify-center text-muted-foreground", gen <= 5 ? "h-16 w-16" : "h-14 w-14")}>
                        <span className="text-lg font-bold">?</span>
                      </div>
                    )}
                  </div>

                  <motion.div
                    className={cn(
                      "absolute right-1 top-1 z-10 flex size-6 items-center justify-center rounded-full border-2 transition-all",
                      isCaught
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-muted-foreground/30 bg-background/60 text-transparent group-hover:text-muted-foreground/40"
                    )}
                    animate={isCaught ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 0.3 }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-3.5"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </motion.div>

                  <span className="text-[11px] font-medium text-muted-foreground">
                    {dexType === "regional" && "entryNumber" in pokemon
                      ? `#${String(pokemon.entryNumber).padStart(3, "0")}`
                      : pokemon.nationalNumber}
                  </span>
                  <span className="line-clamp-1 text-xs font-semibold">
                    {locale === "es" ? pokemon.nameEs : pokemon.nameEn}
                  </span>
                </button>
              </motion.div>
            )
          })}
        </motion.div>
      </AnimatePresence>

      {filteredList.length === 0 && (
        <motion.p
          className="py-16 text-center text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {searchQuery ? t("searchEmpty") : t("empty")}
        </motion.p>
      )}

      {/* Loading overlay */}
      <AnimatePresence>
        {navigating && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex flex-col items-center gap-3"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
            >
              <div className="size-10 animate-spin rounded-full border-4 border-muted border-t-foreground" />
              <span className="text-sm font-medium text-muted-foreground">{t("loading")}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
