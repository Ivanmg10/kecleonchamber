import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getMessages, getTranslations } from "next-intl/server"
import {
  getPokemonBundle,
  getEvolutionChainById,
  getLocaleName,
  getFlavorText,
  getGenus,
  extractEvolutionChainId,
  parseEvolutionChain,
  extractMoves,
  getAbilityEsName,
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
  const bundle = await getPokemonBundle(slug)
  if (!bundle) return { title: t("notFound") }

  const name = getLocaleName(bundle.species.names, locale)
  return {
    title: name,
    description: getFlavorText(bundle.species.flavor_text_entries, locale),
  }
}

export default async function PokemonPage({
  params,
}: {
  params: Promise<PageParams>
}) {
  const { locale, slug, gen: genStr } = await params
  const selectedGen = parseInt(genStr)

  // Slug puede ser species ("deoxys") o forma ("deoxys-normal"); el bundle
  // resuelve ambos sin 404 (los primeros 721 ids mezlan formas y species).
  const bundle = await getPokemonBundle(slug)
  if (!bundle) {
    notFound()
  }
  const { pokemon, species } = bundle

  const chainUrl = species.evolution_chain?.url
  const chainId = chainUrl ? extractEvolutionChainId(chainUrl) : null
  const [evolutionChain, encountersRaw] = await Promise.all([
    chainId ? getEvolutionChainById(chainId) : null,
    getEncounters(pokemon.location_area_encounters),
  ])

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

  const backSpriteUrl =
    pokemon.sprites.other?.showdown?.back_default ??
    pokemon.sprites.back_default ??
    ""
  const backShinySpriteUrl = pokemon.sprites.other?.showdown?.back_shiny ?? ""
  const backFemaleSpriteUrl = pokemon.sprites.other?.showdown?.back_female ?? ""
  const backFemaleShinySpriteUrl = pokemon.sprites.other?.showdown?.back_shiny_female ?? ""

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

  const abilities = await Promise.all(pokemon.abilities.map(async (a) => ({
    name: a.ability.name,
    nameEs: await getAbilityEsName(a.ability.name),
    isHidden: a.is_hidden,
  })))

  const evolutionStages = evolutionChain
    ? parseEvolutionChain(evolutionChain)
    : []

  // availableGens necesita TODAS las versiones (transfer logico entre gens);
  // la lista de movimientos visible se extrae SOLO con la gen activa (C3:
  // nivel/metodo de ESA generacion, no el min historico / ultimo global).
  const rawMovesForScope = extractMoves(pokemon)
  const encounters = encountersRaw

  const flavorTextEntries = species.flavor_text_entries.map((e) => ({
    flavor_text: e.flavor_text,
    version: { name: e.version.name },
  }))

  const availableGens: number[] = []
  const seenGens = new Set<number>()
  for (const m of rawMovesForScope) {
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

  // Lista visible: nivel/metodo de la generacion activa (C3)
  const rawMoves = extractMoves(pokemon, selectedGen)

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
    eggGroup: t("eggGroup"),
    growthRate: t("growthRate"),
    generation: t("generation"),
    catchRate: t("catchRate"),
    gender: t("gender"),
  }

  const obtMessages = await getMessages({ locale })
  const obt = (obtMessages as { obtain: Record<string, string> }).obtain ?? {}
  const obtainTranslations = {
    level: obt.level ?? "Level",
    item: obt.item ?? "Item",
    trade: obt.trade ?? "Trade",
    evolvesFrom: obt.evolvesFrom ?? "Evolves from {name}",
    noTransferGen1_2: obt.noTransferGen1_2 ?? "Not transferable from Gen I-II",
    transferFromGen: obt.transferFromGen ?? "Transfer from {source}",
    transferFromHome: obt.transferFromHome ?? "Transfer from Pokémon HOME",
    tradeFrom: obt.tradeFrom ?? "Trade from {source}",
    noEncounterData: obt.noEncounterData ?? "No encounter data in PokeAPI for this game",
    breedingIncense: obt.breedingIncense ?? "Breed {parent} with incense",
    breedingWith: obt.breedingWith ?? "Breed: with {line}",
    itsEvolution: obt.itsEvolution ?? "its evolution",
  }

  const eggGroupNames = (species.egg_groups ?? []).map((g) => g.name)
  const hatchCounter = (species as { hatch_counter?: number }).hatch_counter ?? null
  const genderRate = (species as { gender_rate?: number }).gender_rate ?? -1
  const growthRate = (species as { growth_rate?: { name: string } }).growth_rate?.name ?? null
  const generationName = (species as { generation?: { name: string } }).generation?.name ?? null
  const captureRate = (species as { capture_rate?: number }).capture_rate ?? null
  const genderName = genderRate === -1
    ? "genderless"
    : genderRate === 0
    ? "male-only"
    : genderRate === 8
    ? "female-only"
    : "mixed"

  const obtainMethods = computeObtainMethods({
    pokemon,
    species,
    evolutionStages,
    selectedGen,
    availableGens,
    encounters,
    eggGroups: eggGroupNames,
    hatchCounter,
    genderRate,
    genderName,
  }, obtainTranslations)

  const specialNotes = (await import("@/data/encounter-notes.json")).default as Record<string, Record<string, string>>
  const pokemonNotes = specialNotes[slug] ?? {}
  for (const [game, note] of Object.entries(pokemonNotes)) {
    obtainMethods.giftDescriptions[game] = note
  }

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
      backSpriteUrl={backSpriteUrl}
      backShinySpriteUrl={backShinySpriteUrl}
      backFemaleSpriteUrl={backFemaleSpriteUrl}
      backFemaleShinySpriteUrl={backFemaleShinySpriteUrl}
      pokemonId={pokemon.id}
      stats={stats}
      totalStats={totalStats}
      heightM={heightM}
      weightKg={weightKg}
      baseExp={baseExp}
      captureRate={captureRate}
      abilities={abilities}
      evolutionStages={evolutionStages}
      rawMoves={rawMoves}
      encounters={encounters}
      obtainMethods={obtainMethods}
      selectedGen={selectedGen}
      translations={translations}
      methodLabels={METHOD_LABELS}
      growthRate={growthRate}
      generationName={generationName}
      genderRate={genderRate}
      genderName={genderName}
      eggGroupNames={eggGroupNames}
    />
  )
}
