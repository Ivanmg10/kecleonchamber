import assert from "node:assert/strict"
import { test } from "node:test"
import { FORMAS, formaPorTexto } from "./formas"

test("formaPorTexto: gana la clave más larga", () => {
  assert.equal(formaPorTexto("kyurem", "Kyurem blanco")?.slug, "kyurem-blanco")
  assert.equal(formaPorTexto("kyurem", "Kyurem")?.slug, "kyurem")
  assert.equal(formaPorTexto("wormadam", "Tronco arena")?.slug, "wormadam-arena")
  assert.equal(formaPorTexto("deoxys", "Forma Velocidad")?.pokeapi, "deoxys-speed")
  assert.equal(formaPorTexto("rotom", "Rotom Frío")?.slug, "rotom-frio")
  assert.equal(formaPorTexto("deoxys", "Tipos de la forma estéreo"), null)
  assert.equal(formaPorTexto("pikachu", "Forma ataque"), null)
})

test("FORMAS: una base por especie, la primera", () => {
  for (const [especie, formas] of Object.entries(FORMAS)) {
    assert.equal(formas.filter((f) => f.base).length, 1, especie)
    assert.ok(formas[0].base, especie)
    assert.equal(formas[0].slug, especie)
  }
  assert.equal(FORMAS.landorus[1].slug, "landorus-totem")
})
