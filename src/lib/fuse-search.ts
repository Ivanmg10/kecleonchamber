import Fuse, { type IFuseOptions } from "fuse.js"
import type { PokemonSearchEntry, SpotlightEntry, SpotlightHit } from "@/types/search"
import { getPokemonGen } from "@/lib/generations"
import pokemonData from "@/data/pokemon-search.json"
import spotlightData from "@/data/spotlight-index.json"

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

const extraOptions: IFuseOptions<SpotlightEntry> = {
  keys: [
    { name: "nameEs", weight: 0.55 },
    { name: "nameEn", weight: 0.45 },
  ],
  threshold: 0.34,
  includeScore: true,
  minMatchCharLength: 2,
}

const data = pokemonData as unknown as PokemonSearchEntry[]
const extra = spotlightData as unknown as SpotlightEntry[]
const fuseInstance = new Fuse(data, fuseOptions)
const fuseExtra = new Fuse(extra, extraOptions)

export function getFuseInstance(): Fuse<PokemonSearchEntry> {
  return fuseInstance
}

export function searchPokemon(query: string): PokemonSearchEntry[] {
  const trimmed = query.trim()
  if (!trimmed || trimmed.length < 1) return []

  const results = fuseInstance.search(trimmed)
  return results.slice(0, 8).map((r) => r.item)
}

/**
 * TN.5: busqueda multi-indice del spotlight. Devuelve Pokémon + objetos +
 * movimientos filtrados por generacion (objeto: disponible en esa gen;
 * movimiento: existe en esa gen o anterior). Nada fuera de I-VI.
 */
export function searchSpotlight(query: string, gen: number): SpotlightHit[] {
  const trimmed = query.trim()
  if (!trimmed || trimmed.length < 1) return []

  const hits: SpotlightHit[] = []
  for (const r of fuseInstance.search(trimmed)) {
    if (getPokemonGen(r.item.id) > gen) continue
    hits.push({ kind: "pokemon", data: r.item })
    if (hits.length >= 6) break
  }
  for (const r of fuseExtra.search(trimmed)) {
    const e = r.item
    const ok = e.kind === "item" ? e.gens.includes(gen) : e.firstGen <= gen
    if (!ok) continue
    hits.push(e)
    if (hits.filter((h) => h.kind !== "pokemon").length >= 6) break
  }
  return hits
}
