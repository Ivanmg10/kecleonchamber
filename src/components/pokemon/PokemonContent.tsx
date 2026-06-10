"use client"

import { useState, useMemo, useEffect } from "react"
import { useTranslations } from "next-intl"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import {
  GEN_GAMES,
  getGenFromVersionGroup,
  getGenGameSpriteUrl,
  getPokemonGen,
} from "@/lib/generations"
import { StatTable } from "@/components/pokemon/StatBar"
import { TypeBadge } from "@/components/pokemon/TypeBadge"
import { EvolutionChain } from "@/components/pokemon/EvolutionChain"
import { MovesSection } from "@/components/pokemon/MovesSection"
import { EncounterSection } from "@/components/pokemon/EncounterSection"
import type { RawMove, EvolutionStage } from "@/lib/api/pokeapi"
import type { ObtainMethods } from "@/lib/obtain"
import { setDisabledGens } from "@/lib/gen-store"
import { fadeUp, scaleIn, staggerContainer, staggerItem } from "@/lib/animations"
import { ArrowLeft, Ruler, Weight, Zap, ChevronDown } from "lucide-react"
import Link from "next/link"

interface FlavorTextEntry {
  flavor_text: string
  version: { name: string }
}

interface Props {
  locale: string
  name: string
  nationalNumber: string
  genus: string | null
  types: string[]
  flavorTextEntries: FlavorTextEntry[]
  spriteUrl: string
  shinySpriteUrl: string
  femaleSpriteUrl: string
  femaleShinySpriteUrl: string
  pokemonId: number
  stats: { name: string; value: number; label: string; color: string; percent: string }[]
  totalStats: number
  heightM: string
  weightKg: string
  baseExp: number | null
  abilities: { name: string; isHidden: boolean }[]
  evolutionStages: EvolutionStage[][]
  rawMoves: RawMove[]
  encounters: { game: string; location: string; method: string; minLevel: number; maxLevel: number; chance: number }[]
  obtainMethods: ObtainMethods
  selectedGen: number
  availableGens: number[]
  translations: Record<string, string>
  methodLabels: Record<string, { es: string; en: string }>
}

