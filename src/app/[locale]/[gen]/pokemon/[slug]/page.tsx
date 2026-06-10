import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import {
  getPokemonByName,
  getPokemonSpeciesByName,
  getEvolutionChainById,
  getLocaleName,
  getFlavorText,
  getGenus,
  extractEvolutionChainId,
  parseEvolutionChain,
  extractMoves,
  getEncounters,
  STAT_LABELS,
  STAT_COLORS,
  METHOD_LABELS,
} from "@/lib/api/pokeapi"
import { PokemonContent } from "@/components/pokemon/PokemonContent"
import { getGenFromVersionGroup } from "@/lib/generations"
import { computeObtainMethods } from "@/lib/obtain"
import type { ObtainMethods } from "@/lib/obtain"

const MAX_STAT = 255

interface PageParams {
  locale: string
  slug: string
  gen: string
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const t = await getTranslations({ locale, namespace: "pokemon" })
  const species = await getPokemonSpeciesByName(slug)
  if (!species) return { title: t("notFound") }

  const name = getLocaleName(species.names, locale)
  return {
    title: name,
    description: getFlavorText(species.flavor_text_entries, locale),
  }
}

export default async function PokemonPage({
  params,
}: {
  params: Promise<PageParams>
}) {
  const { locale, slug, gen: genStr } = await params
  const selectedGen = parseInt(genStr)

  const [pokemon, species] = await Promise.all([
    getPokemonByName(slug),
    getPokemonSpeciesByName(slug),
  ])

  if (!pokemon || !species) {
    notFound()
  }

  const chainId = extractEvolutionChainId(species.evolution_chain.url)
  const evolutionChain = await getEvolutionChainById(chainId)

  const t = await getTranslations({ locale, namespace: "pokemon" })

  const name = getLocaleName(species.names, locale)
  const genus = getGenus(species.genera, locale)
  const nationalNumber = `#${String(pokemon.id).padStart(3, "0")}`

  const spriteUrl =
    pokemon.sprites.other?.showdown?.front_default ??
    pokemon.sprites.other?.home?.front_default ??
    pokemon.sprites.other?.["official-artwork"]?.front_default ??
    pokemon.sprites.front_default ??
    ""

  const shinySpriteUrl = pokemon.sprites.other?.showdown?.front_shiny ?? ""
  const femaleSpriteUrl = pokemon.sprites.other?.showdown?.front_female ?? ""
  const femaleShinySpriteUrl = pokemon.sprites.other?.showdown?.front_shiny_female ?? ""

  const types = pokemon.types.map((t) => t.type.name)

  const stats = pokemon.stats.map((s) => ({
    name: s.stat.name,
    value: s.base_stat,
    label: STAT_LABELS[s.stat.name]?.[locale as "es" | "en"] ?? s.stat.name,
    color: STAT_COLORS[s.stat.name] ?? "bg-muted-foreground",
    percent: `${Math.min((s.base_stat / MAX_STAT) * 100, 100)}%`,
  }))

  const totalStats = stats.reduce((acc, s) => acc + s.value, 0)

  const heightM = (pokemon.height / 10).toFixed(1)
  const weightKg = (pokemon.weight / 10).toFixed(1)
  const baseExp = pokemon.base_experience

  const abilities = pokemon.abilities.map((a) => ({
    name: a.ability.name,
    isHidden: a.is_hidden,
  }))

  const evolutionStages = evolutionChain
    ? parseEvolutionChain(evolutionChain)
    : []

  const rawMoves = extractMoves(pokemon)
  const encounters = await getEncounters(pokemon.location_area_encounters)

  const flavorTextEntries = species.flavor_text_entries.map((e) => ({
    flavor_text: e.flavor_text,
    version: { name: e.version.name },
  }))

  const availableGens: number[] = []
  const seenGens = new Set<number>()
  for (const m of rawMoves) {
    for (const vg of m.versionGroups) {
      const g = getGenFromVersionGroup(vg)
      if (g != null && !seenGens.has(g)) {
        seenGens.add(g)
        availableGens.push(g)
      }
    }
  }
  for (const e of species.flavor_text_entries) {
    const g = getGenFromVersionGroup(e.version.name)
    if (g != null && !seenGens.has(g)) {
      seenGens.add(g)
      availableGens.push(g)
    }
  }
  availableGens.sort((a, b) => a - b)

  const simpleEncounters = encounters.map((e) => ({
    game: e.game,
    location: e.location,
    method: e.method,
  }))

  const translations: Record<string, string> = {
    backToHome: t("backToHome"),
    abilities: t("abilities"),
    hidden: t("hidden"),
    evolution: t("evolution"),
    stats: t("stats"),
    info: t("info"),
    height: t("height"),
    weight: t("weight"),
    baseExp: t("baseExp"),
    moves: t("moves"),
    encounters: t("encounters"),
  }

  const obtT = await getTranslations({ locale, namespace: "obtain" })
  const obtainTranslations = {
    level: obtT("level"),
    item: obtT("item"),
    trade: obtT("trade"),
    evolvesFrom: obtT("evolvesFrom"),
    noTransferGen1_2: obtT("noTransferGen1_2"),
    transferFromGen: obtT("transferFromGen"),
    transferFromHome: obtT("transferFromHome"),
    tradeFrom: obtT("tradeFrom"),
    breedingIncense: obtT("breedingIncense"),
    breedingWith: obtT("breedingWith"),
    itsEvolution: obtT("itsEvolution"),
  }

  const obtainMethods = computeObtainMethods({
    pokemon,
    species,
    evolutionStages,
    selectedGen,
    availableGens,
    encounters: simpleEncounters,
  }, obtainTranslations)

  return (
    <PokemonContent
      locale={locale}
      name={name}
      nationalNumber={nationalNumber}
      genus={genus}
      types={types}
      flavorTextEntries={flavorTextEntries}
      spriteUrl={spriteUrl}
      shinySpriteUrl={shinySpriteUrl}
      femaleSpriteUrl={femaleSpriteUrl}
      femaleShinySpriteUrl={femaleShinySpriteUrl}
      pokemonId={pokemon.id}
      stats={stats}
      totalStats={totalStats}
      heightM={heightM}
      weightKg={weightKg}
      baseExp={baseExp}
      abilities={abilities}
      evolutionStages={evolutionStages}
      rawMoves={rawMoves}
      encounters={simpleEncounters}
      obtainMethods={obtainMethods}
      selectedGen={selectedGen}
      availableGens={availableGens}
      translations={translations}
      methodLabels={METHOD_LABELS}
    />
  )
}
