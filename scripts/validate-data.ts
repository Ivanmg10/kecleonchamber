#!/usr/bin/env tsx
/**
 * Data validation for the Gen I-VI wiki scope.
 * Asserts the invariants agreed in the improvement plan (F3/F4) against the
 * committed datasets. Exits non-zero listing every violation found.
 *
 * Run with: npm run validate:data
 */
import fs from "fs"
import path from "path"
import { POST_VI_MOVE_PROBES, GEN16_GROUPS } from "./lib/scope"

const DATA = (f: string) => path.join(__dirname, "..", "src", "data", f)
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(DATA(f), "utf-8")) as T

const errors: string[] = []
const warnings: string[] = []
const fail = (m: string) => errors.push(m)
const warn = (m: string) => warnings.push(m)

const LATER_PREFIXES = ["alola", "galar", "paldea", "hisui", "kitakami", "blueberry", "melemei", "akala", "ula-ula", "poni"]
const GAMES_16 = new Set([
  "red", "blue", "yellow", "gold", "silver", "crystal", "ruby", "sapphire",
  "emerald", "firered", "leafgreen", "diamond", "pearl", "platinum",
  "heartgold", "soulsilver", "black", "white", "black-2", "white-2",
  "x", "y", "omega-ruby", "alpha-sapphire",
])
const GAME_KEYS_16 = new Set([
  "red-blue", "yellow", "gold", "silver", "crystal", "ruby-sapphire", "emerald",
  "firered-leafgreen", "diamond-pearl", "platinum", "heartgold-soulsilver",
  "black-white", "black-2", "white-2", "x-y", "omega-ruby-alpha-sapphire",
])

// ── 1. pokemon-search: complete national dex 1-721, no later gens ──
const search = read<{ id: number; slug: string; nameEs: string; nameEn: string }[]>("pokemon-search.json")
if (search.length !== 721) fail(`pokemon-search.json tiene ${search.length} entradas, se esperan 721`)
{
  const ids = new Set(search.map((p) => p.id))
  const missing: number[] = []
  for (let i = 1; i <= 721; i++) if (!ids.has(i)) missing.push(i)
  if (missing.length > 0) fail(`pokemon-search.json faltan ${missing.length} ids nacionales: ${missing.slice(0, 15).join(", ")}${missing.length > 15 ? "…" : ""}`)
  if (search.some((p) => p.id < 1 || p.id > 721)) fail("pokemon-search.json contiene ids fuera de 1-721")
}
const keep = new Set(search.map((p) => p.slug))

// ── 2. egg-groups: every member must be a kept species ──
{
  const data = read<Record<string, string[]>>("egg-groups.json")
  for (const [group, slugs] of Object.entries(data)) {
    for (const s of slugs) if (!keep.has(s)) fail(`egg-groups[${group}] contiene "${s}" fuera de Gen I-VI`)
  }
}

// ── 3. species-base-form: keys and values in scope ──
{
  const data = read<Record<string, string>>("species-base-form.json")
  for (const [k, v] of Object.entries(data)) {
    if (!keep.has(k)) fail(`species-base-form clave "${k}" fuera de Gen I-VI`)
    if (!keep.has(v)) fail(`species-base-form valor "${v}" fuera de Gen I-VI`)
  }
}

// ── 4. move-learners: all referenced species in scope ──
{
  const data = read<Record<string, { egg?: string[]; "level-up"?: string[]; machine?: string[]; tutor?: string[]; "level-up-details"?: { slug: string }[] }>>("move-learners.json")
  const moveNames = new Set(Object.keys(data))
  let bad = 0
  for (const [move, lists] of Object.entries(data)) {
    for (const key of ["egg", "level-up", "machine", "tutor"] as const) {
      for (const s of lists[key] ?? []) {
        if (!keep.has(s)) { bad++; if (bad <= 5) fail(`move-learners["${move}"].${key} referencia "${s}" fuera de Gen I-VI`) }
      }
    }
    for (const d of lists["level-up-details"] ?? []) {
      if (!keep.has(d.slug)) { bad++; if (bad <= 5) fail(`move-learners["${move}"].level-up-details referencia "${d.slug}" fuera de Gen I-VI`) }
    }
  }
  if (bad > 5) fail(`move-learners: ${bad} referencias fuera de alcance en total`)

  // ── 5. move-data covers exactly the moves referenced by learners ──
  const moveData = read<Record<string, { type: string }>>("move-data.json")
  for (const m of moveNames) if (!moveData[m]) fail(`move-data.json no tiene el movimiento "${m}" referenciado por move-learners`)
}

