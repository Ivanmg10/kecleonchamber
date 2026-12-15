import assert from "node:assert/strict"
import { test } from "node:test"
import { coincideLugar, gruposPorRegion, nombreRegion, type FilaLugar } from "./listaLugares"

test("el filtro busca números, nombres sin tildes y nombres hispanos", () => {
  const monte = { nombre: "Monte Luna", nombreHispano: "Monte Moon" }
  assert.equal(coincideLugar({ nombre: "Ruta 12", nombreHispano: null }, "12"), true)
  assert.equal(coincideLugar({ nombre: "Cueva Unión", nombreHispano: null }, "union"), true)
  assert.equal(coincideLugar(monte, "moon"), true)
  assert.equal(coincideLugar(monte, "zzz"), false)
  assert.equal(coincideLugar(monte, ""), true)
})

const kanto: FilaLugar = {
  slug: "ruta-1", nombre: "Ruta 1", nombreHispano: null, region: "kanto", imagen: null, resumen: { tipo: "vacio" },
}
const johto: FilaLugar = { ...kanto, slug: "ruta-29", nombre: "Ruta 29", region: "johto" }
const todas = [kanto, johto]

test("la región principal va primero y una región única no necesita subgrupos", () => {
  assert.deepEqual(gruposPorRegion(todas, todas, "johto")?.map(g => g.region), ["johto", "kanto"])
  assert.equal(gruposPorRegion([johto], [johto], "johto"), null)
  assert.equal(nombreRegion("johto"), "Johto")
})

test("el filtro conserva el subgrupo visible y omite el vacío", () => {
  assert.deepEqual(gruposPorRegion(todas, [kanto], "johto"), [{ region: "kanto", filas: [kanto] }])
})
