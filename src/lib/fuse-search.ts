import Fuse, { type IFuseOptions } from "fuse.js"
import type { PokemonSearchEntry } from "@/types/search"
import pokemonData from "@/data/pokemon-search.json"

const fuseOptions: IFuseOptions<PokemonSearchEntry> = {
  keys: [
    { name: "nameEs", weight: 0.5 },
    { name: "nameEn", weight: 0.4 },
    { name: "nationalNumber", weight: 0.1 },
  ],
  threshold: 0.3,
  includeScore: true,
  minMatchCharLength: 1,
}

const data = pokemonData as PokemonSearchEntry[]
const fuseInstance = new Fuse(data, fuseOptions)

export function getFuseInstance(): Fuse<PokemonSearchEntry> {
  return fuseInstance
}

export function searchPokemon(query: string): PokemonSearchEntry[] {
  const trimmed = query.trim()
  if (!trimmed || trimmed.length < 1) return []

  const results = fuseInstance.search(trimmed)
  return results.slice(0, 8).map((r) => r.item)
}
