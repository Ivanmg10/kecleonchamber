#!/usr/bin/env tsx
/**
 * Trims src/data/*.json to the Gen I-VI scope of this wiki.
 * - Species: only national dex 1-721 (per pokemon-search.json).
 * - Locations: only regions kanto/johto/hoenn/sinnoh/unova/kalos. Later-gen
 *   locations WITHOUT a region prefix (e.g. "mount-lanakila") are resolved
 *   through the PokeAPI region resources, so the exclusion is exact.
 * - location-details: connection junk removed, HTML entities decoded, image
 *   keys trimmed to generations 1-6.
 *
 * Run with: npx tsx scripts/filter-gen6.ts
 * Safe to re-run (idempotent). Network needed only for the 4 region lists.
 */
import fs from "fs"
import path from "path"
import { normalizeConnectionSlug, LOCATION_NOISE } from "./lib/scope"

const DATA_DIR = path.join(__dirname, "..", "src", "data")
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), "utf-8"))
const write = (f: string, data: unknown) => fs.writeFileSync(path.join(DATA_DIR, f), JSON.stringify(data, null, 2))

const GEN16_REGION_PREFIXES = ["kanto", "johto", "hoenn", "sinnoh", "unova", "kalos"]
const LATER_REGIONS = ["alola", "galar", "paldea", "hisui"]
const LATER_PREFIXES = ["alola", "galar", "paldea", "hisui", "kitakami", "blueberry", "melemei", "akala", "ula-ula", "poni"]

const GEN16_GAMES = new Set([
  "red", "blue", "yellow", "gold", "silver", "crystal",
  "ruby", "sapphire", "emerald", "firered", "leafgreen", "diamond", "pearl",
  "platinum", "heartgold", "soulsilver", "black", "white", "black-2", "white-2",
  "x", "y", "omega-ruby", "alpha-sapphire",
  // Spin-offs del usuario (región Orre / Wii) — los datos curados llegan en T5.3
  "colosseum", "xd", "battle-revolution",
])

const GENERIC_CONNECTION_NAMES = ["Location", "Region", "Route", "City", "Town"]

// Marcadores de formes INTRODUCIDAS en Gen VII+ (no deben normalizarse hacia
// una especie de Gen I-VI aunque compartan prefijo: "meowth-alola" != "meowth").
const LATER_FORME_MARKERS = new Set([
  "alola", "alolan", "galar", "galarian", "hisui", "hisuian", "paldea", "paldean",
  "totem", "gmax", "gigantamax", "rapid-strike", "blaze-breed", "aqua-brain",
  "noice-face", "low-key", "cosplay", "eternamax",
])

