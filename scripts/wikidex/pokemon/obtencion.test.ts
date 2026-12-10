import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { mapaLugares } from "../lugares/comun"
import { destinosObtencion, parsearObtencion } from "./obtencion"
import { nuevoContexto } from "./respuestas"
import type { RespuestaVia } from "./respuestas"

const entrada = (titulo: string) => ({ titulo, revid: 1, wikitext: readFileSync(path.join(__dirname, "fixtures", titulo + ".wikitext"), "utf8") })
const lugares = new Map([
  ["zona safari (johto)", "Zona Safari (Johto)"], ["guarida dragon", "Guarida Dragón"], ["ruta 45", "Ruta 45"],
])

test("Glameow en Perla conserva las rutas del texto y sus destinos", () => {
  const e = { titulo: "Glameow", revid: 1, wikitext: "{{Localización|perla=* '''Salvaje:''' rutas {{rt|218}} y {{rt|222}}.}}" }
  assert.deepEqual(destinosObtencion([e], new Map()), ["Ruta 218", "Ruta 222"])
  const mapa = new Map([["ruta 218", "Ruta 218"], ["ruta 222", "Ruta 222"]])
  const { perla } = parsearObtencion(e, nuevoContexto(), mapa, 4)
  assert.ok("vias" in perla)
  assert.equal(perla.vias[0].texto, "Salvaje: rutas 218 y 222.")
  assert.deepEqual(perla.vias[0].lugares, ["Ruta 218", "Ruta 222"])
})

test("los destinos solo se buscan en campos de juegos soportados de la primera plantilla", () => {
  const e = {
    titulo: "Ejemplo", revid: 1,
    wikitext: [
      "{{Localización|Rojo=* '''Salvaje:''' [[Monte Moon]], [[Ruta 45]].|azulJP=[[Isla sin soporte]]}}",
      "{{Localización|rojo=[[Ruta de otra plantilla]]}}",
      "{{Localización en otros videojuegos|xd=Como Pokémon oscuro en [[Isla Tempesta]].|ranger=[[Bosque sin soporte]]}}",
      "{{Localización en otros videojuegos|colosseum=[[Ciudad de otra plantilla]]}}",
    ].join("\n"),
  }
  assert.deepEqual(destinosObtencion([e], lugares), ["Monte Moon", "Isla Tempesta"])
})

test("Zubat: los candidatos de Salvaje en Rojo conservan los títulos canónicos", () => {
  const titulos = [
    "Monte Luna/Monte Moon", "Túnel de Roca/Túnel Roca", "Islas Espuma", "Ruta de la Victoria/Calle Victoria (Kanto)",
  ]
  const { mapa } = mapaLugares(titulos.map((titulo) => ({ titulo, slug: titulo })), new Map())
  const { rojo } = parsearObtencion(entrada("Zubat"), nuevoContexto(), mapa, 1)
  assert.ok("vias" in rojo)
  assert.deepEqual(rojo.vias.find(({ metodo }) => metodo === "salvaje")?.lugares, titulos)
})

test("la obtención resuelve mitades y redirecciones sin repetir el título canónico", () => {
  const e = {
    titulo: "Ejemplo", revid: 1,
    wikitext: "{{Localización|rojo=* '''Salvaje:''' [[Bahía vieja]], [[Monte Moon]], [[Monte Luna/Monte Moon]], [[Bahía]].}}",
  }
  const mapa = new Map([
    ["bahia vieja", "Bahía"], ["bahia", "Bahía"],
    ["monte moon", "Monte Luna/Monte Moon"], ["monte luna/monte moon", "Monte Luna/Monte Moon"],
  ])
  const { rojo } = parsearObtencion(e, nuevoContexto(), mapa, 1)
  assert.ok("vias" in rojo)
  assert.deepEqual(rojo.vias[0].lugares, ["Bahía", "Monte Luna/Monte Moon"])
})

