import Pokedex from "pokedex-promise-v2"
import { unstable_cache } from "next/cache"

const P = new Pokedex()

export const getPokemonByName = unstable_cache(
  async (name: string) => {
    try {
      return await P.getPokemonByName(name)
    } catch {
      return null
    }
  },
  ["pkmn-by-name"],
  { revalidate: 7200 }
)

export const getPokemonSpeciesByName = unstable_cache(
  async (name: string) => {
    try {
      return await P.getPokemonSpeciesByName(name)
    } catch {
      return null
    }
  },
  ["pkmn-species"],
  { revalidate: 7200 }
)

export const getEvolutionChainById = unstable_cache(
  async (id: number) => {
    try {
      return await P.getEvolutionChainById(id)
    } catch {
      return null
    }
  },
  ["pkmn-evo-chain"],
  { revalidate: 7200 }
)

export function extractEvolutionChainId(url: string): number {
  const parts = url.split("/").filter(Boolean)
  return Number(parts.pop())
}

export interface EvolutionDetail {
  minLevel: number | null
  trigger: string | null
  item: string | null
  happiness: number | null
  timeOfDay: string
  knownMove: string | null
  location: string | null
  gender: number | null
  rain: boolean
  beauty: number | null
  affection: number | null
  partySpecies: string | null
  tradeSpecies: string | null
  statsCondition: number | null
}

export interface EvolutionStage {
  name: string
  id: number
  details: EvolutionDetail[]
}
interface EvolutionChainLink {
  species: { name: string; url: string }
  evolves_to: EvolutionChainLink[]
  evolution_details: {
    min_level: number | null
    min_happiness: number | null
    time_of_day: string
    trigger: { name: string } | null
    item: { name: string } | null
    held_item: { name: string } | null
    known_move: { name: string } | null
    known_move_type: { name: string } | null
    location: { name: string } | null
    gender: number | null
    needs_overworld_rain: boolean
    min_beauty: number | null
    min_affection: number | null
    party_species: { name: string } | null
    party_type: { name: string } | null
    trade_species: { name: string } | null
    relative_physical_stats: number | null
    turn_upside_down: boolean
  }[]
}

interface EvolutionChainResponse {
  chain: EvolutionChainLink
}

export function parseEvolutionChain(chain: EvolutionChainResponse): EvolutionStage[][] {
  const stages: EvolutionStage[][] = []

  function walk(
    node: EvolutionChainLink,
    depth: number,
    evoDetailsList: EvolutionChainLink["evolution_details"]
  ) {
    if (!stages[depth]) stages[depth] = []

    const id = Number(node.species.url.split("/").filter(Boolean).pop())

    const details: EvolutionDetail[] = evoDetailsList.map((d) => ({
      minLevel: d.min_level ?? null,
      trigger: d.trigger?.name ?? null,
      item: d.held_item?.name ?? d.item?.name ?? null,
      happiness: d.min_happiness ?? null,
      timeOfDay: d.time_of_day ?? "",
      knownMove: d.known_move?.name ?? d.known_move_type?.name ?? null,
      location: d.location?.name ?? null,
      gender: d.gender ?? null,
      rain: d.needs_overworld_rain ?? false,
      beauty: d.min_beauty ?? null,
      affection: d.min_affection ?? null,
      partySpecies: d.party_species?.name ?? d.party_type?.name ?? null,
      tradeSpecies: d.trade_species?.name ?? null,
      statsCondition: d.relative_physical_stats ?? null,
    }))

    stages[depth].push({ name: node.species.name, id, details })

    for (const ev of node.evolves_to) {
      walk(ev, depth + 1, ev.evolution_details)
    }
  }

  walk(chain.chain, 0, [])

  return stages
}

export interface RawMove {
  name: string
  level: number | null
  method: string
  versionGroups: string[]
}

interface PokemonMoves {
  moves: {
    move: { name: string }
    version_group_details: {
      level_learned_at: number
      move_learn_method: { name: string }
      version_group: { name: string }
    }[]
  }[]
}

