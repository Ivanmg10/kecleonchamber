#!/usr/bin/env tsx
/**
 * Generates src/data/game-obtainable.json
 * Maps each Gen 1-6 game key to slugs obtainable without external trading or events.
 *
 * Includes: wild encounters, gift Pokémon, starters, fossils, in-game NPC trades,
 *           breeding base forms, and non-trade evolutions of any of the above.
 *
 * Run with: npx tsx scripts/generate-obtainable.ts
 */
import { writeFileSync, readFileSync, existsSync } from "fs"
import { join } from "path"

// ── Types ──────────────────────────────────────────────────────────────────

interface SearchEntry {
  id: number
  slug: string
}

interface ChainLink {
  species: { name: string }
  evolves_to: ChainLink[]
  evolution_details: Array<{ trigger: { name: string } }>
}

// ── Constants ──────────────────────────────────────────────────────────────

const NATIONAL_MAX: Record<number, number> = {
  1: 151, 2: 251, 3: 386, 4: 493, 5: 649, 6: 721,
}

const GAME_VERSIONS: Record<string, string[]> = {
  "red-blue":             ["red", "blue"],
  "yellow":               ["yellow"],
  "gold":                 ["gold"],
  "silver":               ["silver"],
  "crystal":              ["crystal"],
  "ruby-sapphire":        ["ruby", "sapphire"],
  "emerald":              ["emerald"],
  "firered-leafgreen":    ["firered", "leafgreen"],
  "diamond-pearl":        ["diamond", "pearl"],
  "platinum":             ["platinum"],
  "heartgold-soulsilver": ["heartgold", "soulsilver"],
  "black-white":          ["black", "white"],
  "black-2":              ["black-2"],
  "white-2":              ["white-2"],
  "x-y":                  ["x", "y"],
  "omega-ruby-alpha-sapphire": ["omega-ruby", "alpha-sapphire"],
}

const GAME_GEN: Record<string, number> = {
  "red-blue": 1, "yellow": 1,
  "gold": 2, "silver": 2, "crystal": 2,
  "ruby-sapphire": 3, "emerald": 3, "firered-leafgreen": 3,
  "diamond-pearl": 4, "platinum": 4, "heartgold-soulsilver": 4,
  "black-white": 5, "black-2": 5, "white-2": 5,
  "x-y": 6, "omega-ruby-alpha-sapphire": 6,
}

// Starters, gift Pokémon, fossils, and key NPC trades not in wild encounter data
const SUPPLEMENT: Record<string, string[]> = {
  "red-blue": [
    "bulbasaur", "charmander", "squirtle",
    "eevee", "hitmonlee", "hitmonchan", "lapras",
    "omanyte", "kabuto", "aerodactyl",
  ],
  "yellow": [
    "pikachu", "bulbasaur", "charmander", "squirtle",
    "eevee", "hitmonlee", "hitmonchan", "lapras",
    "omanyte", "kabuto", "aerodactyl",
  ],
  "gold":   ["chikorita", "cyndaquil", "totodile", "togepi", "eevee"],
  "silver": ["chikorita", "cyndaquil", "totodile", "togepi", "eevee"],
  "crystal":["chikorita", "cyndaquil", "totodile", "togepi", "eevee", "tyrogue"],
  "ruby-sapphire":     ["treecko", "torchic", "mudkip", "lileep", "anorith"],
  "emerald":           ["treecko", "torchic", "mudkip", "lileep", "anorith"],
  "firered-leafgreen": [
    "bulbasaur", "charmander", "squirtle",
    "togepi", "eevee", "hitmonlee", "hitmonchan", "lapras",
    "omanyte", "kabuto", "aerodactyl",
  ],
  "diamond-pearl": [
    "turtwig", "chimchar", "piplup",
    "cranidos", "shieldon",
    "happiny", "riolu", "eevee", "porygon", "togepi",
  ],
  // gengar: NPC trade in Mt. Coronet (player gives Medicham, receives Haunter → evolves to Gengar)
  "platinum": [
    "turtwig", "chimchar", "piplup",
    "cranidos", "shieldon",
    "happiny", "riolu", "eevee", "porygon", "togepi",
    "gengar",
  ],
  "heartgold-soulsilver": [
    "chikorita", "cyndaquil", "totodile",
    "togepi", "eevee", "tyrogue",
    "lileep", "anorith", "omanyte", "kabuto", "aerodactyl",
  ],
  "black-white": ["snivy", "tepig", "oshawott", "tirtouga", "archen", "larvesta"],
  "black-2":     ["snivy", "tepig", "oshawott", "tirtouga", "archen", "larvesta"],
  "white-2":     ["snivy", "tepig", "oshawott", "tirtouga", "archen", "larvesta"],
  // X/Y: iniciales (regalo del prof. Sycamore) + Eevee (regalo de Lysle en Ciudad Luminalia)
  "x-y": ["chespin", "fennekin", "froakie", "eevee"],
  // ORAS: iniciales (elección al inicio con el prof. Sycamore)
  "omega-ruby-alpha-sapphire": ["treecko", "torchic", "mudkip"],
}

