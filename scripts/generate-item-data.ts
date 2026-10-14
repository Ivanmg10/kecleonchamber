#!/usr/bin/env tsx
/**
 * Generates src/data/item-data.json (items of Gen I-VI) from PokeAPI and
 * downloads item sprites to public/items/<slug>.png.
 *
 * Scope test: item.game_indices[].generation.name in generation-i..vi.
 * Spanish names/flavors come from PokeAPI community translations (es, then
 * es-419, else English — the wiki never invents a translation).
 * Machine items (TM/HM) resolve their moves via the referenced /machine
 * resources (filtered to Gen I-VI version groups).
 *
 * Run with: npm run data:items
 * Idempotent via scripts/.item-cache.json; existing sprites are skipped.
 */
import fs from "fs"
import path from "path"
import { GEN16_GROUPS } from "./lib/scope"

const OUT = path.join(__dirname, "..", "src", "data", "item-data.json")
const SPRITES_DIR = path.join(__dirname, "..", "public", "items")
const CACHE_FILE = path.join(__dirname, ".item-cache.json")

const ROMAN_GENS: Record<string, number> = {
  "generation-i": 1, "generation-ii": 2, "generation-iii": 3,
  "generation-iv": 4, "generation-v": 5, "generation-vi": 6,
}

interface MachineMove { vg: string; move: string }

export interface ItemData {
  nameEn: string
  nameEs: string
  esFallback: boolean
  category: string
  price: number | null
  flavorEs: string | null
  flavorEn: string | null
  sprite: string | null
  gens: number[]
  machines: MachineMove[]
}

async function getJSON<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) {
      if (res.status !== 404 && res.status !== 200) console.warn(`  ! HTTP ${res.status} ${url}`)
      return null
    }
    return (await res.json()) as T
  } catch (e) {
    console.warn(`  ! fetch error ${url}:`, (e as Error).message)
    return null
  }
}

interface RawItem {
  name: string
  prices: { price: number; version: { name: string } }[]
  game_indices: { generation: { name: string } }[]
  item_category: { name: string }
  names: { name: string; language: { name: string } }[]
  flavor_text_entries: { text: string; language: { name: string } }[]
  machines?: { machine: { url: string }; version_group: { name: string } }[]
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

  let kept = 0, dropped = 0
  let done = 0

  for (let i = 0; i < list.results.length; i += 10) {
    const batch = list.results.slice(i, i + 10)
    const results = await Promise.all(batch.map(async (r) => {
      if (cache[r.name]) return { slug: r.name, data: cache[r.name] }
      const d = await getJSON<RawItem>(r.url)
      if (!d) return { slug: r.name, data: null }
      const gens = [...new Set(d.game_indices.map((g) => ROMAN_GENS[g.generation.name]).filter((n): n is number => !!n))]
      if (gens.length === 0) return { slug: r.name, data: null }
      const nameEn = d.names.find((n) => n.language.name === "en")?.name ?? d.name
      const esEntry = d.names.find((n) => n.language.name === "es") ?? d.names.find((n) => n.language.name === "es-419")
      const flavorEn = d.flavor_text_entries.find((f) => f.language.name === "en")?.text
      const flavorEs = d.flavor_text_entries.find((f) => f.language.name === "es")?.text ?? d.flavor_text_entries.find((f) => f.language.name === "es-419")?.text
      const data: ItemData = {
        nameEn,
        nameEs: esEntry?.name ?? nameEn,
        esFallback: !esEntry,
        category: d.item_category?.name ?? "other",
        // Precio: maximo dentro de las versiones Gen I-VI (orientativo; se
        // etiqueta "hasta" en la UI para no inventar un precio exacto).
        price: d.prices?.length ? Math.max(...d.prices.map((p) => p.price)) : null,
        flavorEs: flavorEs ? clean(flavorEs) : null,
        flavorEn: flavorEn ? clean(flavorEn) : null,
        sprite: `/items/${d.name}.png`,
        gens: gens.sort(),
        machines: (d.machines ?? [])
          .filter((mc) => GEN16_GROUPS.has(mc.version_group.name))
          .map((mc) => ({ vg: mc.version_group.name, move: mc.machine.url })),
      }
      return { slug: d.name, data }
    }))

    for (const { slug, data } of results) {
      if (!data) { dropped++; continue }
      kept++
      cache[slug] = data
    }
    done += batch.length
    if (done % 500 < 10) {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(cache))
      console.log(`  ${Math.min(done, list.results.length)}/${list.results.length} (kept ${kept})`)
    }
  }

  // Resolve machine urls -> move slugs (only Gen I-VI entries kept above)
  console.log("Resolviendo MT/MO -> movimiento...")
  const machineUrls = new Set<string>()
  for (const d of Object.values(cache)) for (const mm of d.machines) if (mm.move.startsWith("http")) machineUrls.add(mm.move)
  const moveByUrl: Record<string, string> = {}
  const urls = [...machineUrls]
  for (let i = 0; i < urls.length; i += 12) {
    const rs = await Promise.all(urls.slice(i, i + 12).map(async (u) => {
      const m = await getJSON<{ move: { name: string } }>(u)
      return [u, m?.move.name ?? ""] as const
    }))
    for (const [u, name] of rs) moveByUrl[u] = name
  }
  let resolved = 0
  for (const [slug, d] of Object.entries(cache)) {
    d.machines = d.machines
      .map((mm) => ({ vg: mm.vg, move: moveByUrl[mm.move] ?? "" }))
      .filter((mm) => mm.move)
      .sort((a, b) => a.vg.localeCompare(b.vg) || a.move.localeCompare(b.move))
    if (d.machines.length > 0) resolved++
    // sprite only stays if the file actually exists/was downloaded (see below)
    void slug
  }
  console.log(`  ${machineUrls.size} maquinas resueltas, ${resolved} items-maquina con movimientos`)

  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache))

  // Sprites: download once, skip existing
  console.log("Bajando sprites de items...")
  let sOk = 0, sMiss = 0
  for (const [slug, d] of Object.entries(cache)) {
    const dest = path.join(SPRITES_DIR, `${slug}.png`)
    if (fs.existsSync(dest)) { sOk++; continue }
    try {
      const r = await fetch(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`)
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer())
        if (buf.length > 100) { fs.writeFileSync(dest, buf); sOk++; continue }
      }
    } catch { /* fallthrough */ }
    d.sprite = null
    sMiss++
    if ((sOk + sMiss) % 400 === 0) await new Promise((res) => setTimeout(res, 300))
  }
  console.log(`sprites: ${sOk} ok, ${sMiss} sin sprite (placeholder en UI)`)

  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache))
  fs.writeFileSync(OUT, JSON.stringify(cache))
  console.log(`\nitem-data.json: ${Object.keys(cache).length} items (kept ${kept}, fuera de alcance ${dropped})`)
}

main().catch((e) => { console.error(e); process.exit(1) })
