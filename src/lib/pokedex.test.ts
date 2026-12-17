import assert from "node:assert/strict"
import { test } from "node:test"
import { entradasPokedex } from "./pokedex"

const entradas = entradasPokedex("esmeralda")

test("Esmeralda conserva el orden nacional y los números de Hoenn", () => {
  assert.equal(entradas.length, 386)
  assert.equal(entradas.filter(e => e.regional !== null).length, 202)
  assert.equal(entradas[251].nacional, 252)
  assert.equal(entradas[251].regional, 1)
})

test("Kecleon conserva sus vías, atributos y estadísticas en Esmeralda", () => {
  const kecleon = entradas[351]
  assert.equal(kecleon.nacional, 352)
  assert.equal(kecleon.regional, 145)
  assert.equal(kecleon.categoria, "Camaleónico")
  assert.equal(kecleon.obtencion.length, 2)
  assert.match(kecleon.obtencion[1].condicion ?? "", /Detector Devon/)
  assert.equal(kecleon.evolucion, null)
  assert.equal(kecleon.stats?.defensaEsp, 120)
  assert.deepEqual(kecleon.atributos.find(a => a.dt === "Tamaño"), { dt: "Tamaño", dd: "1,0 m · 22,0 kg" })
})

test("Eevee tiene cinco evoluciones en Esmeralda", () => {
  const etapa = entradas[132].evolucion?.[1]
  assert.equal(etapa?.length, 5)
  assert.match(etapa.find(e => e.nombre === "Vaporeon")?.condicion ?? "", /Piedra agua/)
})

test("Colosseum solo tiene Pokédex nacional", () => {
  assert.ok(entradasPokedex("colosseum").every(e => e.regional === null))
})

test("las vías con lugares los traen enlazados para el panel", () => {
  const kecleon = entradasPokedex("esmeralda").find(e => e.nacional === 352)!
  const via = kecleon.obtencion[0]
  assert.equal(via.metodo, "Salvaje")
  assert.ok(via.lugares?.some(l => l.nombre === "Ruta 118" && l.href === "/esmeralda/lugares/ruta-118"))
})