// Pokémon only obtainable via expired events, separate games (Pokémon Ranger),
// or items never officially distributed — exclude from every game they'd otherwise appear in.
const BLOCKED: Record<string, string[]> = {
  // Celebi: Crystal GS Ball event (Japan-only, expired)
  "crystal":              ["celebi"],
  // Celebi: Colosseum bonus disc (event); Jirachi: Colosseum bonus disc (event)
  "ruby-sapphire":        ["celebi", "jirachi"],
  // Mew: Old Sea Map (Japan-only expired); same bonus disc events
  "emerald":              ["mew", "celebi", "jirachi"],
  // Celebi: Colosseum bonus disc
  "firered-leafgreen":    ["celebi"],
  // Darkrai: Member Card (expired); Arceus: Azure Flute (never distributed)
  // Manaphy: Pokémon Ranger (separate game); Phione: bred from Manaphy
  "diamond-pearl":        ["darkrai", "arceus", "manaphy", "phione"],
  "platinum":             ["darkrai", "arceus", "manaphy", "phione"],
  // Manaphy: Pokémon Ranger; Phione: bred from Manaphy
  "heartgold-soulsilver": ["manaphy", "phione"],
  // Victini: Liberty Pass (expired Wi-Fi event, 2011)
  "black-white":          ["victini"],
}

// ── Cache ──────────────────────────────────────────────────────────────────

const CACHE_PATH = join(process.cwd(), ".obtainable-cache.json")
const cache: Record<string, unknown> = existsSync(CACHE_PATH)
  ? JSON.parse(readFileSync(CACHE_PATH, "utf-8"))
  : {}

async function get(url: string): Promise<unknown> {
  if (url in cache) return cache[url]
  await new Promise<void>(r => setTimeout(r, 150))
  try {
    const res = await fetch(url)
    cache[url] = res.ok ? await res.json() : null
  } catch {
    cache[url] = null
  }
  return cache[url]
}

function saveCache() {
  writeFileSync(CACHE_PATH, JSON.stringify(cache))
}

// ── PokeAPI helpers ────────────────────────────────────────────────────────

const BASE = "https://pokeapi.co/api/v2"

async function getEncounterVersions(slug: string): Promise<string[]> {
  const data = await get(`${BASE}/pokemon/${slug}/encounters`) as Array<{
    version_details: Array<{ version: { name: string } }>
  }> | null
  if (!Array.isArray(data)) return []
  return [...new Set(data.flatMap(a => a.version_details.map(vd => vd.version.name)))]
}

async function getChainUrlForSlug(slug: string): Promise<string | null> {
  const species = await get(`${BASE}/pokemon-species/${slug}`) as {
    evolution_chain?: { url: string }
  } | null
  return species?.evolution_chain?.url ?? null
}

async function fetchChain(url: string): Promise<ChainLink | null> {
  const data = await get(url) as { chain?: ChainLink } | null
  return data?.chain ?? null
}

// ── Evolution helpers ──────────────────────────────────────────────────────

function anyInChain(link: ChainLink, set: Set<string>): boolean {
  return set.has(link.species.name) || link.evolves_to.some(c => anyInChain(c, set))
}

// DFS: add Pokémon reachable from any already-obtainable node without trade evolutions
function dfsExpand(
  link: ChainLink,
  obtainable: Set<string>,
  parentReachable: boolean,
  parentToThisIsTrade: boolean,
): void {
  const reachable = obtainable.has(link.species.name) || (parentReachable && !parentToThisIsTrade)
  if (reachable) obtainable.add(link.species.name)
  for (const child of link.evolves_to) {
    const trade = child.evolution_details.some(d => d.trigger?.name === "trade")
    dfsExpand(child, obtainable, reachable, trade)
  }
}