// slug -> especie del 1-721. Las 19 especies cuyo recurso pokemon es una forma
// ("deoxys-normal" id 386) se normalizan a su species ("deoxys") para que
// move-learners/egg-groups queden indexables por los slugs del índice.
function makeResolveSpecies(keep: Set<string>) {
  return (slug: string): string | null => {
    if (keep.has(slug)) return slug
    const segs = slug.split("-")
    for (let i = segs.length - 1; i >= 1; i--) {
      const prefix = segs.slice(0, i).join("-")
      if (keep.has(prefix)) {
        const remainder = segs.slice(i).join("-")
        if (segs.slice(i).some((m) => LATER_FORME_MARKERS.has(m)) || [...LATER_FORME_MARKERS].some((m) => remainder === m || remainder.startsWith(m + "-"))) {
          return null
        }
        return prefix
      }
    }
    return null
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
}

async function regionLocationSlugs(region: string): Promise<string[]> {
  const res = await fetch(`https://pokeapi.co/api/v2/region/${region}`)
  if (!res.ok) throw new Error(`Failed to fetch region "${region}": HTTP ${res.status}`)
  const data = await res.json() as { locations: { name: string }[] }
  return data.locations.map((l) => l.name)
}

async function main() {
  const search = read("pokemon-search.json") as { id: number; slug: string }[]
  const keep = new Set(search.filter((p) => p.id >= 1 && p.id <= 721).map((p) => p.slug))
  const resolveSpecies = makeResolveSpecies(keep)
  console.log(`Dex keep-set: ${keep.size} species (Gen I-VI)`)

  // Later-gen locations WITHOUT a region prefix are excluded via region lists.
  const laterLocs = new Set<string>()
  for (const r of LATER_REGIONS) {
    for (const slug of await regionLocationSlugs(r)) laterLocs.add(slug)
  }
  console.log(`Later-gen location slugs collected: ${laterLocs.size}`)

  const isGen16Location = (slug: string): boolean => {
    const prefix = slug.split("-")[0]
    if (LATER_PREFIXES.includes(prefix)) return false
    if (GEN16_REGION_PREFIXES.includes(prefix)) return true
    return !laterLocs.has(slug) // unprefixed: keep unless known later-gen location
  }

  // ── pokemon-search.json ──
  if (search.length !== keep.size) {
    write("pokemon-search.json", search.filter((p) => keep.has(p.slug)))
    console.log(`pokemon-search.json: ${search.length} -> ${keep.size}`)
  } else {
    console.log("pokemon-search.json: already scoped")
  }

  // ── species-base-form.json ──
  {
    const data = read("species-base-form.json") as Record<string, string>
    const entries: [string, string][] = []
    for (const [k, v] of Object.entries(data)) {
      const rk = resolveSpecies(k)
      const rv = resolveSpecies(v)
      if (rk && rv) entries.push([rk, rv])
    }
    write("species-base-form.json", Object.fromEntries(entries))
    console.log(`species-base-form.json: ${Object.keys(data).length} -> ${entries.length}`)
  }

  // ── egg-groups.json ──
  {
    const data = read("egg-groups.json") as Record<string, string[]>
    const out: Record<string, string[]> = {}
    for (const [group, slugs] of Object.entries(data)) {
      const filtered = [...new Set(slugs.map(resolveSpecies).filter((s): s is string => s !== null))]
      if (filtered.length > 0) out[group] = filtered.sort()
    }
    write("egg-groups.json", out)
    console.log(`egg-groups.json: ${Object.keys(data).length} -> ${Object.keys(out).length} groups`)
  }

  // ── move-learners.json ──
  {
    const data = read("move-learners.json") as Record<
      string,
      { egg?: string[]; "level-up"?: string[]; machine?: string[]; tutor?: string[]; "level-up-details"?: { slug: string; minLevel: number }[] }
    >
    const out: typeof data = {}
    const usedMoves = new Set<string>()
    for (const [move, lists] of Object.entries(data)) {
      // ALWAYS emit the five keys (consumers index them directly); keep the
      // move only if at least one list ends up non-empty.
      const entry: Record<string, unknown> = { egg: [], "level-up": [], "level-up-details": [], machine: [], tutor: [] }
      let any = false
      for (const key of ["egg", "level-up", "machine", "tutor"] as const) {
        const arr = [...new Set((lists[key] ?? []).map(resolveSpecies).filter((s): s is string => s !== null))]
        entry[key] = arr
        if (arr.length > 0) any = true
      }
      const seen = new Map<string, number>()
      for (const d of lists["level-up-details"] ?? []) {
        const sp = resolveSpecies(d.slug)
        if (sp && !seen.has(sp)) seen.set(sp, d.minLevel)
      }
      const details = [...seen.entries()].map(([slug, minLevel]) => ({ slug, minLevel }))
      entry["level-up-details"] = details
      if (details.length > 0) any = true
      if (any) {
        out[move] = entry as (typeof data)[string]
        usedMoves.add(move)
      }
    }
    write("move-learners.json", out)
    console.log(`move-learners.json: ${Object.keys(data).length} -> ${usedMoves.size} moves`)

    // ── move-data.json (only moves referenced by the trimmed learners) ──
    const moveData = read("move-data.json") as Record<string, unknown>
    const keptMoveData = Object.fromEntries(Object.entries(moveData).filter(([m]) => usedMoves.has(m)))
    write("move-data.json", keptMoveData)
    console.log(`move-data.json: ${Object.keys(moveData).length} -> ${Object.keys(keptMoveData).length} moves`)
  }

  // ── location-names.json (regions I-VI, sin ruido de mecánicas/regiones) ──
  {
    const data = read("location-names.json") as Record<string, { es: string; en: string }>
    const entries = Object.entries(data).filter(
      ([slug]) => isGen16Location(slug) && !LOCATION_NOISE.has(slug)
    )
    write("location-names.json", Object.fromEntries(entries))
    console.log(`location-names.json: ${Object.keys(data).length} -> ${entries.length}`)
  }

  // ── location-details.json (regions + entity decode + junk connections) ──
  {
    const data = read("location-details.json") as Record<
      string,
      {
        description: string | null
        text: string | null
        image: string | null
        images: Record<string, string>
        connections: { direction: string; name: string; slug: string }[]
        maps: string[]
        hms: string[]
        pageTitle: string | null
      }
    >
    const knownLocationSlugs = new Set(Object.keys(read("location-names.json") as Record<string, unknown>))
    let droppedConnections = 0
    const out: typeof data = {}
    for (const [slug, details] of Object.entries(data)) {
      if (!isGen16Location(slug)) continue
      const connections = (details.connections ?? [])
        .filter((c) => !GENERIC_CONNECTION_NAMES.includes(c.name) && c.slug !== "region")
        .map((c) => ({ direction: c.direction, name: decodeEntities(c.name), slug: decodeEntities(c.slug) }))
        .map((c) => {
          const target = normalizeConnectionSlug(c.slug, knownLocationSlugs)
          if (target === null) { droppedConnections++; return null }
          return { ...c, slug: target }
        })
        .filter((c): c is NonNullable<typeof c> => c !== null)
      const images: Record<string, string> = {}
      for (const [gen, url] of Object.entries(details.images ?? {})) {
        if (Number(gen) >= 1 && Number(gen) <= 6) images[gen] = url
      }
      out[slug] = {
        ...details,
        description: details.description ? decodeEntities(details.description) : details.description,
        text: details.text ? decodeEntities(details.text) : details.text,
        connections,
        images,
      }
    }
    write("location-details.json", out)
    console.log(`location-details.json: ${Object.keys(data).length} -> ${Object.keys(out).length} locations`)
  }

  // ── encounter-notes.json (species + games scope) ──
  {
    const data = read("encounter-notes.json") as Record<string, Record<string, string>>
    const out: Record<string, Record<string, string>> = {}
    for (const [slug, games] of Object.entries(data)) {
      if (!keep.has(slug)) continue
      const g = Object.fromEntries(Object.entries(games).filter(([game]) => GEN16_GAMES.has(game)))
      if (Object.keys(g).length > 0) out[slug] = g
    }
    write("encounter-notes.json", out)
    console.log(`encounter-notes.json: ${Object.keys(data).length} -> ${Object.keys(out).length} species`)
  }

  // ── game-obtainable.json (regenerated by generate-obtainable.ts; scope check) ──
  {
    const data = read("game-obtainable.json") as Record<string, string[]>
    const gameKeyGen16 = new Set([
      "red-blue", "yellow", "gold", "silver", "crystal", "ruby-sapphire", "emerald",
      "firered-leafgreen", "diamond-pearl", "platinum", "heartgold-soulsilver",
      "black-white", "black-2", "white-2", "x-y", "omega-ruby-alpha-sapphire",
    ])
    const out = Object.fromEntries(
      Object.entries(data)
        .filter(([game]) => gameKeyGen16.has(game))
        .map(([game, slugs]) => [game, slugs.filter((s) => keep.has(s))])
    )
    write("game-obtainable.json", out)
    console.log(`game-obtainable.json: ${Object.keys(data).length} -> ${Object.keys(out).length} games`)
  }

  // ── item-data.json (si existe: TN.1) — scope de gens + sprites reales ──
  if (fs.existsSync(path.join(DATA_DIR, "item-data.json"))) {
    const data = read("item-data.json") as Record<string, { gens: number[]; sprite: string | null }>
    const out: typeof data = {}
    let spriteNull = 0
    for (const [slug, it] of Object.entries(data)) {
      const gens = (it.gens ?? []).filter((g) => g >= 1 && g <= 6)
      if (gens.length === 0) continue
      let sprite = it.sprite
      if (sprite && !fs.existsSync(path.join(__dirname, "..", "public", sprite))) { sprite = null; spriteNull++ }
      out[slug] = { ...it, gens, sprite }
    }
    write("item-data.json", out)
    console.log(`item-data.json: ${Object.entries(data).length} -> ${Object.keys(out).length} items${spriteNull ? ` (${spriteNull} sprites rotos a null)` : ""}`)
  }

  console.log("\nDone. All datasets trimmed to Gen I-VI.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
