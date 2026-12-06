import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { before, test } from "node:test"
import { JUEGOS } from "../../../data/juegos"
import type { Marca, Movimiento, Pokemon } from "../../../data/tipos"
import { corregirRegional, cruzar } from "./conflictos"
import { parsearEspecie, stats1 } from "./especie"
import { parsearMovimiento } from "./movimientos"
import { cargarPokeApi } from "./pokeapi"
import type { PokeApi } from "./pokeapi"
import { nuevoContexto } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
let api: PokeApi
let charmander: Pokemon
let lanzallamas: Movimiento

before(async () => {
  api = await cargarPokeApi(path.join(__dirname, "fixtures", "pokeapi"))
  const gen1 = stats1(fixture("Lista_de_Pokémon_con_sus_características_base_en_la_primera_generación"))
  const e = parsearEspecie({ titulo: "Charmander", revid: 1, wikitext: fixture("Charmander") }, nuevoContexto(), api, gen1).pokemon[0]
  const sinDatos = Object.fromEntries(JUEGOS.map((j) => [j.clave, { estado: "sin_datos_en_origen" } as Marca]))
  charmander = { ...e, evolucion: [], obtencion: null, movimientos: sinDatos as Pokemon["movimientos"], especiales: [] }
  const m = parsearMovimiento({ titulo: "Lanzallamas", revid: 1, wikitext: fixture("Lanzallamas") }, nuevoContexto())!
  lanzallamas = { ...m, aprenden: {} as Movimiento["aprenden"] }
})

const seccion = (md: string, titulo: string) => md.split(/^## /m).find((s) => s.startsWith(titulo))!

test("cruzar: una diferencia de tipo inventada sale en «Tipos»", () => {
  const limpio = cruzar(api, [charmander], [lanzallamas])
  assert.match(seccion(limpio, "Tipos"), /0 diferencias/)
  const inventado = structuredClone(charmander)
  inventado.porGen["1"] = { ...(inventado.porGen["1"] as object), tipos: ["agua"] } as Pokemon["porGen"]["1"]
  const md = cruzar(api, [inventado], [lanzallamas])
  assert.match(seccion(md, "Tipos"), /- charmander · Gen 1: WikiDex agua · PokeAPI fuego/)
})

test("cruzar: los valores de Lanzallamas casan con PokeAPI y los stats de Charmander también", () => {
  const md = cruzar(api, [charmander], [lanzallamas])
  assert.match(seccion(md, "Valores de movimientos"), /0 diferencias/)
  assert.match(seccion(md, "Stats actuales"), /0 diferencias/)
  assert.match(seccion(md, "Sin pareja"), /0 diferencias/)
})

test("cruzar: un valor de movimiento distinto sale en «Valores de movimientos»", () => {
  const raro = structuredClone(lanzallamas)
  raro.porGen["3"] = { ...(raro.porGen["3"] as object), pp: 99 } as Movimiento["porGen"]["3"]
  assert.match(seccion(cruzar(api, [charmander], [raro]), "Valores de movimientos"), /- lanzallamas · Gen 3: WikiDex pp 99 · PokeAPI pp 15/)
})

test("corregirRegional: repetido y hueco se corrigen con PokeAPI y solo en las especies afectadas", () => {
  const p = (slug: string, nacional: number, regional: Pokemon["regional"]) => ({ slug, especie: slug, nacional, regional }) as Pokemon
  const drifloon = p("drifloon", 425, { negro2: 208, blanco2: 208 })
  const drifblim = p("drifblim", 426, { negro2: 208, blanco2: 208 })
  const victini = p("victini", 494, {})
  const hechas = corregirRegional(api, [drifloon, drifblim, victini])
  assert.equal(drifloon.regional.negro2, 208)
  assert.equal(drifblim.regional.negro2, 209)
  assert.equal(victini.regional.negro2, 0)
  assert.deepEqual(hechas.find((c) => c.slug === "drifblim" && c.juego === "negro2"), { slug: "drifblim", juego: "negro2", wikidex: 208, pokeapi: 209, corregido: true })
  assert.ok(!hechas.some((c) => c.slug === "drifloon" && c.juego === "negro2"))
  const md = cruzar(api, [charmander], [lanzallamas], hechas)
  assert.match(seccion(md, "Pokédex regional: corregido con PokeAPI (errata de WikiDex)"), /- drifblim · negro2: WikiDex 208 · PokeAPI 209/)
})
