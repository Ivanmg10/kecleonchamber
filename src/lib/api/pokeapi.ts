import Pokedex from "pokedex-promise-v2"
import { unstable_cache } from "next/cache"

const P = new Pokedex()

async function fetchPokemonByName(name: string) {
  return await P.getPokemonByName(name)
}

const cachedPokemonByName = unstable_cache(
  fetchPokemonByName,
  ["pkmn-by-name"],
  { revalidate: 7200 }
)

export async function getPokemonByName(name: string) {
  try {
    return await cachedPokemonByName(name)
  } catch {
    return null
  }
}

async function fetchPokemonSpeciesByName(name: string) {
  return await P.getPokemonSpeciesByName(name)
}

const cachedPokemonSpeciesByName = unstable_cache(
  fetchPokemonSpeciesByName,
  ["pkmn-species"],
  { revalidate: 7200 }
)

export async function getPokemonSpeciesByName(name: string) {
  try {
    return await cachedPokemonSpeciesByName(name)
  } catch {
    return null
  }
}

async function fetchEvolutionChainById(id: number) {
  return await P.getEvolutionChainById(id)
}

const cachedEvolutionChainById = unstable_cache(
  fetchEvolutionChainById,
  ["pkmn-evo-chain"],
  { revalidate: 7200 }
)

