import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { before, test } from "node:test"
import type { Gen } from "../../../data/tipos"
import { normalizar } from "../comun"
import { parsearEvolucion } from "./evolucion"
import type { EntradaEspecie } from "./especie"
import { cargarPokeApi } from "./pokeapi"
import type { PokeApi } from "./pokeapi"
import { nuevoContexto } from "./respuestas"
import type { Contexto } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
let api: PokeApi
before(async () => {
  api = await cargarPokeApi(path.join(__dirname, "fixtures", "pokeapi"))
})

// Datos de entrada del test (nacional/gen), no el dataset.
const ESPECIES = new Map(
  (
    [
      ["charmander", 4, 1], ["charmeleon", 5, 1], ["charizard", 6, 1], ["eevee", 133, 1], ["vaporeon", 134, 1], ["jolteon", 135, 1],
      ["flareon", 136, 1], ["espeon", 196, 2], ["umbreon", 197, 2], ["leafeon", 470, 4], ["glaceon", 471, 4], ["magnemite", 81, 1],
      ["magneton", 82, 1], ["magnezone", 462, 4],
    ] as [string, number, Gen][]
  ).map(([n, nacional, generacion]) => [n, { slug: n, nacional, generacion }]),
)
const OBJETOS = new Set(["piedra agua", "piedra trueno", "piedra fuego", "roca musgo", "roca hielo"].map(normalizar))

function evolucion(titulo: string, ctx: Contexto = nuevoContexto()) {
  const e: EntradaEspecie = { titulo, revid: 1, wikitext: fixture(titulo) }
  return { ramas: parsearEvolucion(e, ctx, ESPECIES, OBJETOS, api), ctx }
}
const slugs = (r: { slug: string }[][]) => r.map((etapa) => etapa.map((x) => x.slug))

test("Charmander: línea de tres con Nivel 16 y Nivel 36 en todas las gens", () => {
  const { ramas, ctx } = evolucion("Charmander")
  assert.deepEqual(slugs(ramas), [["charmander"], ["charmeleon"], ["charizard"]])
  assert.equal(ramas[0][0].condicion, null)
  for (const g of ["1", "2", "3", "4", "5"] as const) {
    assert.deepEqual(ramas[1][0].condicion![g], { texto: "Nivel 16" })
    assert.deepEqual(ramas[2][0].condicion![g], { texto: "Nivel 36" })
  }
  assert.equal(ctx.pendientes.length, 0)
})

test("Eevee: piedras simples, ramas modernas con gens no disponibles y sin Sylveon", () => {
  const { ramas, ctx } = evolucion("Eevee")
  assert.deepEqual(slugs(ramas), [["eevee"], ["vaporeon", "jolteon", "flareon", "espeon", "umbreon", "leafeon", "glaceon"]])
  assert.equal(ramas[1].find((r) => r.slug === "sylveon"), undefined)
  const vaporeon = ramas[1][0]
  assert.equal(vaporeon.nacional, 134)
  assert.deepEqual(vaporeon.condicion!["3"], { texto: "Piedra agua", objeto: { nombre: "Piedra agua", sprite: "water-stone" } })
  const leafeon = ramas[1][5]
  for (const g of ["1", "2", "3"] as const) assert.deepEqual(leafeon.condicion![g], { estado: "no_disponible" })
  assert.deepEqual(ramas[1][3].condicion!["1"], { estado: "no_disponible" })
  // Espeon (Gen II) y Leafeon llevan notas: van al modelo
  assert.deepEqual(leafeon.condicion!["4"], { estado: "sin_estructurar", texto: "Subir nivel cerca de la roca musgo ; o piedra hoja" })
  const pend = ctx.pendientes.filter((p) => p.tipo === "evolucion")
  assert.deepEqual(pend.map((p) => p.entrada.a).sort(), ["espeon", "glaceon", "leafeon", "umbreon"])
  const pl = pend.find((p) => p.entrada.a === "leafeon")!
  assert.equal(pl.entrada.de, "eevee")
  assert.deepEqual(pl.entrada.generaciones, [4, 5])
  assert.match(String(pl.entrada.flecha), /\(nota: Antes de la octava generación\.\)/)
  assert.match(String(pl.entrada.flecha), /\(nota: A partir de la octava generación\.\)/)
  assert.match(String(pl.entrada.prosa), /^Leafeon subiendo un nivel al lado de una roca musgo/)
  assert.deepEqual(pl.entrada.objetos, ["roca musgo"])
})

test("Eevee: con una respuesta del modelo, cada gen lleva la suya", () => {
  const primera = evolucion("Eevee")
  const pl = primera.ctx.pendientes.find((p) => p.entrada.a === "leafeon")!
  const respuesta = {
    "4": { texto: "Subir de nivel cerca de una roca musgo fuera de Galar", objeto: "roca musgo", momento: null },
    "5": { texto: "Subir de nivel cerca de una roca musgo (fuera de Hisui)", objeto: null, momento: null },
  }
  const { ramas } = evolucion("Eevee", nuevoContexto(new Map([[pl.id, respuesta]])))
  const leafeon = ramas[1][5]
  assert.deepEqual(leafeon.condicion!["4"], { texto: "Subir de nivel cerca de una roca musgo", objeto: { nombre: "roca musgo", sprite: null } })
  assert.deepEqual(leafeon.condicion!["5"], { texto: "Subir de nivel cerca de una roca musgo" })
  assert.deepEqual(leafeon.condicion!["1"], { estado: "no_disponible" })
})

test("Eevee: un fallo del modelo (null) deja la condición sin estructurar", () => {
  const pl = evolucion("Eevee").ctx.pendientes.find((p) => p.entrada.a === "espeon")!
  const { ramas } = evolucion("Eevee", nuevoContexto(new Map([[pl.id, null]])))
  assert.equal((ramas[1][3].condicion!["3"] as { estado: string }).estado, "sin_estructurar")
})

test("Magneton: Magnezone solo desde la Gen IV, y con notas va sin estructurar", () => {
  const { ramas } = evolucion("Magneton")
  assert.deepEqual(slugs(ramas), [["magnemite"], ["magneton"], ["magnezone"]])
  assert.deepEqual(ramas[1][0].condicion!["1"], { texto: "Nivel 30" })
  const z = ramas[2][0]
  for (const g of ["1", "2", "3"] as const) assert.deepEqual(z.condicion![g], { estado: "no_disponible" })
  for (const g of ["4", "5"] as const) assert.equal((z.condicion![g] as { estado: string }).estado, "sin_estructurar")
})
