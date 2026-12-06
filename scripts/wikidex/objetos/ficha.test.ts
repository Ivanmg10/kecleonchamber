import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import type { MtJson } from "../../../data/tipos"
import { cargarPokeApi } from "../pokemon/pokeapi"
import { infoboxDe, leerFicha, leerMt } from "./ficha"

const mtJson: MtJson = JSON.parse(readFileSync(path.join(__dirname, "../../../data/mt.json"), "utf8"))

function fixture(archivo: string): string {
  return readFileSync(path.join(__dirname, "../fixtures", archivo + ".wikitext"), "utf8").replace(/\r/g, "")
}

function ficha(archivo: string) {
  const infobox = infoboxDe(fixture(archivo))
  assert(infobox)
  return infobox
}

test("reconoce los infobox de MT y objeto clave aunque el nombre incluya un carácter invisible", () => {
  assert.equal(ficha("MT001").tipo, "mt")
  assert.equal(ficha("Bici").tipo, "objeto clave")
  assert.equal(infoboxDe("{{Objeto clave\u200e|nombre=Bici}}")?.tipo, "objeto clave")
})

test("lee la ficha de Poción y el sprite de Piedra Trueno", async () => {
  const api = await cargarPokeApi(path.join(__dirname, "../pokemon/fixtures/pokeapi"))
  const pocion = leerFicha("Poción", fixture("Poción"), 1, api)
  assert.equal(pocion.nombre, "Poción")
  assert.equal(pocion.nombreHispano, null)
  assert.equal(pocion.nombreIngles, "Potion")
  assert.equal(pocion.categoria, "Pociones")
  assert.equal(pocion.slugBase, "pocion")
  assert.match(pocion.descripcion, /^La Poción, .* introducida en la primera generación\.$/)
  assert.equal(leerFicha("Piedra Trueno", fixture("Piedra_Trueno"), 1, api).sprite, "thunder-stone")
})

test("quita el sufijo (objeto) de los nombres de ficha", async () => {
  const api = await cargarPokeApi(path.join(__dirname, "../pokemon/fixtures/pokeapi"))
  const wikitexto = fixture("Pokébola_Poké_Ball__objeto_")
  for (const titulo of ["Pokébola/Poké Ball (objeto)", "Pokébola (objeto)/Poké Ball (objeto)"]) {
    const { nombre, nombreHispano, slugBase } = leerFicha(titulo, wikitexto, 1, api)
    assert.deepEqual({ nombre, nombreHispano, slugBase }, { nombre: "Poké Ball", nombreHispano: "Pokébola", slugBase: "poke-ball" })
  }
})

test("lee el código, movimiento y precios de MT001", () => {
  const mt = leerMt("MT001", ficha("MT001").campos, mtJson)
  assert(mt)
  assert.equal(mt.codigo, "MT01")
  assert.equal(mt.movimiento["1"], "megapuno")
  assert.deepEqual(mt.precio["1"], { compra: 3000, venta: 1500 })
  assert.equal(mt.precio["5"], undefined)
})

test("lee las medallas de MO03 y aplica las excepciones de cada juego", () => {
  const mo = leerMt("MO03", ficha("MO03").campos, mtJson)
  assert(mo)
  assert.equal(mo.medalla.rojo, "Medalla Alma")
  assert.equal(mo.medalla.rojofuego, "Medalla Alma")
  assert.equal(mo.medalla.rubi, "Medalla Equilibrio")
  assert.equal(mo.medalla.diamante, "Medalla Reliquia")
  assert.equal(mo.medalla.platino, "Medalla Ciénaga")
  assert.equal(mo.medalla.heartgold, "Medalla Niebla")
  assert.equal(mo.medalla.negro, undefined)
})