// ── Per-game processing ────────────────────────────────────────────────────

async function processGame(
  gameKey: string,
  versions: string[],
  allEncounters: Map<string, string[]>,
  baseSlugs: SearchEntry[],
): Promise<string[]> {
  const gen = GAME_GEN[gameKey]
  const maxId = NATIONAL_MAX[gen]
  const versionSet = new Set(versions)
  const slugsForGen = baseSlugs.filter(p => p.id <= maxId)

  const obtainable = new Set<string>()

  // Wild encounters
  for (const { slug } of slugsForGen) {
    if ((allEncounters.get(slug) ?? []).some(v => versionSet.has(v))) {
      obtainable.add(slug)
    }
  }

  // Starters / gifts / fossils / NPC trades
  for (const slug of SUPPLEMENT[gameKey] ?? []) obtainable.add(slug)

  process.stdout.write(`  [${gameKey}] base=${obtainable.size}`)

  // Expand via evolution chains (2 passes: 1st adds evolutions, 2nd catches
  // any base forms added by breeding that have their own forward evolutions)
  const processedUrls = new Set<string>()

  async function expandPass() {
    for (const slug of [...obtainable]) {
      const chainUrl = await getChainUrlForSlug(slug)
      if (!chainUrl || processedUrls.has(chainUrl)) continue
      processedUrls.add(chainUrl)

      const root = await fetchChain(chainUrl)
      if (!root) continue

      // Add base form when any member of the chain is already obtainable (enables breeding)
      if (anyInChain(root, obtainable)) {
        const baseName = root.species.name
        const baseEntry = baseSlugs.find(p => p.slug === baseName)
        if (baseEntry && baseEntry.id <= maxId) obtainable.add(baseName)
      }

      // Forward DFS: add non-trade evolutions from any obtainable node
      dfsExpand(root, obtainable, false, false)
    }
  }

  await expandPass()
  await expandPass()

  // Remove event-only Pokémon that can no longer be obtained legitimately
  const blocked = new Set(BLOCKED[gameKey] ?? [])
  const filtered = slugsForGen
    .filter(p => obtainable.has(p.slug) && !blocked.has(p.slug))
    .map(p => p.slug)
  console.log(` → final=${filtered.length}`)
  return filtered
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  const searchIndex = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/pokemon-search.json"), "utf-8"),
  ) as SearchEntry[]

  // Keep only base-form entries (id 1–721), one per national dex number
  const seenIds = new Set<number>()
  const baseSlugs: SearchEntry[] = []
  for (const entry of searchIndex) {
    if (entry.id <= NATIONAL_MAX[6] && !seenIds.has(entry.id)) {
      seenIds.add(entry.id)
      baseSlugs.push(entry)
    }
  }
  baseSlugs.sort((a, b) => a.id - b.id)

  // Fetch encounter versions for every Pokémon in Gen 1-6
  console.log(`Fetching encounter data for ${baseSlugs.length} Pokémon...`)
  const allEncounters = new Map<string, string[]>()
  for (let i = 0; i < baseSlugs.length; i += 20) {
    const batch = baseSlugs.slice(i, i + 20)
    const results = await Promise.all(
      batch.map(async p => ({ slug: p.slug, versions: await getEncounterVersions(p.slug) }))
    )
    for (const r of results) allEncounters.set(r.slug, r.versions)
    if (i % 100 === 0 && i > 0) {
      console.log(`  ${i}/${baseSlugs.length} done`)
      saveCache()
    }
  }
  saveCache()
  console.log("Encounter data ready.\n")

  const output: Record<string, string[]> = {}
  for (const [gameKey, versions] of Object.entries(GAME_VERSIONS)) {
    output[gameKey] = await processGame(gameKey, versions, allEncounters, baseSlugs)
    saveCache()
  }

  const outPath = join(process.cwd(), "src/data/game-obtainable.json")
  writeFileSync(outPath, JSON.stringify(output, null, 2))
  console.log(`\nWrote ${outPath}`)
}

main().catch(console.error)
