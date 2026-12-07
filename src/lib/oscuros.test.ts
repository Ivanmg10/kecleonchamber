import assert from "node:assert/strict"
import { test } from "node:test"
import { fichaLugar, fichaPokemon, indiceLugares, indicePokemon, slugDeLugar } from "./datos"
import { nombreEntrenador, oscurosDe, type JuegoOscuros } from "./oscuros"

const fichas = indicePokemon().map(({ slug }) => fichaPokemon(slug)).filter((ficha) => ficha !== null)

function oscuros(k: JuegoOscuros) {
  const lugares = indiceLugares().filter(({ juegos }) => juegos.includes(k))
    .map(({ slug }) => fichaLugar(slug)).filter((ficha) => ficha !== null)
  return oscurosDe(k, fichas, lugares, slugDeLugar)
}

test("Orre combina entrenadores y obtención sin repetir especies y en orden nacional", () => {
  for (const [k, total] of [["colosseum", 48], ["xd", 82]] as const) {
    const lista = oscuros(k)
    assert.equal(lista.length, total)
    assert.equal(new Set(lista.map(({ nacional }) => nacional)).size, total)
    const numeros = lista.map(({ nacional }) => nacional)
    assert.deepEqual(numeros, [...numeros].sort((a, b) => a - b))
  }
})

test("Furret conserva las posiciones de Cail en Pueblo Pirita y no sale como oscuro en XD", () => {
  const furret = oscuros("colosseum").find(({ slug }) => slug === "furret")
  assert.ok(furret)
  const pirita = furret.apariciones.filter(({ lugar }) => lugar === "pueblo-pirita")
  assert.deepEqual(pirita.map(({ n }) => n), [15, 18, 20, 22])
  assert.equal(pirita[0].lugarNombre, "Pueblo Pirita")
  assert.ok(pirita[0].entrenador)
  assert.equal(nombreEntrenador(pirita[0].entrenador), "Granuja Cail")
  assert.ok(!oscuros("xd").some(({ slug }) => slug === "furret"))
})

test("Ledian conserva Ataque oscuro como movimiento sin slug y sigue el orden de los lugares", () => {
  const ledian = oscuros("colosseum").find(({ slug }) => slug === "ledian")
  assert.ok(ledian)
  const basix = ledian.apariciones.find(({ lugar }) => lugar === "basix")
  assert.ok(basix)
  assert.ok(basix.movimientos.some(({ nombre, slug }) => nombre === "Ataque oscuro" && slug === null))
  const slugs = ledian.apariciones.map(({ lugar }) => lugar)
  assert.deepEqual([...new Set(slugs)], indiceLugares().map(({ slug }) => slug).filter((slug) => slugs.includes(slug)))
})

test("Dunsparce solo tiene apariciones con entrenador en Colosseum", () => {
  const dunsparce = oscuros("colosseum").find(({ slug }) => slug === "dunsparce")
  assert.ok(dunsparce)
  assert.ok(dunsparce.apariciones.length > 0)
  assert.ok(dunsparce.apariciones.every(({ entrenador }) => entrenador !== null))
})

test("la obtención conserva el lugar y el texto de Shuckle y Salamence sin inventar un entrenador", () => {
  for (const [k, slug, lugar, texto] of [
    ["colosseum", "shuckle", "Coliseo Minérea", "Pokémon oscuro: Coliseo Minérea"],
    ["xd", "salamence", "Isla Tempesta", "Arrebatar a Igno en Isla Tempesta"],
  ] as const) {
    const oscuro = oscuros(k).find((p) => p.slug === slug)
    assert.ok(oscuro)
    assert.equal(oscuro.apariciones.length, 1)
    assert.equal(oscuro.apariciones[0].lugar, slugDeLugar(lugar, k))
    assert.equal(oscuro.apariciones[0].entrenador, null)
    assert.equal(oscuro.apariciones[0].texto, texto)
  }
})