export async function getEvolutionChainById(id: number) {
  try {
    return await cachedEvolutionChainById(id)
  } catch {
    return null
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

async function fetchEncounters(url: string): Promise<EncounterEntry[]> {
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
}

const cachedEncounters = unstable_cache(
  fetchEncounters,
  ["pkmn-encounters"],
  { revalidate: 7200 }
)

export async function getEncounters(url: string): Promise<EncounterEntry[]> {
  try {
    return await cachedEncounters(url)
  } catch {
    return []
  }
}

export interface PokedexEntry {
  entryNumber: number
  slug: string
}

async function fetchPokedexByName(name: string): Promise<PokedexEntry[]> {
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
}

const cachedPokedexByName = unstable_cache(
  fetchPokedexByName,
  ["pkmn-pokedex"],
  { revalidate: 7200 }
)

export async function getPokedexByName(name: string): Promise<PokedexEntry[]> {
  try {
    return await cachedPokedexByName(name)
  } catch {
    return []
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

let _locationNamesCache: Record<string, { es: string; en: string }> | null = null

export function getLocationNames(): Record<string, { es: string; en: string }> {
  if (_locationNamesCache) return _locationNamesCache
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    _locationNamesCache = require(`../../data/location-names.json`)
  } catch {
    _locationNamesCache = {}
  }
  return _locationNamesCache ?? {}
}

export function getLocationSpanishName(slug: string, locale = "es"): string {
  const names = getLocationNames()
  const entry = names[slug]
  if (!entry) {
    // Fallback: beautify the slug
    return slug
      .replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui)-/, "")
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  }
  return locale === "es" ? entry.es : entry.en
}

export function getLocationEnglishName(slug: string): string {
  const names = getLocationNames()
  return names[slug]?.en ?? getLocationSpanishName(slug, "en")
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

const cachedRegionByName = unstable_cache(
  fetchRegionByName,
  ["region-by-name"],
  { revalidate: 7200 }
)

export async function getRegionByName(name: string): Promise<RegionData | null> {
  try {
    return await cachedRegionByName(name)
  } catch {
    return null
  }
}

async function fetchAllRegions(): Promise<RegionData[]> {
  const list = await P.getRegionsList({ limit: 50, offset: 0 })
  const results = await Promise.all(
    list.results.map((r) => getRegionByName(r.name))
  )
  return results.filter((r): r is RegionData => r !== null)
}

const cachedAllRegions = unstable_cache(
  fetchAllRegions,
  ["all-regions"],
  { revalidate: 7200 }
)

export async function getAllRegions(): Promise<RegionData[]> {
  try {
    return await cachedAllRegions()
  } catch {
    return []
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

const cachedLocationByName = unstable_cache(
  fetchLocationByName,
  ["location-by-name"],
  { revalidate: 7200 }
)

export async function getLocationByName(name: string): Promise<LocationData | null> {
  try {
    return await cachedLocationByName(name)
  } catch {
    return null
  }
}

async function fetchAllLocations(): Promise<{ name: string; slug: string }[]> {
  const list = await P.getLocationsList({ limit: 2000, offset: 0 })
  return list.results.map((r) => ({ name: r.name, slug: r.name }))
}

const cachedAllLocations = unstable_cache(
  fetchAllLocations,
  ["all-locations"],
  { revalidate: 7200 }
)

export async function getAllLocations(): Promise<{ name: string; slug: string }[]> {
  try {
    return await cachedAllLocations()
  } catch {
    return []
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

const cachedLocationAreaByName = unstable_cache(
  fetchLocationAreaByName,
  ["location-area-by-name"],
  { revalidate: 7200 }
)

export async function getLocationAreaByName(name: string): Promise<LocationAreaData | null> {
  try {
    return await cachedLocationAreaByName(name)
  } catch {
    return null
  }
}

export function getLocationGen(mainGenerationName: string): number {
  const match = mainGenerationName.match(/generation-([ivxlcdm]+)/i)
  if (!match) return 0
  const roman = match[1].toLowerCase()
  const map: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 }
  return map[roman] ?? 0
}

export function categorizeLocation(slug: string): string {
  const lower = slug.toLowerCase()
  if (lower.includes("city")) return "city"
  if (lower.includes("town")) return "town"
  if (lower.includes("route")) return "route"
  if (lower.includes("cave") || lower.includes("cavern")) return "cave"
  if (lower.includes("forest") || lower.includes("woods")) return "forest"
  if (lower.includes("tower")) return "tower"
  if (lower.includes("island") || lower.includes("isle")) return "island"
  if (lower.includes("mountain") || lower.includes("mt-")) return "mountain"
  if (lower.includes("sea") || lower.includes("water") || lower.includes("lake") || lower.includes("ocean")) return "water"
  if (lower.includes("river")) return "river"
  if (lower.includes("desert")) return "desert"
  if (lower.includes("safari")) return "safari"
  if (lower.includes("path") || lower.includes("trail")) return "path"
  if (lower.includes("chamber")) return "chamber"
  if (lower.includes("power-plant")) return "power-plant"
  if (lower.includes("victory-road")) return "victory-road"
  if (lower.includes("gate")) return "gate"
  if (lower.includes("tunnel") || lower.includes("underground")) return "tunnel"
  if (lower.includes("meadow")) return "meadow"
  if (lower.includes("marsh") || lower.includes("swamp")) return "marsh"
  if (lower.includes("ruins")) return "ruins"
  if (lower.includes("temple")) return "temple"
  if (lower.includes("garden")) return "garden"
  if (lower.includes("mansion") || lower.includes("chateau")) return "mansion"
  if (lower.includes("factory") || lower.includes("plant") || lower.includes("ironworks")) return "factory"
  if (lower.includes("ranch")) return "ranch"
  if (lower.includes("volcano")) return "volcano"
  if (lower.includes("jungle")) return "jungle"
  if (lower.includes("altar")) return "altar"
  if (lower.includes("canyon")) return "canyon"
  if (lower.includes("spring")) return "spring"
  if (lower.includes("falls")) return "falls"
  if (lower.includes("league") || lower.includes("elite")) return "league"
  if (lower.includes("pokecenter") || lower.includes("pokemon-center")) return "pokecenter"
  if (lower.includes("pokemart") || lower.includes("mart")) return "mart"
  if (lower.includes("mine")) return "mine"
  if (lower.includes("arena")) return "arena"
  if (lower.includes("bay")) return "bay"
  if (lower.includes("beach") || lower.includes("coast")) return "beach"
  if (lower.includes("park")) return "park"
  if (lower.includes("building")) return "building"
  if (lower.includes("laboratory") || lower.includes("lab")) return "lab"
  if (lower.includes("farm")) return "farm"
  if (lower.includes("plain") || lower.includes("field")) return "plain"
  return "other"
}

export const LOCATION_CATEGORY_LABELS: Record<string, { es: string; en: string }> = {
  city: { es: "Ciudades", en: "Cities" },
  town: { es: "Pueblos", en: "Towns" },
  route: { es: "Rutas", en: "Routes" },
  cave: { es: "Cuevas", en: "Caves" },
  forest: { es: "Bosques", en: "Forests" },
  tower: { es: "Torres", en: "Towers" },
  island: { es: "Islas", en: "Islands" },
  mountain: { es: "Montañas", en: "Mountains" },
  water: { es: "Agua", en: "Water" },
  river: { es: "Ríos", en: "Rivers" },
  desert: { es: "Desiertos", en: "Deserts" },
  safari: { es: "Zona Safari", en: "Safari Zone" },
  path: { es: "Senderos", en: "Paths" },
  chamber: { es: "Cámaras", en: "Chambers" },
  "power-plant": { es: "Centrales", en: "Power Plants" },
  "victory-road": { es: "Calle Victoria", en: "Victory Road" },
  gate: { es: "Puertas", en: "Gates" },
  tunnel: { es: "Túneles", en: "Tunnels" },
  meadow: { es: "Praderas", en: "Meadows" },
  marsh: { es: "Pantanos", en: "Marshes" },
  ruins: { es: "Ruinas", en: "Ruins" },
  temple: { es: "Templos", en: "Temples" },
  garden: { es: "Jardines", en: "Gardens" },
  mansion: { es: "Mansiones", en: "Mansions" },
  factory: { es: "Fábricas", en: "Factories" },
  ranch: { es: "Ranchos", en: "Ranches" },
  volcano: { es: "Volcanes", en: "Volcanoes" },
  jungle: { es: "Junglas", en: "Jungles" },
  altar: { es: "Altares", en: "Altars" },
  canyon: { es: "Cañones", en: "Canyons" },
  spring: { es: "Manantiales", en: "Springs" },
  falls: { es: "Cataratas", en: "Waterfalls" },
  league: { es: "Liga Pokémon", en: "Pokémon League" },
  pokecenter: { es: "Centros Pokémon", en: "Pokémon Centers" },
  mart: { es: "Tiendas", en: "Marts" },
  mine: { es: "Minas", en: "Mines" },
  arena: { es: "Arenas", en: "Arenas" },
  bay: { es: "Bahías", en: "Bays" },
  beach: { es: "Playas", en: "Beaches" },
  park: { es: "Parques", en: "Parks" },
  building: { es: "Edificios", en: "Buildings" },
  lab: { es: "Laboratorios", en: "Laboratories" },
  farm: { es: "Granjas", en: "Farms" },
  plain: { es: "Llanuras", en: "Plains" },
  other: { es: "Otros", en: "Other" },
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

// ── Bulbapedia details ──

export interface LocationDetails {
  description: string | null
  text: string | null
  image: string | null
  images: Record<string, string>
  connections: { direction: string; name: string; slug: string }[]
  maps: string[]
  hms: string[]
  pageTitle: string | null
}

let _locationDetailsCache: Record<string, LocationDetails> | null = null

export function getLocationDetails(slug: string): LocationDetails | null {
  if (_locationDetailsCache === null) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      _locationDetailsCache = require("../../data/location-details.json")
    } catch {
      _locationDetailsCache = {}
    }
  }
  const details = _locationDetailsCache?.[slug]
  if (!details) return null
  
  // Filter out template/generic connection names
  const validConnections = details.connections.filter(
    (c) => !["Location", "Region", "Route", "City", "Town"].includes(c.name)
  )
  
  return {
    ...details,
    connections: validConnections,
  }
}

export function areaNameToLocationSlug(areaName: string): string | null {
  const slugs = new Map<string, string>()
  // Build reverse lookup from the names dictionary
  const names = getLocationNames()
  for (const [slug, entry] of Object.entries(names)) {
    const key = entry.es.toLowerCase()
    slugs.set(key, slug)
    if (entry.en !== entry.es) {
      slugs.set(entry.en.toLowerCase(), slug)
    }
  }
  
  const key = areaName.toLowerCase()
  // Exact match first
  if (slugs.has(key)) return slugs.get(key) ?? null
  
  // Try removing common suffixes
  const withoutRegion = key.replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry) /, "")
  if (slugs.has(withoutRegion)) return slugs.get(withoutRegion) ?? null
  
  // Reverse the format: "Canalave City" -> "canalave-city"
  const slugified = key.replace(/\s+/g, "-")
  if (slugs.has(slugified)) return slugs.get(slugified) ?? null
  
  // Try stripping region from slug
  for (const [slug] of Object.entries(names)) {
    const stripped = slug.replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/, "")
    if (stripped === slugified) return slug
  }
  
  return null
}

export function resolveLocationUrl(locationName: string, locale: string, gen: number): string | null {
  const slug = areaNameToLocationSlug(locationName)
  if (!slug) return null
  
  // Get the region from the slug
  const regionMatch = slug.match(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/)
  const region = regionMatch ? regionMatch[1] : "kanto" // default to kanto if no prefix
  
  return `/${locale}/${gen}/location/${region}/${slug}`
}

