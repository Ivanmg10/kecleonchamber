import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { nombres, slug } from "../comun"
import { parsearMt } from "./mt"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
const resolver = (n: string) => slug(nombres(n).nombre)

const { mt, sinResolver } = parsearMt(
  { gen: { 1: fixture("Lista_de_MT_de_la_primera_generación"), 4: fixture("Lista_de_MT_de_la_cuarta_generación") }, mo: fixture("Lista_de_MO_por_generación") },
  resolver,
)
const de = (grupo: keyof typeof mt, codigo: string) => mt[grupo].find(([c]) => c === codigo)?.[1]

test("Gen I: MT de su página y MO de la lista de MO", () => {
  assert.equal(de("1", "MT01"), "megapuno")
  assert.equal(de("1", "MO01"), "corte")
  assert.ok(de("1", "MT50"))
  assert.equal(mt["1"].length, 55) // 50 MT + 5 MO
})

test("Gen IV: cada grupo con sus MT y sus MO", () => {
  assert.equal(de("4-dppt", "MO05"), "despejar")
  assert.notEqual(de("4-hgss", "MO05"), "despejar")
  assert.ok(de("4-hgss", "MO05"))
  assert.equal(de("4-dppt", "MT01"), "puno-certero")
  assert.equal(mt["4-dppt"].filter(([c]) => c.startsWith("MT")).length, 92)
})

test("Una gen sin página deja sus grupos vacíos", () => {
  for (const g of ["2", "3-rze", "3-rfvh", "5"] as const) assert.deepEqual(mt[g], [])
})

test("sinResolver recoge los nombres que el resolutor no conoce", () => {
  const r = parsearMt({ gen: { 1: fixture("Lista_de_MT_de_la_primera_generación") }, mo: fixture("Lista_de_MO_por_generación") }, () => null)
  assert.deepEqual(r.mt["1"], [])
  assert.ok(r.sinResolver.length >= 50)
  assert.deepEqual(sinResolver, [])
})