export function PokemonContent({
  locale,
  name,
  nationalNumber,
  genus,
  types,
  flavorTextEntries,
  spriteUrl,
  shinySpriteUrl,
  femaleSpriteUrl,
  femaleShinySpriteUrl,
  pokemonId,
  stats,
  totalStats,
  heightM,
  weightKg,
  baseExp,
  abilities,
  evolutionStages,
  rawMoves,
  encounters,
  obtainMethods,
  selectedGen,
  availableGens,
  translations,
  methodLabels,
}: Props) {
  const t = useTranslations("pokemon")
  const [gameState, setGameState] = useState<{ gen: number; game: string | null; shiny: boolean; female: boolean }>({
    gen: selectedGen,
    game: null,
    shiny: false,
    female: false,
  })

  const selectedGame = gameState.gen === selectedGen ? gameState.game : null
  const isShiny = gameState.gen === selectedGen ? gameState.shiny : false
  const isFemale = gameState.gen === selectedGen ? gameState.female : false

  const selectGame = (game: string) => setGameState({ gen: selectedGen, game, shiny: isShiny, female: isFemale })
  const toggleShiny = () => setGameState({ gen: selectedGen, game: selectedGame, shiny: !isShiny, female: isFemale })
  const toggleFemale = () => setGameState({ gen: selectedGen, game: selectedGame, shiny: isShiny, female: !isFemale })

  useEffect(() => {
    const all = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    const disabled = all.filter((g) => !availableGens.includes(g))
    setDisabledGens(disabled)
    return () => setDisabledGens([])
  }, [availableGens])

  const [movesOpen, setMovesOpen] = useState(false)
  const [encountersOpen, setEncountersOpen] = useState(false)

  const genGames = useMemo(
    () => (selectedGen >= 1 && selectedGen <= 5 ? (GEN_GAMES[selectedGen] ?? []) : []),
    [selectedGen]
  )

  const filteredEvolutionStages = useMemo(() => {
    if (selectedGen === 0) return evolutionStages
    return evolutionStages
      .map((stage) =>
        stage.filter((p) => getPokemonGen(p.id) <= selectedGen)
      )
      .filter((stage) => stage.length > 0)
  }, [evolutionStages, selectedGen])

  const spriteUrls = useMemo(() => {
    const urls = new Map<string, string>()
    if (selectedGen >= 1 && selectedGen <= 5) {
      const gen = selectedGen
      for (const game of genGames) {
        urls.set(`normal-${game.key}`, getGenGameSpriteUrl(pokemonId, gen, game.key, false, false) ?? "")
        if (game.hasShiny) {
          urls.set(`shiny-${game.key}`, getGenGameSpriteUrl(pokemonId, gen, game.key, true, false) ?? "")
        }
        if (gen >= 4) {
          urls.set(`female-${game.key}`, getGenGameSpriteUrl(pokemonId, gen, game.key, false, true) ?? "")
          urls.set(`female-shiny-${game.key}`, getGenGameSpriteUrl(pokemonId, gen, game.key, true, true) ?? "")
        }
      }
    } else {
      urls.set("sd-normal", spriteUrl)
      if (shinySpriteUrl) urls.set("sd-shiny", shinySpriteUrl)
      if (femaleSpriteUrl) urls.set("sd-female", femaleSpriteUrl)
      if (femaleShinySpriteUrl) urls.set("sd-female-shiny", femaleShinySpriteUrl)
    }
    return urls
  }, [selectedGen, pokemonId, spriteUrl, shinySpriteUrl, femaleSpriteUrl, femaleShinySpriteUrl, genGames])

  const resolvedSpriteUrl = useMemo(() => {
    if (selectedGen >= 1 && selectedGen <= 5) {
      const game = selectedGame ?? genGames[0]?.key
      if (isShiny) return spriteUrls.get(`shiny-${game}`) ?? spriteUrls.get(`normal-${game}`) ?? ""
      return spriteUrls.get(`normal-${game}`) ?? ""
    }
    if (isShiny && shinySpriteUrl) return shinySpriteUrl
    return spriteUrl
  }, [selectedGen, selectedGame, isShiny, spriteUrls, spriteUrl, shinySpriteUrl, genGames])

  const flavorText = useMemo(() => {
    const texts = flavorTextEntries
      .filter((e) => {
        if (selectedGen == null) return true
        return getGenFromVersionGroup(e.version.name) === selectedGen
      })
    const text = texts.at(-1)?.flavor_text ?? ""
    return text.replace(/[\f\n\r]/g, " ").replace(/\s+/g, " ").trim()
  }, [flavorTextEntries, selectedGen])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <motion.div variants={fadeUp} initial="hidden" animate="visible">
        <Link
          href={`/${locale}/${selectedGen}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {translations.backToHome}
        </Link>
      </motion.div>

      {/* ===== Glass container 1: Pokemon info ===== */}
      <motion.div
        className="rounded-2xl border border-border/30 bg-muted/30 p-4 backdrop-blur-md sm:p-6"
        variants={scaleIn}
        initial="hidden"
        animate="visible"
      >
        {/* Header: sprite + info */}
        <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
          <motion.div variants={fadeUp}>
          <div className="mx-auto flex size-48 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted/50 p-1 sm:mx-0 sm:size-56">
            {resolvedSpriteUrl ? (
              <div className="relative flex items-center justify-center">
                {Array.from(spriteUrls.entries()).map(([key, url]) => {
                  if (!url) return null
                  const isGen = selectedGen >= 1 && selectedGen <= 5
                  const game = selectedGame ?? genGames[0]?.key ?? ""
                  const variant = isFemale ? (isShiny ? "female-shiny" : "female") : (isShiny ? "shiny" : "normal")
                  const targetKey = isGen ? `${variant}-${game}` : `sd-${variant}`
                  const isActive = key === targetKey

                  return (
                    <img
                      key={key}
                      src={url}
                      alt={name}
                      onError={(e) => {
                        const fallback = spriteUrls.get(`normal-${genGames[0]?.key}`) ?? spriteUrls.get("sd-normal")
                        if (fallback && e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback
                        }
                      }}
                      className={cn(
                        "w-auto object-contain drop-shadow-md",
                        isGen
                          ? "h-36 max-w-full sm:h-44"
                          : "h-20 max-w-full sm:h-24",
                        isActive ? "inline" : "hidden"
                      )}
                      style={{ imageRendering: isGen ? "pixelated" : "auto" }}
                    />
                  )
                })}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">{t("noImage")}</div>
            )}
          </div>

          {/* Variant + gender buttons */}
          <div className="mt-2 flex flex-col gap-1.5">
            {genGames.length > 1 && (
              <div className="flex flex-wrap justify-center gap-1">
              {genGames.map((game) => {
                const isActive = (selectedGame ?? genGames[0]?.key) === game.key
                return (
                  <span
                    key={game.key}
                    className={cn(
                      "inline-flex flex-1 rounded-xl p-[2px] transition-all",
                      isActive
                        ? `bg-gradient-to-r ${game.gradient} shadow-sm`
                        : "opacity-60 hover:opacity-100"
                    )}
                  >
                    <button
                      onClick={() => selectGame(game.key)}
                      className={cn(
                        "w-full rounded-[10px] px-2 py-1 text-xs font-bold transition-all",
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

            {(selectedGen > 2 || selectedGen === 0) && (
            <div className="flex gap-1">
              {selectedGen >= 4 && (
              <span
                className={cn(
                  "inline-flex flex-1 rounded-xl p-[2px] transition-all",
                  isFemale
                    ? "bg-gradient-to-r from-pink-400 to-purple-400 shadow-sm"
                    : "opacity-60 hover:opacity-100"
                )}
              >
                <button
                  onClick={toggleFemale}
                  className={cn(
                    "w-full rounded-[10px] px-2 py-1 text-xs font-bold transition-all",
                    isFemale
                      ? "bg-gradient-to-r from-pink-400 to-purple-400 text-white"
                      : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                  )}
                >
                  {isFemale ? "♀" : "♂"}
                </button>
              </span>
              )}

              <span
                className={cn(
                  "inline-flex flex-1 rounded-xl p-[2px] transition-all",
                  isShiny
                    ? "bg-gradient-to-r from-yellow-400 to-amber-500 shadow-sm"
                    : "opacity-60 hover:opacity-100"
                )}
              >
                <button
                  onClick={toggleShiny}
                  className={cn(
                    "w-full rounded-[10px] px-2 py-1 text-xs font-bold transition-all",
                    isShiny
                      ? "bg-gradient-to-r from-yellow-400 to-amber-500 text-black"
                      : "bg-muted/80 text-muted-foreground hover:bg-accent/60"
                  )}
                >
                  {isShiny ? "✦ " + t("shiny") : "☆ " + t("shiny")}
                </button>
              </span>
            </div>
            )}
          </div>
          </motion.div>

          <motion.div variants={fadeUp}>
            <span className="text-xs font-medium text-muted-foreground">
              {nationalNumber}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {name}
            </h1>
            {genus && (
              <p className="text-sm text-muted-foreground">{genus}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {types.map((type) => (
                <TypeBadge key={type} type={type} className="px-3 py-0.5 text-xs" />
              ))}
            </div>

            {flavorText && (
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground italic">
                &ldquo;{flavorText}&rdquo;
              </p>
            )}

            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                {translations.abilities}
              </h3>
              <div className="flex flex-wrap gap-2">
                {abilities.map((a) => (
                  <span
                    key={a.name}
                    className="inline-flex items-center rounded-lg border bg-card px-3 py-1.5 text-sm"
                  >
                    <span className="capitalize">{a.name.replace("-", " ")}</span>
                    {a.isHidden && (
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        ({translations.hidden})
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
            </motion.div>
          </div>

        {/* Evolution Chain */}
        {filteredEvolutionStages.length > 1 && (
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-bold">{translations.evolution}</h2>
            <EvolutionChain stages={filteredEvolutionStages} locale={locale} selectedGen={selectedGen} />
          </section>
        )}

        {/* Stats */}
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-bold">{translations.stats}</h2>
          <StatTable stats={stats} total={totalStats} totalLabel={t("total")} />
        </section>

        {/* Info */}
        <section className="mt-8">
          <h2 className="mb-4 text-lg font-bold">{translations.info}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-lg border bg-card p-3">
              <Ruler className="size-4 text-muted-foreground" />
              <div>
                <div className="text-xs text-muted-foreground">{translations.height}</div>
                <div className="text-sm font-semibold">{heightM} m</div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-card p-3">
              <Weight className="size-4 text-muted-foreground" />
              <div>
                <div className="text-xs text-muted-foreground">{translations.weight}</div>
                <div className="text-sm font-semibold">{weightKg} kg</div>
              </div>
            </div>
            {baseExp != null && (
              <div className="flex items-center gap-2 rounded-lg border bg-card p-3">
                <Zap className="size-4 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground">{translations.baseExp}</div>
                  <div className="text-sm font-semibold">{baseExp}</div>
                </div>
              </div>
            )}
          </div>
        </section>
      </motion.div>

      {/* ===== Glass container 2: Encounters ===== */}
      {encounters.length > 0 && selectedGen >= 1 && obtainMethods && (
        <motion.div
          className="mt-6 rounded-2xl border border-border/30 bg-muted/30 p-4 backdrop-blur-md sm:p-6"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <button
            onClick={() => setEncountersOpen(!encountersOpen)}
            className="flex w-full items-center gap-2 text-left"
          >
            <h2 className="text-lg font-bold">{translations.encounters}</h2>
            <ChevronDown
              className={cn(
                "ml-auto size-5 transition-transform",
                encountersOpen && "rotate-180"
              )}
            />
          </button>
          <AnimatePresence>
            {encountersOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="mt-4">
                  <EncounterSection
                    obtainMethods={obtainMethods}
                    selectedGen={selectedGen}
                    encounters={encounters}
                    locale={locale}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ===== Glass container 3: Moves ===== */}
      {rawMoves.length > 0 && (
        <motion.div
          className="mt-6 rounded-2xl border border-border/30 bg-muted/30 p-4 backdrop-blur-md sm:p-6"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <button
            onClick={() => setMovesOpen(!movesOpen)}
            className="flex w-full items-center gap-2 text-left"
          >
            <h2 className="text-lg font-bold">{translations.moves}</h2>
            <ChevronDown
              className={cn(
                "ml-auto size-5 transition-transform",
                movesOpen && "rotate-180"
              )}
            />
          </button>
          <AnimatePresence>
            {movesOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="mt-4">
                  <MovesSection
                    moves={rawMoves}
                    methodLabels={methodLabels}
                    locale={locale}
                    selectedGen={selectedGen}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
