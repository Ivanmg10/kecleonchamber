import assert from "node:assert/strict"
import { test } from "node:test"
import { construirAlias, nombresAResolver, resolverObjeto } from "./alias"

test("resuelve nombres directos, códigos y redirecciones a objetos", () => {
  const { mapa } = construirAlias([
    { slug: "pepita-de-oro", titulo: "Pepita de Oro", nombre: "Pepita de Oro", nombreHispano: null, mt: null, extra: [] },
    { slug: "antidoto", titulo: "Antídoto (objeto)", nombre: "Antídoto", nombreHispano: null, mt: null, extra: [] },
    { slug: "cura-total", titulo: "Curación Total/Cura Total", nombre: "Cura Total", nombreHispano: "Curación Total", mt: null, extra: [] },
    { slug: "mt01", titulo: "MT001", nombre: "MT01", nombreHispano: null, mt: "MT01", extra: [] },
  ], new Map([
    ["Pepita", "Pepita de Oro"],
    ["Antídoto", "Antídoto (desambiguación)"],
    ["Muñeco de Pichu", "Muñeco"],
    ["Cura total", "Pepita de Oro"],
  ]))
  const resolver = (nombre: string, slug: string | null = null) => resolverObjeto(mapa, { nombre, slug })
  assert.equal(resolver("Pepita"), "pepita-de-oro")
  assert.equal(resolver("Antídoto"), "antidoto")
  assert.equal(resolver("Cura total"), "cura-total")
  assert.equal(resolver("MT01"), "mt01")
  assert.equal(resolver("mt01"), "mt01")
  assert.equal(resolver("MT001"), "mt01")
  assert.equal(resolver("Muñeco de Pichu"), null)
  assert.equal(resolver("Sin nombre", "mt01"), "mt01")
})

test("retira la clave directa compartida aunque exista una redirección", () => {
  const { mapa, ambiguas } = construirAlias([
    { slug: "uno", titulo: "Uno", nombre: "Uno", nombreHispano: null, mt: null, extra: ["Coin-ci.de"] },
    { slug: "dos", titulo: "Dos", nombre: "Dos", nombreHispano: null, mt: null, extra: ["COÍNCIDE"] },
  ], new Map([["Coincide", "Uno"]]))
  assert.deepEqual(ambiguas, ["coincide"])
  assert.equal(resolverObjeto(mapa, { nombre: "Coincide", slug: null }), null)
})

test("filtra las consultas por títulos completos y sus mitades, con normalizar", () => {
  assert.deepEqual(nombresAResolver(
    ["cura total", "CURACION TOTAL", "Curación Total/Cura Total", "Antídoto", "Antídoto", "Pepita de oro"],
    ["Curación Total/Cura Total", "Antídoto (objeto)", "Pepita de Oro"],
  ), ["Antídoto"])
})