// ── 6. location datasets: Gen I-VI regions, no HTML entities, sane connections ──
function checkLocationSlug(prefix: string, slug: string) {
  const seg = slug.split("-")[0]
  if (LATER_PREFIXES.includes(seg)) fail(`${prefix}: "${slug}" pertenece a una región posterior (Gen VII+)`)
}
{
  const names = read<Record<string, { es: string; en: string }>>("location-names.json")
  for (const [slug, n] of Object.entries(names)) {
    checkLocationSlug("location-names", slug)
    for (const v of [n.es, n.en]) {
      if (/&#\d+;|&amp;|&quot;|&apos;/.test(v)) fail(`location-names["${slug}"] contiene entidades HTML sin decodificar: "${v}"`)
    }
  }
  // reverse-index collisions (areaNameToLocationSlug uses lowercase ES/EN names as keys)
  const esCount = new Map<string, string[]>()
  for (const [slug, n] of Object.entries(names)) {
    const k = n.es.toLowerCase()
    if (!esCount.has(k)) esCount.set(k, [])
    esCount.get(k)!.push(slug)
  }
  for (const [name, slugs] of esCount) if (slugs.length > 1) warn(`location-names: nombre ES duplicado "${name}" para ${slugs.join(", ")} — la resolución inversa es ambigua`)
}
{
  const details = read<Record<string, { images: Record<string, string>; connections?: { name: string; slug: string }[] }>>("location-details.json")
  for (const [slug, d] of Object.entries(details)) {
    checkLocationSlug("location-details", slug)
    for (const g of Object.keys(d.images ?? {})) {
      const gn = Number(g)
      if (!Number.isInteger(gn) || gn < 1 || gn > 6) fail(`location-details["${slug}"].images tiene clave de gen "${g}"`)
    }
    for (const c of d.connections ?? []) {
      if (["Location", "Region", "Route", "City", "Town"].includes(c.name)) fail(`location-details["${slug}"] tiene conexión de plantilla "${c.name}"`)
      if (c.slug === "region") fail(`location-details["${slug}"] tiene conexión con slug "region" (rota)`)
      if (/&#\d+;|&amp;|&quot;/.test(c.slug) || /&#\d+;|&amp;|&quot;/.test(c.name)) fail(`location-details["${slug}"] conexión con entidades HTML`)
    }
    if (/#\d+;|&amp;|&quot;/.test(slug)) fail(`location-details clave con entidades HTML: "${slug}"`)
  }
}
{
  const notes = read<Record<string, Record<string, string>>>("encounter-notes.json")
  for (const [slug, games] of Object.entries(notes)) {
    if (!keep.has(slug)) fail(`encounter-notes["${slug}"] está fuera de Gen I-VI`)
    for (const game of Object.keys(games)) if (!GAMES_16.has(game)) fail(`encounter-notes["${slug}"] referencia juego fuera de alcance: "${game}"`)
  }
}

// ── 6b. conexiones: los slugs enlazados deben existir (A1) ──
{
  const names = read<Record<string, unknown>>("location-names.json")
  const details = read<Record<string, { connections?: { name: string; slug: string }[] }>>("location-details.json")
  const known = new Set(Object.keys(names))
  const LATER_PREFIX_RE = /^(alola|galar|paldea|hisui|kitakami|blueberry)-/
  let bad = 0
  for (const [slug, d] of Object.entries(details)) {
    for (const c of d.connections ?? []) {
      const target = c.slug
      if (!known.has(target) || LATER_PREFIX_RE.test(target)) {
        bad++
        if (bad <= 10) fail(`location-details["${slug}"] conecta a "${target}" que no existe en location-names (enlace 404)`)
      }
    }
  }
  if (bad > 10) fail(`location-details: ${bad} conexiones rotas en total (TD.5)`)
}

// ── 6c. imagenes declaradas existen en disco (A2) ──
{
  const details = read<Record<string, { image: string | null; images: Record<string, string> }>>("location-details.json")
  for (const [slug, d] of Object.entries(details)) {
    const urls = [d.image, ...Object.values(d.images ?? {})].filter((u): u is string => !!u)
    for (const u of urls) {
      if (!u.startsWith("/locations/")) continue
      if (!fs.existsSync(path.join(__dirname, "..", "public", u))) {
        fail(`location-details["${slug}"] apunta a "${u}" que no existe en public/`)
      }
    }
  }
}

// ── 6d. movimientos: solo Gen I-VI (A7) ──
// Ojo: las especies I-VI aprenden movimientos de gens posteriores via los
// videojuegos modernos (p.ej. Venusaur > tera-blast por TM de ESC), por eso el
// generador de move-learners debe filtrar version groups (TD.2). Estas sondas
// son movimientos INTODUCIDOS en VII+: si aparecen, hay fuga.
{
  const learners = read<Record<string, unknown>>("move-learners.json")
  const moveData = read<Record<string, { nameEs?: string }>>("move-data.json")
  for (const probe of POST_VI_MOVE_PROBES) {
    if (probe in learners || probe in moveData) {
      fail(`movimiento introducido en Gen VII+ presente: "${probe}" (falta recorte por version groups: TD.2)`)
    }
  }
  // nameEs obligatorio en move-data (TN.4)
  const noNameEs = Object.keys(moveData).filter((m) => !moveData[m].nameEs)
  if (noNameEs.length > 0) fail(`move-data sin nameEs: ${noNameEs.length} movimientos (ej: ${noNameEs.slice(0, 5).join(", ")})`)
}

// ── 6e. spin-offs: notableShadow ⊆ pokemon-search + sources no vacios (A6) ──
{
  const data = read<{ games: { slug: string; notableShadow?: { slug: string }[]; sources?: string[]; locations?: unknown[] }[] }>("spinoff-data.json")
  for (const game of data.games) {
    if (!game.sources || game.sources.length === 0) fail(`spinoff "${game.slug}" sin 'sources' (politica: todo curado necesita fuente)`)
    for (const s of game.notableShadow ?? []) {
      if (!keep.has(s.slug)) fail(`spinoff "${game.slug}" notableShadow "${s.slug}" no existe en pokemon-search (Gen I-VI)`)
    }
    if (!game.locations || game.locations.length === 0) fail(`spinoff "${game.slug}" sin locations`)
  }
}

// ── 6f. items (si ya fue generado el dataset: TN.1) ──
if (fs.existsSync(DATA("item-data.json"))) {
  const items = read<Record<string, { nameEs: string; gens: number[]; sprite: string | null; machines?: { vg: string; move: string }[]; evolves?: { from: string; to: string }[]; holders?: string[] }>>("item-data.json")
  for (const [slug, it] of Object.entries(items)) {
    if (!it.nameEs) fail(`item-data["${slug}"] sin nameEs`)
    for (const g of it.gens ?? []) if (!(g >= 1 && g <= 6)) fail(`item-data["${slug}"] gen fuera de alcance: "${g}"`)
    if (it.sprite && !it.sprite.startsWith("/items/")) fail(`item-data["${slug}"] sprite no local: ${it.sprite}`)
    if (it.sprite && !fs.existsSync(path.join(__dirname, "..", "public", it.sprite))) fail(`item-data["${slug}"] sprite no existe en public/items/`)
    for (const mm of it.machines ?? []) {
      if (!mm.move) fail(`item-data["${slug}"] machine sin move (vg ${mm.vg})`)
      if (!GEN16_GROUPS.has(mm.vg)) fail(`item-data["${slug}"] machine vg fuera de alcance: "${mm.vg}"`)
    }
    // enriquecimiento evolve/holders (enrich-item-links.ts): slugs I-VI, sin duplicados
    const seen = new Set<string>()
    for (const e of it.evolves ?? []) {
      if (!keep.has(e.from) || !keep.has(e.to)) fail(`item-data["${slug}"] evolves fuera de alcance: ${e.from}->${e.to}`)
      const k = `${e.from}>${e.to}`
      if (seen.has(k)) fail(`item-data["${slug}"] evolves duplicado: ${k}`)
      seen.add(k)
    }
    const hSeen = new Set<string>()
    for (const s of it.holders ?? []) {
      if (!keep.has(s)) fail(`item-data["${slug}"] holder fuera de alcance: "${s}"`)
      if (hSeen.has(s)) fail(`item-data["${slug}"] holder duplicado: "${s}"`)
      hSeen.add(s)
    }
  }
} else {
  warn("item-data.json no existe aun (TN.1 pendiente): el gate no cubre items")
}

// ── 7. game-obtainable: keys in scope, Gen VI present, values in scope ──
{
  const data = read<Record<string, string[]>>("game-obtainable.json")
  const keys = Object.keys(data)
  for (const k of keys) if (!GAME_KEYS_16.has(k)) fail(`game-obtainable tiene clave de juego fuera de alcance: "${k}"`)
  for (const g of ["x-y", "omega-ruby-alpha-sapphire"] as const) {
    if (!data[g]) fail(`game-obtainable NO contiene "${g}" (Gen VI) — el toggle Obtenibles fallará en Gen VI`)
  }
  for (const [k, slugs] of Object.entries(data)) {
    for (const s of slugs) if (!keep.has(s)) fail(`game-obtainable["${k}"] referencia "${s}" fuera de Gen I-VI`)
    if (slugs.length === 0) warn(`game-obtainable["${k}"] está vacío`)
  }
}

// ── 8. spotlight-index (TN.5): proyeccion ligera, coherente con sus fuentes ──
{
  const idx = read<
    (
      | { kind: "item"; slug: string; gens: number[]; sprite: string | null }
      | { kind: "move"; slug: string; firstGen: number }
    )[]
  >("spotlight-index.json")
  const items = idx.filter((e) => e.kind === "item")
  const moves = idx.filter((e) => e.kind === "move")
  if (items.length < 500) fail(`spotlight-index solo tiene ${items.length} objetos (se esperan ~800: regenerar data:spotlight)`)
  if (moves.length < 500) fail(`spotlight-index solo tiene ${moves.length} movimientos (se esperan ~600: regenerar data:spotlight)`)
  const itemSlugs = new Set(Object.keys(read<Record<string, unknown>>("item-data.json")))
  const moveSlugs = new Set(Object.keys(read<Record<string, unknown>>("move-data.json")))
  for (const e of items) {
    if (!itemSlugs.has(e.slug)) fail(`spotlight-index item "${e.slug}" no existe en item-data`)
    for (const g of e.gens) if (!(g >= 1 && g <= 6)) fail(`spotlight-index item "${e.slug}" gen fuera de alcance: ${g}`)
    if (e.sprite && !e.sprite.startsWith("/items/")) fail(`spotlight-index item "${e.slug}" sprite no local: ${e.sprite}`)
  }
  for (const e of moves) {
    if (!moveSlugs.has(e.slug)) fail(`spotlight-index move "${e.slug}" no existe en move-data`)
    if (!(e.firstGen >= 1 && e.firstGen <= 6)) fail(`spotlight-index move "${e.slug}" firstGen fuera de alcance: ${e.firstGen}`)
  }
}

// ── report ──
if (warnings.length > 0) {
  console.log(`WARNINGS (${warnings.length}):`)
  for (const w of warnings) console.log(`  ~ ${w}`)
}
if (errors.length > 0) {
  console.error(`\nFAIL (${errors.length} errores):`)
  for (const e of errors) console.error(`  x ${e}`)
  process.exit(1)
}
console.log(`\nOK: todos los datasets validan el ámbito Gen I-VI (${search.length} especies, sin datos de Gen VII+).`)
