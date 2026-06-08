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

function romanNum(n: number): string {
  const r = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"]
  return r[n] ?? String(n)
}

export interface ObtainMethods {
  evolution: string | null
  breeding: string | null
  transfer: string | null
  locations: { name: string; method: string }[]
  gameNotes: { game: string; note: string }[]
}

function formatEvoMethod(fromName: string, details: { minLevel: number | null; trigger: string | null; item: string | null }): string {
  const parts: string[] = []
  const cap = fromName.charAt(0).toUpperCase() + fromName.slice(1)

  if (details.minLevel != null) parts.push(`Nivel ${details.minLevel}`)
  if (details.trigger === "trade") parts.push("Intercambio")
  else if (details.trigger === "use-item") {
    if (details.item) parts.push(details.item.replace(/-/g, " "))
    else parts.push("Objeto")
  } else if (details.trigger && details.trigger !== "level-up") {
    parts.push(details.trigger.replace(/-/g, " "))
  }
  if (details.item && details.trigger !== "use-item") parts.push(details.item.replace(/-/g, " "))

  const method = parts.length > 0 ? ` (${parts.join(" · ")})` : ""
  return `Evoluciona de ${cap}${method}`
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
  availableGens: number[]
): string | null {
  const prevGens = availableGens.filter((g) => g < selectedGen)
  if (prevGens.length === 0) return null

  const from = Math.max(...prevGens)
  if (selectedGen <= 2) return null
  if (selectedGen === 3) {
    return "No transferible desde Gen I-II (incompatibilidad de hardware)"
  }
  if (selectedGen === 4) {
    return `Transferir desde Gen III (Pal Park)`
  }
  if (selectedGen === 5) {
    return from === 3
      ? "Transferir desde Gen III-IV (Poké Transfer)"
      : "Transferir desde Gen IV (Poké Transfer)"
  }
  if (selectedGen === 6) {
    return "Transferir desde Gen V (Pokémon Bank)"
  }
  if (selectedGen === 7) {
    return "Transferir desde Gen VI (Pokémon Bank)"
  }
  if (selectedGen >= 8) {
    return "Transferir desde Pokémon HOME"
  }
  return null
}

export function computeObtainMethods(params: {
  pokemon: PokeAPIPokemon
  species: PokemonSpecies
  evolutionStages: EvolutionStage[][]
  selectedGen: number
  availableGens: number[]
  encounters: { game: string; location: string; method: string }[]
}): ObtainMethods {
  const { pokemon, species, evolutionStages, selectedGen, availableGens, encounters } = params

  const name = pokemon.name

  // 1. Evolution
  let evolution: string | null = null
  const ownStage = findOwnStage(evolutionStages, name)
  if (ownStage && ownStage.depth > 0) {
    const prevStage = evolutionStages[ownStage.depth - 1]
    if (prevStage && prevStage.length > 0) {
      const fromName = prevStage[0].name.replace(/-/g, " ")
      const detail = ownStage.pokemon.details[0]
      if (detail) evolution = formatEvoMethod(fromName, detail)
    }
  }

  // 2. Breeding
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
      const parentName = parentStage?.name.replace(/-/g, " ") ?? "su evolución"
      breeding = `Cría: criar ${parentName} con incienso`
    } else if (!ownStage || ownStage.depth === 0) {
      breeding = `Cría: con ${lineNames.join(", ")}`
    }
  }

  // 3. Transfer
  const transfer = getTransferMethod(selectedGen, availableGens)

  // 4. Locations + per-game notes
  const filtered = encounters.filter((e) => VERSION_GEN[e.game] === selectedGen)
  const seen = new Set<string>()
  const locations: { name: string; method: string }[] = []
  for (const e of filtered) {
    const key = formatLocation(e.location).toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      locations.push({ name: formatLocation(e.location), method: e.method })
    }
  }
  locations.sort((a, b) => a.name.localeCompare(b.name))

  const gameNotes: { game: string; note: string }[] = []

  const allGamesThisGen = GEN_ALL_GAMES[selectedGen] ?? []
  const gamesWithEncounters = new Set(filtered.map((e) => e.game))
  const gamesWithoutEncounters = allGamesThisGen.filter((g) => !gamesWithEncounters.has(g))

  if (gamesWithoutEncounters.length > 0) {
    const prevGen = availableGens.filter((g) => g < selectedGen).pop()

    for (const game of gamesWithoutEncounters) {
      if (gamesWithEncounters.size > 0) {
        const sourceNames = Array.from(gamesWithEncounters)
          .map((g) => g.replace(/-/g, " "))
          .map((g) => g.charAt(0).toUpperCase() + g.slice(1))
        gameNotes.push({
          game,
          note: `Intercambiar desde ${sourceNames.join(", ")}`,
        })
      } else if (prevGen != null) {
        gameNotes.push({ game, note: `Transferir desde Gen ${romanNum(prevGen)}` })
      }
    }
  }

  return { evolution, breeding, transfer, locations, gameNotes }
}