export function extractMoves(pokemon: PokemonMoves): RawMove[] {
  const seen = new Set<string>()
  const moves: RawMove[] = []

  for (const m of pokemon.moves) {
    if (seen.has(m.move.name)) continue
    seen.add(m.move.name)

    const versionGroups: string[] = []

    for (const d of m.version_group_details) {
      if (d.version_group) {
        versionGroups.push(d.version_group.name)
      }
    }

    const levelUp = m.version_group_details.find(
      (d) => d.move_learn_method.name === "level-up"
    )
    const latest = m.version_group_details.at(-1)

    moves.push({
      name: m.move.name,
      level: levelUp?.level_learned_at ?? null,
      method: latest?.move_learn_method.name ?? "level-up",
      versionGroups: [...new Set(versionGroups)],
    })
  }

  return moves
}

export function getLocaleName(
  names: { language: { name: string; url: string }; name: string }[],
  locale: string
): string {
  const entry = names.find((n) => n.language.name === locale)
  return entry?.name ?? names[0]?.name ?? ""
}

export function getFlavorText(
  entries: { flavor_text: string; language: { name: string } }[],
  locale: string
): string {
  const texts = entries.filter((e) => e.language.name === locale)
  const text = texts.at(-1)?.flavor_text ?? ""
  return text.replace(/[\f\n\r]/g, " ").replace(/\s+/g, " ").trim()
}

export function getGenus(
  genera: { genus: string; language: { name: string } }[],
  locale: string
): string {
  const entry = genera.find((g) => g.language.name === locale)
  return entry?.genus ?? ""
}

export const STAT_LABELS: Record<string, { es: string; en: string }> = {
  hp: { es: "PS", en: "HP" },
  attack: { es: "Ataque", en: "Attack" },
  defense: { es: "Defensa", en: "Defense" },
  "special-attack": { es: "At. Esp.", en: "Sp. Atk" },
  "special-defense": { es: "Def. Esp.", en: "Sp. Def" },
  speed: { es: "Velocidad", en: "Speed" },
}

export const STAT_COLORS: Record<string, string> = {
  hp: "bg-emerald-500",
  attack: "bg-red-400",
  defense: "bg-amber-400",
  "special-attack": "bg-sky-400",
  "special-defense": "bg-indigo-400",
  speed: "bg-pink-400",
}

export const METHOD_LABELS: Record<string, { es: string; en: string }> = {
  "level-up": { es: "Por nivel", en: "By Level" },
  machine: { es: "MT / MO", en: "TM / HM" },
  egg: { es: "Movimiento huevo", en: "Egg Move" },
  tutor: { es: "Tutor", en: "Tutor" },
}

export interface EncounterEntry {
  game: string
  location: string
  method: string
  minLevel: number
  maxLevel: number
  chance: number
}

export const getEncounters = unstable_cache(
  async (url: string): Promise<EncounterEntry[]> => {
  try {
    const res = await fetch(url)
    if (!res.ok) return []
    const data = await res.json() as {
      location_area: { name: string }
      version_details: {
        version: { name: string }
        max_chance: number
        encounter_details: {
          min_level: number
          max_level: number
          chance: number
          method: { name: string }
        }[]
      }[]
    }[]
    const entries: EncounterEntry[] = []
    for (const area of data) {
      for (const vd of area.version_details) {
        for (const enc of vd.encounter_details) {
          entries.push({
            game: vd.version.name,
            location: area.location_area.name,
            method: enc.method.name.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
            minLevel: enc.min_level,
            maxLevel: enc.max_level,
            chance: enc.chance,
          })
        }
      }
    }
    return entries
  } catch {
    return []
  }
},
  ["pkmn-encounters"],
  { revalidate: 7200 }
)

export interface PokedexEntry {
  entryNumber: number
  slug: string
}

export const getPokedexByName = unstable_cache(
  async (name: string): Promise<PokedexEntry[]> => {
  try {
    const res = await fetch(`https://pokeapi.co/api/v2/pokedex/${name}`)
    if (!res.ok) return []
    const data = await res.json() as {
      pokemon_entries: {
        entry_number: number
        pokemon_species: { name: string; url: string }
      }[]
    }
    return data.pokemon_entries.map((e) => ({
      entryNumber: e.entry_number,
      slug: e.pokemon_species.name,
    })).sort((a, b) => a.entryNumber - b.entryNumber)
  } catch {
    return []
  }
},
  ["pkmn-pokedex"],
  { revalidate: 7200 }
)

