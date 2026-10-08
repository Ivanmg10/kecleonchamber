// Shared Gen I-VI scope constants for data scripts (source of truth).
// Keep in sync with src/lib/generations.ts (wiki scope). If the scope grows,
// change it HERE and in generations.ts.

export const NATIONAL_MAX = 721

// Version GROUPS (move-learners / machines granularity) within scope.
export const GEN16_GROUPS = new Set([
  "red-blue", "yellow", "gold-silver", "crystal", "ruby-sapphire", "emerald",
  "firered-leafgreen", "diamond-pearl", "platinum", "heartgold-soulsilver",
  "black-white", "black-2-white-2", "x-y", "omega-ruby-alpha-sapphire",
])

// Individual game versions (game_indices granularity) within scope.
export const GEN16_VERSIONS = new Set([
  "red", "blue", "yellow", "gold", "silver", "crystal", "ruby", "sapphire",
  "emerald", "firered", "leafgreen", "diamond", "pearl", "platinum",
  "heartgold", "soulsilver", "black", "white", "black-2", "white-2",
  "x", "y", "omega-ruby", "alpha-sapphire",
])

// Regions of the mainline Gen I-VI games.
export const GEN16_REGIONS = ["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos"]

// location-names entries that are regions or game mechanics exposed as
// "locations" by PokeAPI: noise for a wiki. Dropped by filter-gen6.
export const LOCATION_NOISE = new Set([
  "kanto", "johto", "hoenn", "sinnoh", "unova", "kalos",
  "day-care-couple", "link-trade-arrive", "link-trade-met",
])

// Moves INTRODUCED in Gen VII+. Old species learn modern moves in modern
// games, so the generator must filter by version group; if these appear in
// the datasets there is a leak. (Verified against PokeAPI generation: e.g.
// trump-card is Gen IV and must NOT be in this list.)
export const POST_VI_MOVE_PROBES = [
  "gear-up", "terra-blast", "tera-blast", "solar-blade", "psychic-fangs",
  "darkest-lariat", "first-impression", "doodle", "burning-jealousy",
  "laser-focus", "clanging-box", "gigantic-hammer", "wicked-blow",
  "surging-strike", "rage-fist",
]

// Parens in Bulbapedia-derived connection slugs carry region disambiguation.
const PAREN_REGION_ALIAS: Record<string, string> = {
  hoenn: "hoenn",
  "black-and-white": "unova",
  "black-2-and-white-2": "unova",
  kanto: "kanto",
  johto: "johto",
  sinnoh: "sinnoh",
  unova: "unova",
  kalos: "kalos",
}

function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

function cleanSlug(s: string): string {
  return stripAccents(s.toLowerCase())
    .replace(/&#39;|&apos;|'/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

/**
 * Normalize a scraped Bulbapedia-style connection slug to a known location
 * slug, or null when no known target exists. Null means DROP the link: a
 * link to a nonexistent location is worse than no link (policy: never
 * invent, never 404).
 */
export function normalizeConnectionSlug(raw: string, known: Set<string>): string | null {
  const base = cleanSlug(raw)
  const candidates = new Set<string>([
    base,
    base.replace(/^mt\.-/, "mt-"),
    base.replace(/^mt-/, "mt-"),
    base.replace(/^mount-/, "mt-"),
  ])
  // "one-island-(town)" -> "one-island"; "victory-road-(hoenn)" -> "hoenn-victory-road"
  const paren = raw.match(/\(([^)]+)\)/)
  if (paren) {
    const stripped = cleanSlug(raw.replace(/\s*\([^)]+\)\s*/, ""))
    candidates.add(stripped)
    const key = paren[1].toLowerCase().replace(/\s+/g, "-")
    const region = PAREN_REGION_ALIAS[key]
    if (region) {
      candidates.add(`${region}-${stripped}`)
      // victory-road style: base already contains the region word
      candidates.add(stripped.replace(new RegExp(`-?${region}$`), "").length ? `${region}-${stripped.replace(new RegExp(`-?\\(?${region}\\)?`), "").replace(/-+$/, "")}` : stripped)
    }
  }
  // kanto routes 19-21 are "kanto-sea-route-N"
  const kr = base.match(/^(kanto|johto|hoenn|sinnoh|unova|kalos)-route-(19|20|21)$/)
  if (kr) candidates.add(`${kr[1]}-sea-route-${kr[2]}`)

  for (const c of candidates) if (known.has(c)) return c
  return null
}
