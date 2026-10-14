/**
 * Genera src/data/spotlight-index.json: proyeccion LIGERA de objetos y
 * movimientos para busqueda en el spotlight (TN.5/M16).
 *
 * Motivo: item-data.json (sabores, maquinas) y move-data+learners (~2.4MB)
 * nunca deben acabar en el chunk del spotlight; aqui solo van los campos de
 * busqueda y navegacion. Se regenera offline desde los datasets ya validados
 * por el gate (no llama a PokeAPI).
 *
 * Orden en la cadena: data:items/data:moves -> data:spotlight -> validate:data
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"

const ROOT = resolve(process.cwd(), "src")

const itemData = JSON.parse(readFileSync(resolve(ROOT, "data/item-data.json"), "utf8")) as Record<
  string,
  { nameEs: string; nameEn: string; sprite: string | null; gens: number[] }
>
const moveData = JSON.parse(readFileSync(resolve(ROOT, "data/move-data.json"), "utf8")) as Record<
  string,
  { type: string; nameEs?: string }
>
const moveLearners = JSON.parse(readFileSync(resolve(ROOT, "data/move-learners.json"), "utf8")) as Record<
  string,
  { egg: string[]; "level-up": string[]; machine: string[]; tutor: string[]; "level-up-details"?: { slug: string }[] }
>
const pokemon = JSON.parse(readFileSync(resolve(ROOT, "data/pokemon-search.json"), "utf8")) as {
  id: number
  slug: string
}[]

// Escalera de Pokédex nacional por generación (I-VI, ambito del wiki).
const GEN_LADDER = [151, 251, 386, 493, 649, 721]
const genOfId = (id: number): number => GEN_LADDER.findIndex((max) => id <= max) + 1

const idBySlug = new Map(pokemon.map((p) => [p.slug, p.id]))

type SpotlightEntry =
  | { kind: "item"; slug: string; nameEs: string; nameEn: string; gens: number[]; sprite: string | null }
  | { kind: "move"; slug: string; nameEs: string; type: string; firstGen: number }

const entries: SpotlightEntry[] = []

// Objetos: solo los que existen en gens I-VI; sprite solo si el archivo esta en disk.
for (const [slug, it] of Object.entries(itemData)) {
  const gens = (it.gens ?? []).filter((g) => g >= 1 && g <= 6)
  if (gens.length === 0) continue
  const hasFile = it.sprite ? existsSync(resolve(ROOT, "..", "public", it.sprite)) : false
  entries.push({
    kind: "item",
    slug,
    nameEs: it.nameEs,
    nameEn: it.nameEn,
    gens,
    sprite: hasFile ? it.sprite : null,
  })
}

// Movimientos: firstGen = generacion mas temprana en que lo aprende alguna especie del ambito.
for (const [slug, lists] of Object.entries(moveLearners)) {
  const info = moveData[slug]
  if (!info) continue
  let minId = Infinity
  const slugs = [...(lists.egg ?? []), ...(lists["level-up"] ?? []), ...(lists.machine ?? []), ...(lists.tutor ?? [])]
  for (const s of slugs) {
    const id = idBySlug.get(s)
    if (id != null && id < minId) minId = id
  }
  if (!Number.isFinite(minId)) continue // sin aprendices dentro del ambito
  const firstGen = genOfId(minId)
  if (firstGen < 1 || firstGen > 6) continue // nunca inventar: fuera de ambito, fuera
  entries.push({
    kind: "move",
    slug,
    nameEs: info.nameEs ?? slug.replace(/-/g, " "),
    type: info.type,
    firstGen,
  })
}

entries.sort((a, b) => a.slug.localeCompare(b.slug))
const out = resolve(ROOT, "data/spotlight-index.json")
writeFileSync(out, JSON.stringify(entries))
const items = entries.filter((e) => e.kind === "item").length
const moves = entries.filter((e) => e.kind === "move").length
console.log(`spotlight-index: ${items} objetos + ${moves} movimientos (${(readFileSync(out).length / 1024).toFixed(0)} KB)`)
