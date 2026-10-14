import type { Pokemon as PokeAPIPokemon, PokemonSpecies } from "pokedex-promise-v2"
import type { EvolutionStage } from "./api/pokeapi"
import { VERSION_GEN, GEN_ALL_GAMES } from "./generations"

export function formatLocation(raw: string): string {
  const name = raw
    .replace(/-area$/, "")
    .replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea)-/, "")
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
  return name
}

export interface ObtainMethods {
  evolution: string | null
  breeding: string | null
  transfer: string | null
  locations: { method: string; areas: string[]; details: { area: string; minLevel: number; maxLevel: number; chance: number }[] }[]
  giftDescriptions: Record<string, string>
  gameNotes: { game: string; note: string }[]
  eggGroups: string[]
  hatchCounter: number | null
  genderRate: number
  genderName: string
}

export const ENCOUNTER_METHODS: Record<string, { es: string; en: string }> = {
  walk: { es: "A pie", en: "Walking" },
  "old-rod": { es: "Caña vieja", en: "Old Rod" },
  "good-rod": { es: "Caña buena", en: "Good Rod" },
  "super-rod": { es: "Supercaña", en: "Super Rod" },
  surf: { es: "Surf", en: "Surf" },
  "rock-smash": { es: "Golpe roca", en: "Rock Smash" },
  headbutt: { es: "Golpe cabeza", en: "Headbutt" },
  gift: { es: "Regalo", en: "Gift" },
  "only-one": { es: "Único", en: "Only one" },
  "sos-calling": { es: "Llamada SOS", en: "SOS Calling" },
  "tall-grass": { es: "Hierba alta", en: "Tall grass" },
  "dark-grass": { es: "Hierba oscura", en: "Dark grass" },
  "yellow-flowers": { es: "Flores amarillas", en: "Yellow flowers" },
  "purple-flowers": { es: "Flores moradas", en: "Purple flowers" },
  "red-flowers": { es: "Flores rojas", en: "Red flowers" },
  "rough-terrain": { es: "Terreno escarpado", en: "Rough terrain" },
}

interface ObtainTranslations {
  level: string
  item: string
  trade: string
  evolvesFrom: string
  noTransferGen1_2: string
  transferFromGen: string
  transferFromHome: string
  tradeFrom: string
  noEncounterData: string
  breedingIncense: string
  breedingWith: string
  itsEvolution: string
}

function formatEvoMethod(
  fromName: string,
  details: { minLevel: number | null; trigger: string | null; item: string | null },
  t: ObtainTranslations
): string {
  const parts: string[] = []
  const cap = fromName.charAt(0).toUpperCase() + fromName.slice(1)

  if (details.minLevel != null) parts.push(`${t.level} ${details.minLevel}`)
  if (details.trigger === "trade") parts.push(t.trade)
  else if (details.trigger === "use-item") {
    if (details.item) parts.push(details.item.replace(/-/g, " "))
    else parts.push(t.item)
  } else if (details.trigger && details.trigger !== "level-up") {
    parts.push(details.trigger.replace(/-/g, " "))
  }
  if (details.item && details.trigger !== "use-item") parts.push(details.item.replace(/-/g, " "))

  const method = parts.length > 0 ? ` (${parts.join(" · ")})` : ""
  return t.evolvesFrom.replace("{name}", cap) + method
}

function findOwnStage(
  stages: EvolutionStage[][],
  pokemonName: string
): { depth: number; pokemon: EvolutionStage } | null {
  for (let d = 0; d < stages.length; d++) {
    for (const p of stages[d]) {
      if (p.name === pokemonName) return { depth: d, pokemon: p }
    }
  }
  return null
}

function getTransferMethod(
  selectedGen: number,
  availableGens: number[],
  t: ObtainTranslations
): string | null {
  const prevGens = availableGens.filter((g) => g < selectedGen)
  if (prevGens.length === 0) return null

  const from = Math.max(...prevGens)
  if (selectedGen <= 2) return null
  if (selectedGen === 3) {
    return t.noTransferGen1_2
  }
  if (selectedGen === 4) {
    return t.transferFromGen.replace("{source}", "Gen III (Pal Park)")
  }
  if (selectedGen === 5) {
    return from === 3
      ? t.transferFromGen.replace("{source}", "Gen III-IV (Poké Transfer)")
      : t.transferFromGen.replace("{source}", "Gen IV (Poké Transfer)")
  }
  if (selectedGen === 6) {
    return t.transferFromGen.replace("{source}", "Gen V (Pokémon Bank)")
  }
  // La wiki no supera Gen VI: nada de HOME/Bank VII+.
  return null
}

