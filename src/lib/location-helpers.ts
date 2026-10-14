// Pure location helpers, safe to import from BOTH server and client components.
// This module must NOT import `next/cache` or `pokedex-promise-v2`: keeping it
// dependency-free prevents server-only code from leaking into the client bundle.

import locationNamesJson from "@/data/location-names.json"
// ── Types ──

export interface LocationNameEntry {
  es: string
  en: string
  region?: string | null
}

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

const locationNames = locationNamesJson as unknown as Record<string, LocationNameEntry>

// ── Names ──

export function getLocationNames(): Record<string, LocationNameEntry> {
  return locationNames
}

export function getLocationSpanishName(slug: string, locale = "es"): string {
  const entry = locationNames[slug]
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
  return locationNames[slug]?.en ?? getLocationSpanishName(slug, "en")
}

// ── Generation / category ──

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

// ── Slug resolution ──

let _reverseSlugLookup: Map<string, string[]> | null = null

function reverseSlugLookup(): Map<string, string[]> {
  if (_reverseSlugLookup) return _reverseSlugLookup
  const slugs = new Map<string, string[]>()
  const add = (key: string, slug: string) => {
    if (!slugs.has(key)) slugs.set(key, [])
    const arr = slugs.get(key)!
    if (!arr.includes(slug)) arr.push(slug)
  }
  for (const [slug, entry] of Object.entries(locationNames)) {
    add(entry.es.toLowerCase(), slug)
    if (entry.en !== entry.es) {
      add(entry.en.toLowerCase(), slug)
    }
  }
  _reverseSlugLookup = slugs
  return slugs
}

// All location slugs whose ES/EN display name matches the given (possibly
// beautified) area name, using the same fallback ladder as before.
export function areaNameToLocationCandidates(areaName: string): string[] {
  const slugs = reverseSlugLookup()

  const exact = slugs.get(areaName.toLowerCase())
  if (exact && exact.length > 0) return exact

  // Try removing common region prefixes from the NAME
  const withoutRegion = areaName.toLowerCase().replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry) /, "")
  const byRegionless = slugs.get(withoutRegion)
  if (byRegionless && byRegionless.length > 0) return byRegionless

  // Reverse the format: "Canalave City" -> "canalave-city"
  const slugified = areaName.toLowerCase().replace(/\s+/g, "-")
  const bySlug = slugs.get(slugified)
  if (bySlug && bySlug.length > 0) return bySlug

  // Strip the region prefix from the KEY slugs (routes shared by several
  // regions produce several candidates, e.g. "ruta 1" -> kanto/unova/kalos).
  const out: string[] = []
  for (const slug of Object.keys(locationNames)) {
    const stripped = slug.replace(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/, "")
    if (stripped === slugified) out.push(slug)
  }
  return out
}

export function areaNameToLocationSlug(areaName: string): string | null {
  const candidates = areaNameToLocationCandidates(areaName)
  return candidates[0] ?? null
}

// Which region "belongs" to a generation (canonical dex progression I-VI).
const GEN_REGION: Record<number, string> = {
  1: "kanto", 2: "johto", 3: "hoenn", 4: "sinnoh", 5: "unova", 6: "kalos",
}

/** Region for a generation (1-6); null outside the wiki's scope. */
export function regionForGen(gen: number): string | null {
  return GEN_REGION[gen] ?? null
}

export function resolveLocationSlug(locationName: string, gen?: number): string | null {
  const candidates = areaNameToLocationCandidates(locationName)
  if (candidates.length === 0) return null
  if (candidates.length === 1 || gen == null) return candidates[0]
  // Prefer the candidate whose region matches the current generation
  const wanted = GEN_REGION[gen]
  if (wanted) {
    const hit = candidates.find((c) => regionOfSlug(c) === wanted)
    if (hit) return hit
  }
  return candidates[0]
}

// Region of a slug: stored region (authoritative, from PokeAPI) or its prefix.
function regionOfSlug(slug: string): string | null {
  return locationNames[slug]?.region ?? slug.match(/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui|kitakami|blueberry)-/)?.[1] ?? null
}

export function resolveLocationUrl(locationName: string, locale: string, gen: number): string | null {
  const slug = resolveLocationSlug(locationName, gen)
  if (!slug) return null

  // Region: real prefix or stored region; default kanto only as last resort.
  const region = regionOfSlug(slug) ?? "kanto"

  return `/${locale}/${gen}/location/${region}/${slug}`
}
