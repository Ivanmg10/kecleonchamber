#!/usr/bin/env tsx
/**
 * Generates src/data/item-data.json (Gen I-VI items) from PokeAPI and
 * downloads item sprites to public/items/<slug>.png.
 *
 * An item is kept if its game_indices include at least one Gen I-VI version.
 * For TM/HM/machine items it also resolves which move each machine teaches in
 * each version group (via /machine/{id} -> {item, move}) so the item page can
 * list "MT X = movimiento" per generation. Spanish names/flavors come from
 * PokeAPI community translations; when absent the English one is used (the
 * wiki never invents translations).
 *
 * Run with: npx tsx scripts/generate-item-data.ts
 * Idempotent via scripts/.item-cache.json; existing sprites are skipped.
 */
import fs from "fs"
import path from "path"

const OUT = path.join(__dirname, "..", "src", "data", "item-data.json")
const SPRITES_DIR = path.join(__dirname, "..", "public", "items")
const CACHE_FILE = path.join(__dirname, ".item-cache.json")

// version groups (move-learners granularity) within wiki scope
const GEN16_GROUPS = new Set([
  "red-blue", "yellow", "gold-silver", "crystal", "ruby-sapphire", "emerald",
  "firered-leafgreen", "diamond-pearl", "platinum", "heartgold-soulsilver",
  "black-white", "black-2-white-2", "x-y", "omega-ruby-alpha-sapphire",
])
// individual game versions (game_indices granularity)
const GEN16_VERSIONS = new Set([
  "red", "blue", "yellow", "gold", "silver", "crystal", "ruby", "sapphire",
  "emerald", "firered", "leafgreen", "diamond", "pearl", "platinum",
  "heartgold", "soulsilver", "black", "white", "black-2", "white-2",
  "x", "y", "omega-ruby", "alpha-sapphire", "colosseum", "xd",
])

interface MachineMove { vg: string; move: string }

export interface ItemData {
  nameEn: string
  nameEs: string
  category: string
  price: number | null
  flavorEs: string | null
  flavorEn: string | null
  sprite: string | null
  versions: string[]
  /** For machine (TM/HM) items: which move each version group teaches. */
  machines: MachineMove[]
}

async function getJSON<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

interface RawItem {
  name: string
  prices: { price: number; version: { name: string } }[]
  game_indices: { version: { name: string } }[]
  item_category: { name: string }
  names: { name: string; language: { name: string } }[]
  flavor_text_entries: { text: string; language: { name: string } }[]
  machines?: { machine: { name: string; url: string }; version_group: { name: string } }[]
}

function clean(s: string): string {
  return s.replace(/\$F/g, "").replace(/[\f\n\r\v]+/g, " ").replace(/\s+/g, " ").trim()
}

async function main() {
  fs.mkdirSync(SPRITES_DIR, { recursive: true })

  const cache: Record<string, ItemData> = fs.existsSync(CACHE_FILE)
    ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"))
    : {}

  console.log("Fetching item list...")
  const list = await getJSON<{ results: { name: string; url: string }[] }>("https://pokeapi.co/api/v2/item?limit=2400")
  if (!list) throw new Error("No se pudo obtener la lista de items")

  let fetched = 0
  let kept = 0
  let dropped = 0

  for (let i = 0; i < list.results.length; i += 10) {
    const batch = list.results.slice(i, i + 10)
    const results = await Promise.all(batch.map(async (r) => {
      if (cache[r.name]) return { slug: r.name, data: cache[r.name] }
      const d = await getJSON<RawItem>(r.url)
      if (!d) return { slug: r.name, data: null as ItemData | null }
      const versions = [...new Set((d.game_indices ?? []).map((g) => g?.version?.name).filter((v): v is string => !!v && GEN16_VERSIONS.has(v)))]
      if (versions.length === 0) return { slug: r.name, data: null as ItemData | null }
      const nameEn = d.names?.find((n) => n.language.name === "en")?.name ?? d.name
      const nameEs = d.names?.find((n) => n.language.name === "es")?.name ?? nameEn
      const flavorEn = d.flavor_text_entries?.find((f) => f.language.name === "en")?.text
      const flavorEs = d.flavor_text_entries?.find((f) => f.language.name === "es")?.text
      const machines: MachineMove[] = []
      const isMachine = (d.item_category?.name ?? "") === "machines"
      const data: ItemData = {
        nameEn, nameEs,
        category: d.item_category?.name ?? "other",
        price: d.prices?.length ? Math.max(...d.prices.map((p) => p.price)) : null,
        flavorEs: flavorEs ? clean(flavorEs) : null,
        flavorEn: flavorEn ? clean(flavorEn) : null,
        sprite: `/items/${d.name}.png`,
        versions,
        machines,
      }
      return { slug: d.name, data, raw: d, isMachine }
    }))

    for (const item of results) {
      if (!item.data) { dropped++; continue }
      kept++
      cache[item.slug] = item.data
      const anyMachines = item as { isMachine?: boolean; raw?: RawItem }
      if (anyMachines.isMachine && anyMachines.raw?.machines) {
        // resolve machine -> move lazily below (needs /machine/{id})
        ;(cache[item.slug] as ItemData & { _pending?: { url: string; vg: string }[] })._pending =
          anyMachines.raw.machines
            .filter((mc) => GEN16_GROUPS.has(mc.version_group.name))
            .map((mc) => ({ url: mc.machine.url, vg: mc.version_group.name }))
      }
    }
    fetched += batch.length
    if (fetched % 200 < 10) {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(cache))
      console.log(`  ${Math.min(fetched, list.results.length)}/${list.results.length}`)
    }
  }

  // Resolve machine items -> moves (only for the ones kept)
  console.log("Resolviendo MT/MO -> movimiento...")
  let machineResolved = 0
  for (const [slug, data] of Object.entries(cache)) {
    const pending = (data as ItemData & { _pending?: { url: string; vg: string }[] })._pending
    if (!pending?.length) continue
    const resolved = await Promise.all(pending.map(async (p) => {
      const m = await getJSON<{ move: { name: string } }>(p.url)
      return m ? { vg: p.vg, move: m.move.name } as MachineMove : null
    }))
    data.machines = resolved.filter((x): x is MachineMove => x !== null)
      .sort((a, b) => a.vg.localeCompare(b.vg))
    delete (data as ItemData & { _pending?: unknown })._pending
    machineResolved++
  }
  console.log(`  ${machineResolved} items-máquina resueltos`)

  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache))
  const out: Record<string, ItemData> = {}
  for (const [slug, d] of Object.entries(cache)) out[slug] = { ...d, machines: d.machines ?? [] }
  fs.writeFileSync(OUT, JSON.stringify(out))
  console.log(`item-data.json: ${Object.keys(out).length} items (kept ${kept}, fuera de alcance ${dropped})`)

  console.log("Bajando sprites de items...")
  let sOk = 0, sMiss = 0
  for (const slug of Object.keys(out)) {
    const dest = path.join(SPRITES_DIR, `${slug}.png`)
    if (fs.existsSync(dest)) { sOk++; continue }
    const r = await fetch(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`)
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer())
      if (buf.length > 100) { fs.writeFileSync(dest, buf); sOk++; continue }
    }
    sMiss++
  }
  console.log(`sprites: ${sOk} ok, ${sMiss} sin sprite (la UI muestra fallback)`)
}

main().catch((e) => { console.error(e); process.exit(1) })
