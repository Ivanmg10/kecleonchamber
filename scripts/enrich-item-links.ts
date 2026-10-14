/**
 * Enriquece item-data.json con datos REALES de PokéAPI (fuente: evolution-chain
 * y pokemon.held_items; verificado 2026-10-14):
 *   - evolves: [{from,to}] — Pokémon que evolucionan con el objeto
 *   - holders: [slug...]   — Pokémon que lo llevan de forma natural en estado salvaje
 *
 * Ambito: solo especies Gen I-VI (pokemon-search.json). Precios: la API ya NO
 * publica `prices` ni `price` en game_indices (migracion de esquema 2026), por
 * eso price=null es el estado honesto.
 *
 * Idempotente y cacheado (.item-holders-cache.json / .item-evolves-cache.json):
 * puede re-ejecutarse offline si las caches existen.
 */
import fs from "node:fs"
import path from "node:path"

const __dirname = path.dirname(fs.realpathSync(__filename))
const ROOT = path.join(__dirname, "..")
const DATA = (f: string) => path.join(ROOT, "src", "data", f)

interface EvolvesPair { from: string; to: string }
interface RawItemEntry {
  evolves?: EvolvesPair[]
  holders?: string[]
  [k: string]: unknown
}

const itemData = JSON.parse(fs.readFileSync(DATA("item-data.json"), "utf-8")) as Record<string, RawItemEntry>
const scope = JSON.parse(fs.readFileSync(DATA("pokemon-search.json"), "utf-8")) as { id: number; slug: string }[]
const scopeSlugs = new Set(scope.map((p) => p.slug))
const idBySlug = new Map(scope.map((p) => [p.slug, p.id]))

async function main(): Promise<void> {
const UA = { headers: { "User-Agent": "pokewiki (wiki personal; no scrap)" } }
async function getJSON(url: string): Promise<unknown | null> {
  const r = await fetch(url, UA)
  if (!r.ok) return null
  return r.json()
}

// ── 1) evolves desde cadenas de evolucion (con cache) ──
interface ChainResp { chain: { species: { name: string }; evolution_details?: { item?: { name: string } | null }[]; evolves_to: unknown[] } }
let evolves: Record<string, EvolvesPair[]>
const evolvesCacheFile = path.join(__dirname, ".item-evolves-cache.json")
if (fs.existsSync(evolvesCacheFile)) {
  evolves = JSON.parse(fs.readFileSync(evolvesCacheFile, "utf-8")) as Record<string, EvolvesPair[]>
  console.log(`evolves desde cache (${Object.keys(evolves).length} objetos)`)
} else {
  console.log("cadenas de evolucion (1..600)…")
  evolves = {}
  const walk = (node: ChainResp["chain"], parentSlug: string | null): void => {
    const slug = node.species.name
    if (parentSlug && scopeSlugs.has(slug) && scopeSlugs.has(parentSlug)) {
      for (const d of node.evolution_details ?? []) {
        const item = d.item?.name
        if (item && itemData[item]) {
          ;(evolves[item] ??= []).push({ from: parentSlug, to: slug })
        }
      }
    }
    for (const child of (node.evolves_to ?? []) as ChainResp["chain"][]) walk(child, slug)
  }
  for (let id = 1; id <= 600; id++) {
    const chain = (await getJSON(`https://pokeapi.co/api/v2/evolution-chain/${id}`)) as ChainResp | null
    if (chain) walk(chain.chain, null)
    if (id % 150 === 0) console.log(`  ${id}/600`)
  }
  fs.writeFileSync(evolvesCacheFile, JSON.stringify(evolves))
}

// ── 2) holders desde /pokemon (con cache por especie) ──
interface HeldCache { [slug: string]: { held: string[] } }
let pokeCache: HeldCache = {}
const holdersCacheFile = path.join(__dirname, ".item-holders-cache.json")
if (fs.existsSync(holdersCacheFile)) pokeCache = JSON.parse(fs.readFileSync(holdersCacheFile, "utf-8")) as HeldCache

const holders: Record<string, string[]> = {}
let fetched = 0
for (const p of scope) {
  if (!pokeCache[p.slug]) {
    const data = (await getJSON(`https://pokeapi.co/api/v2/pokemon/${p.slug}`)) as { held_items?: { item: { name: string } }[] } | null
    pokeCache[p.slug] = { held: (data?.held_items ?? []).map((h) => h.item.name) }
    fetched++
    if (fetched % 150 === 0) console.log(`  held_items ${fetched}…`)
  }
  for (const it of pokeCache[p.slug].held) {
    if (itemData[it]) (holders[it] ??= []).push(p.slug)
  }
}
if (fetched > 0) fs.writeFileSync(holdersCacheFile, JSON.stringify(pokeCache))
console.log(`holders: ${Object.keys(holders).length} objetos (fetch nuevos: ${fetched})`)

// ── merge determinista, sin duplicados ──
const dedupePairs = (arr: EvolvesPair[]): EvolvesPair[] => {
  const seen = new Set<string>()
  return arr
    .filter((e) => (seen.has(`${e.from}>${e.to}`) ? false : (seen.add(`${e.from}>${e.to}`), true)))
    .sort((a, b) => (idBySlug.get(a.from) ?? 0) - (idBySlug.get(b.from) ?? 0) || (idBySlug.get(a.to) ?? 0) - (idBySlug.get(b.to) ?? 0))
}
for (const [slug, list] of Object.entries(evolves)) {
  itemData[slug].evolves = dedupePairs(list)
}
for (const [slug, list] of Object.entries(holders)) {
  itemData[slug].holders = [...new Set(list)].sort((a, b) => (idBySlug.get(a) ?? 0) - (idBySlug.get(b) ?? 0))
}
fs.writeFileSync(DATA("item-data.json"), JSON.stringify(itemData))
console.log("OK: item-data.json enriquecido (evolves + holders, dedupe aplicado)")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
