import Pokedex from "pokedex-promise-v2"
import { ttlCache } from "./ttl-cache"
import locationDetailsJson from "@/data/location-details.json"
import { VERSION_GROUP_GEN } from "@/lib/generations"
import { UpstreamError, isNotFound, statusOf } from "./upstream-error"
import moveDataJson from "@/data/move-data.json"
import {
  getLocationNames,
  getLocationSpanishName,
  getLocationEnglishName,
  type LocationDetails,
} from "@/lib/location-helpers"

const P = new Pokedex()

async function fetchPokemonByName(name: string) {
  return await P.getPokemonByName(name)
}

const cachedPokemonByName = ttlCache("pkmn-by-name", fetchPokemonByName)

export async function getPokemonByName(name: string) {
  try {
    return await cachedPokemonByName(name)
  } catch (err) {
    if (isNotFound(err)) return null
    console.error(`[pokeapi] getPokemonByName("${name}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

async function fetchPokemonSpeciesByName(name: string) {
  return await P.getPokemonSpeciesByName(name)
}

const cachedPokemonSpeciesByName = ttlCache("pkmn-species", fetchPokemonSpeciesByName)

export async function getPokemonSpeciesByName(name: string) {
  try {
    return await cachedPokemonSpeciesByName(name)
  } catch (err) {
    if (isNotFound(err)) return null
    console.error(`[pokeapi] getPokemonSpeciesByName("${name}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

// A Pokemon (form) resource is NOT always addressable by its species slug:
// national-dex #386 is the species "deoxys" but the Pokemon resource is
// "deoxys-normal". Resolving one from the other is required so no dex entry
// 404s. Returns {pokemon, species} regardless of which slug is passed.
export async function getPokemonBundle(slug: string): Promise<{
  pokemon: NonNullable<Awaited<ReturnType<typeof getPokemonByName>>>
  species: NonNullable<Awaited<ReturnType<typeof getPokemonSpeciesByName>>>
} | null> {
  const species = await getPokemonSpeciesByName(slug)
  if (species) {
    const varieties = (species as unknown as {
      varieties?: { is_default: boolean; pokemon: { name: string } }[]
    }).varieties
    const def = varieties?.find((v) => v.is_default) ?? varieties?.[0]
    const pokemon = await getPokemonByName(def?.pokemon.name ?? slug)
    if (pokemon) return { pokemon, species }
  }
  const byForm = await getPokemonByName(slug)
  if (byForm) {
    const sp = await getPokemonSpeciesByName(byForm.species.name)
    if (sp) return { pokemon: byForm, species: sp }
  }
  return null
}

async function fetchEvolutionChainById(id: number) {
  return await P.getEvolutionChainById(id)
}

const cachedEvolutionChainById = ttlCache("pkmn-evo-chain", fetchEvolutionChainById)

export async function getEvolutionChainById(id: number) {
  try {
    return await cachedEvolutionChainById(id)
  } catch (err) {
    if (isNotFound(err)) return null
    console.error(`[pokeapi] getEvolutionChainById(${id}) failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

async function fetchAbilityByName(name: string) {
  return await P.getAbilityByName(name)
}
const cachedAbilityByName = ttlCache("ability-by-name", fetchAbilityByName)

/** Nombre ES de una habilidad (translations comunitarias de PokeAPI).
 *  Fallback honesto: slug original si PokeAPI no trae ES. */
export async function getAbilityEsName(name: string): Promise<string> {
  try {
    const a = await cachedAbilityByName(name)
    const es = (a as unknown as {
      names?: { name: string; language: { name: string } }[]
    }).names?.find((n) => n.language.name === "es")?.name
    return es ?? a.name
  } catch (err) {
    console.error(`[pokeapi] getAbilityEsName("${name}") failed`, err)
    return name
  }
}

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
  /** Species that evolves INTO this stage (null for the root). Needed to
   * name the correct parent in branched chains (Wurmple/Burmy) - M5. */
  parent: string | null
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
    evoDetailsList: EvolutionChainLink["evolution_details"],
    parentName: string | null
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

    stages[depth].push({ name: node.species.name, id, details, parent: parentName })

    for (const ev of node.evolves_to) {
      walk(ev, depth + 1, ev.evolution_details, node.species.name)
    }
  }

  walk(chain.chain, 0, [], null)

  return stages
}

// C2: move metadata served as props instead of bundling move-data.json client-side
const MOVE_DB = moveDataJson as unknown as Record<
  string,
  { type: string; category: string; power: number | null; accuracy: number | null; nameEs: string }
>

interface MoveDbEntry {
  type: string
  category: string
  power: number | null
  accuracy: number | null
  nameEs: string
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

export interface RawMove {
  name: string
  level: number | null
  method: string
  versionGroups: string[]
  /** C2: move metadata embedded server-side so the card does not bundle
   * move-data.json (104KB) in the client. */
  info?: { type: string; category: string; power: number | null; accuracy: number | null; nameEs: string }
}

/**
 * If `gen` is given, ONLY the version groups of that generation contribute:
 * level and method are the ones of that gen (fixes C3: previously level came
 * from the oldest group and method from the newest, so Gen VI cards showed
 * "MT" for level-up moves and vice versa). Without `gen` returns every group.
 */
export function extractMoves(pokemon: PokemonMoves, gen?: number | null): RawMove[] {
  const seen = new Set<string>()
  const moves: RawMove[] = []

  for (const m of pokemon.moves) {
    if (seen.has(m.move.name)) continue

    const details =
      gen == null
        ? m.version_group_details
        : m.version_group_details.filter((d) => VERSION_GROUP_GEN[d.version_group.name] === gen)
    if (details.length === 0) continue
    seen.add(m.move.name)

    const levelUp = details.find((d) => d.move_learn_method.name === "level-up")
    const latest = details.at(-1)
    const versionGroups: string[] = []
    for (const d of details) versionGroups.push(d.version_group.name)

    moves.push({
      name: m.move.name,
      level: levelUp?.level_learned_at ?? null,
      method: latest?.move_learn_method.name ?? "level-up",
      versionGroups: [...new Set(versionGroups)],
      info: MOVE_DB[m.move.name],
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

async function fetchEncounters(url: string): Promise<EncounterEntry[]> {
  const res = await fetch(url)
  if (!res.ok) {
    console.error(`[pokeapi] fetchEncounters got HTTP ${res.status} for ${url}`)
    if (res.status === 404) return []
    throw new UpstreamError(`PokeAPI HTTP ${res.status}`, res.status)
  }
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
}

const cachedEncounters = ttlCache("pkmn-encounters", fetchEncounters)

export async function getEncounters(url: string): Promise<EncounterEntry[]> {
  try {
    return await cachedEncounters(url)
  } catch (err) {
    if (isNotFound(err)) return []
    console.error(`[pokeapi] getEncounters("${url}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

export interface PokedexEntry {
  entryNumber: number
  slug: string
}

async function fetchPokedexByName(name: string): Promise<PokedexEntry[]> {
  const res = await fetch(`https://pokeapi.co/api/v2/pokedex/${name}`)
  if (!res.ok) {
    console.error(`[pokeapi] fetchPokedexByName("${name}") got HTTP ${res.status}`)
    if (res.status === 404) return []
    throw new UpstreamError(`PokeAPI HTTP ${res.status}`, res.status)
  }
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
}

const cachedPokedexByName = ttlCache("pkmn-pokedex", fetchPokedexByName)

export async function getPokedexByName(name: string): Promise<PokedexEntry[]> {
  try {
    return await cachedPokedexByName(name)
  } catch (err) {
    if (isNotFound(err)) return []
    console.error(`[pokeapi] getPokedexByName("${name}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

// ── Location / Region ──

export interface RegionData {
  id: number
  name: string
  slug: string
  names: { es: string; en: string }
  mainGeneration: string
  locations: { name: string; slug: string }[]
  versionGroups: string[]
}

export interface LocationData {
  id: number
  name: string
  slug: string
  names: { es: string; en: string }
  region: { name: string; slug: string } | null
  areas: { name: string; slug: string }[]
  gameIndices: { gameIndex: number; generation: string }[]
}

export interface LocationAreaData {
  id: number
  name: string
  location: { name: string; slug: string }
  encounterMethodRates: {
    method: string
    versions: { version: string; rate: number }[]
  }[]
  pokemonEncounters: {
    pokemon: { name: string; slug: string }
    versions: {
      version: string
      maxChance: number
      details: {
        chance: number
        minLevel: number
        maxLevel: number
        method: string
      }[]
    }[]
  }[]
}

async function fetchRegionByName(name: string): Promise<RegionData | null> {
  const raw = await P.getRegionByName(name)
  if (!raw) return null
  const names = getLocationNames()
  const esName = names[name]?.es ?? raw.names.find((n) => n.language.name === "en")?.name ?? raw.name
  const enName = raw.names.find((n) => n.language.name === "en")?.name ?? raw.name

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.name,
    names: { es: esName, en: enName },
    mainGeneration: raw.main_generation?.name ?? "",
    locations: raw.locations.map((l) => ({ name: l.name, slug: l.name })),
    versionGroups: raw.version_groups?.map((v) => v.name) ?? [],
  }
}

const cachedRegionByName = ttlCache("region-by-name", fetchRegionByName)

export async function getRegionByName(name: string): Promise<RegionData | null> {
  try {
    return await cachedRegionByName(name)
  } catch (err) {
    if (isNotFound(err)) return null
    console.error(`[pokeapi] getRegionByName("${name}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

async function fetchAllRegions(): Promise<RegionData[]> {
  const list = await P.getRegionsList({ limit: 50, offset: 0 })
  const results = await Promise.all(
    list.results.map((r) => getRegionByName(r.name))
  )
  return results.filter((r): r is RegionData => r !== null)
}

const cachedAllRegions = ttlCache("all-regions", fetchAllRegions)

export async function getAllRegions(): Promise<RegionData[]> {
  try {
    return await cachedAllRegions()
  } catch (err) {
    if (isNotFound(err)) return []
    console.error("[pokeapi] getAllRegions failed", err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

async function fetchLocationByName(name: string): Promise<LocationData | null> {
  const raw = await P.getLocationByName(name)
  if (!raw) return null

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.name,
    names: {
      es: getLocationSpanishName(raw.name, "es"),
      en: getLocationEnglishName(raw.name),
    },
    region: raw.region ? { name: raw.region.name, slug: raw.region.name } : null,
    areas: raw.areas.map((a) => ({ name: a.name, slug: a.name })),
    gameIndices: raw.game_indices.map((g) => ({
      gameIndex: g.game_index,
      generation: g.generation.name,
    })),
  }
}

const cachedLocationByName = ttlCache("location-by-name", fetchLocationByName)

export async function getLocationByName(name: string): Promise<LocationData | null> {
  try {
    return await cachedLocationByName(name)
  } catch (err) {
    if (isNotFound(err)) return null
    console.error(`[pokeapi] getLocationByName("${name}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

async function fetchAllLocations(): Promise<{ name: string; slug: string }[]> {
  const list = await P.getLocationsList({ limit: 2000, offset: 0 })
  return list.results.map((r) => ({ name: r.name, slug: r.name }))
}

const cachedAllLocations = ttlCache("all-locations", fetchAllLocations)

export async function getAllLocations(): Promise<{ name: string; slug: string }[]> {
  try {
    return await cachedAllLocations()
  } catch (err) {
    if (isNotFound(err)) return []
    console.error("[pokeapi] getAllLocations failed", err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

async function fetchLocationAreaByName(name: string): Promise<LocationAreaData | null> {
  const raw = await P.getLocationAreaByName(name)
  if (!raw) return null

  return {
    id: raw.id,
    name: raw.name,
    location: {
      name: raw.location.name,
      slug: raw.location.name,
    },
    encounterMethodRates: raw.encounter_method_rates.map((em) => ({
      method: em.encounter_method.name,
      versions: em.version_details.map((vd) => ({
        version: vd.version.name,
        rate: vd.rate,
      })),
    })),
    pokemonEncounters: raw.pokemon_encounters.map((pe) => ({
      pokemon: { name: pe.pokemon.name, slug: pe.pokemon.name },
      versions: pe.version_details.map((vd) => ({
        version: vd.version.name,
        maxChance: vd.max_chance,
        details: vd.encounter_details.map((ed) => ({
          chance: ed.chance,
          minLevel: ed.min_level,
          maxLevel: ed.max_level,
          method: ed.method.name,
        })),
      })),
    })),
  }
}

const cachedLocationAreaByName = ttlCache("location-area-by-name", fetchLocationAreaByName)

export async function getLocationAreaByName(name: string): Promise<LocationAreaData | null> {
  try {
    return await cachedLocationAreaByName(name)
  } catch (err) {
    if (isNotFound(err)) return null
    console.error(`[pokeapi] getLocationAreaByName("${name}") failed`, err)
    throw new UpstreamError((err as Error)?.message ?? "PokeAPI upstream failure", statusOf(err))
  }
}

export const ENCOUNTER_METHOD_LABELS: Record<string, { es: string; en: string }> = {
  walk: { es: "A pie", en: "Walking" },
  "old-rod": { es: "Caña vieja", en: "Old Rod" },
  "good-rod": { es: "Caña buena", en: "Good Rod" },
  "super-rod": { es: "Supercaña", en: "Super Rod" },
  surf: { es: "Surf", en: "Surf" },
  "rock-smash": { es: "Golpe roca", en: "Rock Smash" },
  headbutt: { es: "Golpe cabeza", en: "Headbutt" },
  gift: { es: "Regalo", en: "Gift" },
  "only-one": { es: "Único", en: "Only one" },
  "tall-grass": { es: "Hierba alta", en: "Tall grass" },
  "dark-grass": { es: "Hierba oscura", en: "Dark grass" },
  "yellow-flowers": { es: "Flores amarillas", en: "Yellow flowers" },
  "purple-flowers": { es: "Flores moradas", en: "Purple flowers" },
  "red-flowers": { es: "Flores rojas", en: "Red flowers" },
  "rough-terrain": { es: "Terreno escarpado", en: "Rough terrain" },
  fishing: { es: "Pesca", en: "Fishing" },
}

// ── Bulbapedia details (static seed, server-only) ──
// NOTE: `location-details.json` is 590KB. Keep this here (server-only module)
// so it never enters the client bundle. Server pages may call this and pass the
// result as a prop; client components must receive `details` as props instead.

const allLocationDetails = locationDetailsJson as unknown as Record<string, LocationDetails>

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
}

export function getLocationDetails(slug: string): LocationDetails | null {
  const details = allLocationDetails[slug]
  if (!details) return null

  // Filter out template/generic connection names and decode HTML entities
  const validConnections = (details.connections ?? [])
    .filter(
      (c) =>
        !["Location", "Region", "Route", "City", "Town"].includes(c.name) &&
        c.slug !== "region"
    )
    .map((c) => ({ ...c, name: decodeHtmlEntities(c.name), slug: decodeHtmlEntities(c.slug) }))

  return {
    ...details,
    connections: validConnections,
  }
}