export function computeObtainMethods(
  params: {
    pokemon: PokeAPIPokemon
    species: PokemonSpecies
    evolutionStages: EvolutionStage[][]
    selectedGen: number
    availableGens: number[]
    encounters: { game: string; location: string; method: string; minLevel: number; maxLevel: number; chance: number }[]
    eggGroups: string[]
    hatchCounter: number | null
    genderRate: number
    genderName: string
  },
  t: ObtainTranslations
): ObtainMethods {
  const { pokemon, species, evolutionStages, selectedGen, availableGens, encounters } = params

  const name = pokemon.name

  let evolution: string | null = null
  const ownStage = findOwnStage(evolutionStages, name)
  if (ownStage && ownStage.depth > 0) {
    const prevStage = evolutionStages[ownStage.depth - 1]
    // M5: en cadenas ramificadas (Wurmple/Burmy) el padre real es el que
    // registro al parsear el arbol; stages[depth-1][0] podia ser el hermano.
    const parentName = ownStage.pokemon.parent ?? prevStage?.[0]?.name
    if (parentName) {
      const fromName = parentName.replace(/-/g, " ")
      const detail = ownStage.pokemon.details[0]
      if (detail) evolution = formatEvoMethod(fromName, detail, t)
    }
  }

  let breeding: string | null = null
  const eggGroups = (species as PokemonSpecies).egg_groups ?? []
  const isUndiscovered = eggGroups.some((g) => g.name === "no-eggs")
  const isLegendary = (species as PokemonSpecies).is_legendary
  const isMythical = (species as PokemonSpecies).is_mythical
  const isBaby = (species as PokemonSpecies).is_baby

  const lineNames = evolutionStages.flat().map((p) => {
    const n = p.name.replace(/-/g, " ")
    return n.charAt(0).toUpperCase() + n.slice(1)
  })

  if (!isLegendary && !isMythical && !isUndiscovered) {
    if (isBaby) {
      const parentStage = ownStage ? evolutionStages[ownStage.depth + 1]?.[0] : null
      const parentName = parentStage?.name.replace(/-/g, " ") ?? t.itsEvolution
      breeding = t.breedingIncense.replace("{parent}", parentName)
    } else if (!ownStage || ownStage.depth === 0) {
      breeding = t.breedingWith.replace("{line}", lineNames.join(", "))
    }
  }

  const transfer = getTransferMethod(selectedGen, availableGens, t)

  const filtered = encounters.filter((e) => VERSION_GEN[e.game] === selectedGen)
  const seen = new Set<string>()
  const byMethod = new Map<string, { area: string; minLevel: number; maxLevel: number; chance: number }[]>()
  for (const e of filtered) {
    const normalizedMethod = e.method.toLowerCase().replace(/\s+/g, "-")
    const area = formatLocation(e.location)
    const key = `${normalizedMethod}|${area.toLowerCase()}`
    if (!seen.has(key)) {
      seen.add(key)
      if (!byMethod.has(normalizedMethod)) {
        byMethod.set(normalizedMethod, [])
      }
      byMethod.get(normalizedMethod)!.push({
        area,
        minLevel: e.minLevel,
        maxLevel: e.maxLevel,
        chance: e.chance,
      })
    }
  }
  const locations: ObtainMethods["locations"] = []
  for (const [method, details] of byMethod) {
    details.sort((a, b) => a.area.localeCompare(b.area))
    locations.push({ method, areas: details.map((d) => d.area), details })
  }
  locations.sort((a, b) => a.method.localeCompare(b.method))

  const giftDescriptions: Record<string, string> = {}
  for (const e of filtered) {
    const normalizedMethod = e.method.toLowerCase().replace(/\s+/g, "-")
    if (normalizedMethod === "gift" || normalizedMethod === "only-one") {
      const area = formatLocation(e.location)
      const prefix = normalizedMethod === "gift" ? "Regalo" : "Único"
      if (!giftDescriptions[e.game]) {
        giftDescriptions[e.game] = `Recibir como ${prefix.toLowerCase()} en ${area}`
      }
    }
  }

  const gameNotes: { game: string; note: string }[] = []

  // T4.1/A1: los juegos de esta generación sin datos de encuentros en PokeAPI
  // se marcan con un estado honesto en lugar de inventar notas de intercambio/
  // transferencia. Las transferencias reales entre generaciones ya las cubre
  // la caja `transfer` de arriba (getTransferMethod).
  const allGamesThisGen = GEN_ALL_GAMES[selectedGen] ?? []
  const gamesWithEncounters = new Set(filtered.map((e) => e.game))
  const gamesWithoutEncounters = allGamesThisGen.filter((g) => !gamesWithEncounters.has(g))
  for (const game of gamesWithoutEncounters) {
    gameNotes.push({ game, note: t.noEncounterData })
  }

  return { evolution, breeding, transfer, locations, giftDescriptions, gameNotes, eggGroups: params.eggGroups, hatchCounter: params.hatchCounter, genderRate: params.genderRate, genderName: params.genderName }
}
