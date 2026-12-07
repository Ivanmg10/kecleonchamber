import assert from "node:assert/strict"
import { test } from "node:test"
import { enJuego, esMarca } from "@data/enJuego"
import { JUEGOS_CRIA, padresPosibles, puedeCriarAntes, restriccion } from "./cria"
import { fichaMovimiento, fichaPokemon, indicePorSlug, tablaMt } from "./datos"

test("la cría existe en los juegos principales de Gen II a V", () => {
  for (const juego of ["oro", "esmeralda", "platino", "negro2"] as const) assert.ok(JUEGOS_CRIA(juego))
  for (const juego of ["rojo", "colosseum", "xd", "battle-revolution"] as const) assert.ok(!JUEGOS_CRIA(juego))
})

test("Charmander tiene padres compatibles por nivel para Danza dragón", () => {
  const p = fichaPokemon("charmander")
  const m = fichaMovimiento("danza-dragon")
  assert.ok(p && m)
  const padres = padresPosibles(p, m, "esmeralda", indicePorSlug(), fichaPokemon, tablaMt())
  assert.equal(padres[0]?.slug, "altaria")
  assert.deepEqual(padres[0]?.via, { tipo: "nivel", nivel: 40 })
  assert.equal(padres.find(({ slug }) => slug === "dratini")?.via.tipo, "huevo")
  assert.ok(padres.every(({ slug, compartidos, otros }) => slug !== "ditto"
    && compartidos.length && ![...compartidos, ...otros].includes("desconocido")))
})

test("Voltorb no hereda y Tauros solo cría con Ditto", () => {
  const voltorb = fichaPokemon("voltorb")
  const tauros = fichaPokemon("tauros")
  assert.ok(voltorb && tauros)
  assert.equal(restriccion(voltorb, 3, fichaPokemon), "no-hereda")
  assert.equal(restriccion(tauros, 3, fichaPokemon), "solo-macho")
})

test("Pichu puede heredar Deseo de Togetic en Esmeralda", () => {
  const p = fichaPokemon("pichu")
  const m = fichaMovimiento("deseo")
  assert.ok(p && m)
  const padres = padresPosibles(p, m, "esmeralda", indicePorSlug(), fichaPokemon, tablaMt())
  assert.deepEqual(padres.find(({ slug }) => slug === "togetic")?.via, { tipo: "nivel", nivel: 31 })
  assert.equal(restriccion(p, 3, fichaPokemon), null)
})

test("Volbeat puede heredar Relevo de Ledyba en Esmeralda", () => {
  const p = fichaPokemon("volbeat")
  const m = fichaMovimiento("relevo")
  assert.ok(p && m)
  assert.equal(restriccion(p, 3, fichaPokemon), null)
  const padres = padresPosibles(p, m, "esmeralda", indicePorSlug(), fichaPokemon, tablaMt())
  assert.deepEqual(padres.find(({ slug }) => slug === "ledyba")?.via, { tipo: "nivel", nivel: 29 })
})

test("Nidoran♂ puede heredar movimientos huevo y Tyrogue solo cría con Ditto", () => {
  const nidoran = fichaPokemon("nidoran-macho")
  const tyrogue = fichaPokemon("tyrogue")
  assert.ok(nidoran && tyrogue)
  assert.equal(restriccion(nidoran, 3, fichaPokemon), null)
  assert.equal(restriccion(tyrogue, 3, fichaPokemon), "solo-macho")
})

test("Carámbano en Esmeralda conserva los padres por huevo y evita enlaces circulares", () => {
  const p = fichaPokemon("seel")
  const m = fichaMovimiento("carambano")
  assert.ok(p && m)
  const padres = padresPosibles(p, m, "esmeralda", indicePorSlug(), fichaPokemon, tablaMt())
  const seel = padres.find(({ slug }) => slug === "seel")
  const swinub = padres.find(({ slug }) => slug === "swinub")
  assert.ok(seel && swinub)
  assert.ok(padres.every(({ via }) => via.tipo === "huevo"))
  assert.equal(puedeCriarAntes(seel.slug, p.slug, []), false)
  assert.equal(puedeCriarAntes(swinub.slug, p.slug, [swinub.slug]), false)
  assert.equal(puedeCriarAntes(swinub.slug, p.slug, []), true)
})

test("una marca en el aprendizaje del movimiento no da padres", () => {
  const p = fichaPokemon("charmander")
  const m = fichaMovimiento("danza-dragon")
  assert.ok(p && m)
  assert.ok(esMarca(enJuego(m.aprenden, "rojo")))
  assert.deepEqual(padresPosibles(p, m, "rojo", indicePorSlug(), fichaPokemon, tablaMt()), [])
})
