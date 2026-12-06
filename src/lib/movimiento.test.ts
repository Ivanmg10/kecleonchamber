import assert from "node:assert/strict"
import { test } from "node:test"
import { esMarca } from "@data/enJuego"
import { fichaMovimiento, indicePorSlug, tablaMt } from "./datos"
import { aprendenEn, efectoEn, numeroMt, ppMax } from "./movimiento"

test("Lanzallamas ordena por nivel y resuelve igualQue y las marcas", () => {
  const ficha = fichaMovimiento("lanzallamas")
  assert.ok(ficha)
  const porSlug = indicePorSlug()
  const rojo = aprendenEn(ficha, "rojo", porSlug)
  assert.ok(!esMarca(rojo))
  assert.deepEqual(rojo.nivel.slice(0, 2), [
    { slug: "vulpix", nacional: 37, nombre: "Vulpix", nivel: 35 },
    { slug: "charmander", nacional: 4, nombre: "Charmander", nivel: 38 },
  ])
  assert.deepEqual(rojo.nivel.map((fila) => fila.nivel), [35, 38, 42, 46, 50, 54, 55])
  assert.deepEqual(aprendenEn(ficha, "azul", porSlug), rojo)
  assert.deepEqual(aprendenEn(ficha, "colosseum", porSlug), { estado: "sin_datos_en_origen" })
})

test("busca el código MT del grupo de Negro y Colosseum no tiene grupo", () => {
  const mt = tablaMt()
  assert.equal(numeroMt("lanzallamas", "negro", mt), "MT35")
  assert.equal(numeroMt("lanzallamas", "colosseum", mt), null)
})

test("calcula los PP máximos y el efecto por tramo de generaciones", () => {
  assert.equal(ppMax(15), 24)
  assert.equal(ppMax(5), 8)
  const ficha = fichaMovimiento("lanzallamas")
  assert.ok(ficha)
  assert.equal(efectoEn(ficha.efecto, 5), ficha.efecto[0].texto)
  assert.equal(efectoEn(ficha.efecto, 6), null)
  assert.equal(efectoEn([{ desde: 5, hasta: null, texto: "Desde Gen V" }], 5), "Desde Gen V")
})