test("Charmander: alias, Especial al modelo y respuesta inyectada", () => {
  const e = entrada("Charmander")
  const ctx = nuevoContexto()
  const r = parsearObtencion(e, ctx, lugares, 1)
  assert.deepEqual(r.azul, { igualQue: "rojo" })
  assert.equal((r.rojo as { estado: string }).estado, "sin_estructurar")
  const p = ctx.pendientes.find((x) => (x.entrada.juego as string) === "Rojo")!
  const vinetas = p.entrada.vinetas as { n: number; negrita: string }[]
  assert.equal(vinetas.length, 2)
  assert.equal(vinetas[0].negrita, "Especial")

  const vias: RespuestaVia[] = [
    { n: 1, metodo: "inicial", lugares: [], nivel: "5", condicion: null },
    { n: 2, metodo: "regalo", lugares: [], nivel: null, condicion: "Tras derrotar al Alto Mando" },
  ]
  const r2 = parsearObtencion(e, nuevoContexto(new Map([[p.id, vias]])), lugares, 1)
  assert.ok("vias" in r2.rojo)
  assert.equal(r2.rojo.vias[0].metodo, "inicial")
  assert.equal(r2.rojo.vias[0].nivel, "5")
  assert.match(r2.rojo.vias[1].texto, /^Especial: Regalo entregado/)
  assert.deepEqual(r2.azul, { igualQue: "rojo" })
  assert.deepEqual(r2.colosseum, { estado: "no_disponible" })
})

test("Charmander: métodos por código (intercambiar, Parque Compi)", () => {
  const r = parsearObtencion(entrada("Charmander"), nuevoContexto(), lugares, 1)
  assert.ok("vias" in r.oro)
  assert.deepEqual(r.oro.vias.map((v) => v.metodo), ["intercambio"])
  assert.deepEqual(r.plata, { igualQue: "oro" })
  assert.deepEqual(r.platino, { igualQue: "diamante" })
  assert.ok("vias" in r.diamante)
  assert.deepEqual(r.diamante.vias.map((v) => [v.metodo, v.condicion]), [["intercambio", null], ["otro", "Parque Compi"]])
})

test("Dratini en heartgold: caña buena por código y Especial al modelo", () => {
  const ctx = nuevoContexto()
  const r = parsearObtencion(entrada("Dratini"), ctx, lugares, 1)
  const p = ctx.pendientes.find((x) => x.entrada.juego === "Oro HeartGold")!
  const vinetas = p.entrada.vinetas as { n: number; negrita: string; candidatos: string[] }[]
  assert.ok(vinetas.length >= 1 && vinetas.every((v) => v.negrita === "Especial"))
  assert.equal(r.heartgold && "estado" in r.heartgold, true)

  const todas = vinetas.map((v) => ({ n: v.n, metodo: "otro", lugares: [], nivel: null, condicion: null }))
  const r2 = parsearObtencion(entrada("Dratini"), nuevoContexto(new Map([[p.id, todas]])), lugares, 1)
  assert.ok("vias" in r2.heartgold)
  const caña = r2.heartgold.vias[0]
  assert.equal(caña.metodo, "salvaje")
  assert.deepEqual(caña.lugares, ["Zona Safari (Johto)", "Guarida Dragón"])
  assert.equal(caña.condicion, "Pescando con caña buena")
  assert.deepEqual(r2.soulsilver, { igualQue: "heartgold" })
})

test("Dratini: alias fuera del catálogo y alias a otro juego", () => {
  const r = parsearObtencion(entrada("Dratini"), nuevoContexto(), lugares, 1)
  assert.equal((r.amarillo as { estado: string }).estado, "sin_estructurar")
  assert.deepEqual(r.rojofuego, { igualQue: "rojo" })
})

test("Rotom (Gen 4): juegos anteriores no_disponible", () => {
  const r = parsearObtencion(entrada("Rotom"), nuevoContexto(), lugares, 4)
  assert.deepEqual(r.rojo, { estado: "no_disponible" })
  assert.deepEqual(r.perla, { igualQue: "diamante" })
  assert.deepEqual(r.colosseum, { estado: "no_disponible" })
})

test("sin plantilla Localización", () => {
  const r = parsearObtencion({ titulo: "X", revid: 1, wikitext: "nada" }, nuevoContexto(), lugares, 2)
  assert.deepEqual(r.rojo, { estado: "no_disponible" })
  assert.deepEqual(r.oro, { estado: "sin_datos_en_origen" })
})
