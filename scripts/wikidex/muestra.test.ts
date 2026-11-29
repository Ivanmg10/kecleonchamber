import assert from "node:assert/strict"
import { test } from "node:test"
import { renderMuestra } from "./muestra"

const filas = Array.from({ length: 50 }, (_, i) => ({ titulo: `Página ${i}`, datos: { i } }))

test("misma semilla, mismo HTML; otra semilla, otro HTML", () => {
  assert.equal(renderMuestra("pokemon", filas, { semilla: 7 }), renderMuestra("pokemon", filas, { semilla: 7 }))
  assert.notEqual(renderMuestra("pokemon", filas, { semilla: 7 }), renderMuestra("pokemon", filas, { semilla: 8 }))
})

test("elige n filas sin repetir", () => {
  const html = renderMuestra("pokemon", filas)
  assert.ok(html.includes("(20 de 50)"))
  const titulos = html.match(/>Página \d+</g) ?? []
  assert.equal(new Set(titulos).size, 20)
})

test("enlace a WikiDex", () => {
  const html = renderMuestra("lugares", [{ titulo: "Ruta 104", datos: 1 }])
  assert.ok(html.includes("https://www.wikidex.net/wiki/Ruta_104"))
})

test("escapa el HTML de los datos", () => {
  const html = renderMuestra("pokemon", [{ titulo: "X", datos: "<script>" }])
  assert.ok(html.includes("&lt;script&gt;"))
  assert.ok(!html.includes("<script>"))
})

test("con menos filas que n entran todas", () => {
  const html = renderMuestra("pokemon", filas.slice(0, 3))
  assert.ok(html.includes("(3 de 3)"))
})
