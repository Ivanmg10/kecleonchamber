import assert from "node:assert/strict"
import { test } from "node:test"
import { JUEGOS, juego, juegosDeAbreviatura } from "../../data/juegos"

test("juegosDeAbreviatura devuelve las claves en orden", () => {
  assert.deepEqual(juegosDeAbreviatura("RAAm"), ["rojo", "azul", "amarillo"])
})

test("juegosDeAbreviatura devuelve null si no existe o difiere en mayúsculas", () => {
  assert.equal(juegosDeAbreviatura("ROZA"), null)
  assert.equal(juegosDeAbreviatura("rze"), null)
})

test("juego busca por clave", () => {
  assert.equal(juego("heartgold").claveLocalizacion, "oro heartgold")
  assert.throws(() => juego("nope" as never), /Juego desconocido: nope/)
})

test("catálogo: 23 juegos y generaciones 1-5", () => {
  assert.equal(JUEGOS.length, 23)
  assert.ok(JUEGOS.every((j) => j.gen >= 1 && j.gen <= 5))
})
