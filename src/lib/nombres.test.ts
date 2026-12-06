import assert from "node:assert/strict"
import { test } from "node:test"
import { cifra, nombreGrupoHuevo, numero3, ORDEN_TIPOS, precio, TIPOS, tiposDeGen } from "./nombres"

test("los tipos siguen el catálogo y su disponibilidad por generación", () => {
  assert.deepEqual(tiposDeGen(2), ORDEN_TIPOS)
  assert.equal(ORDEN_TIPOS.length, 17)
  assert.equal(tiposDeGen(1).length, 15)
  assert.ok(!tiposDeGen(1).includes("acero") && !tiposDeGen(1).includes("siniestro"))
  assert.deepEqual(TIPOS.desconocido, { nombre: "???", color: "#68A090", tinta: "#111511" })
})

test("formatea el número nacional y conserva las claves de grupo desconocidas", () => {
  assert.equal(numero3(4), "#004")
  assert.equal(numero3(1024), "#1024")
  assert.equal(nombreGrupoHuevo("agua-1"), "Agua 1")
  assert.equal(nombreGrupoHuevo("otro-grupo"), "otro-grupo")
})

test("formatea cifras de cuatro o más dígitos y precios en español", () => {
  assert.equal(cifra(1400), "1.400")
  assert.equal(cifra(15000), "15.000")
  assert.equal(precio(3000, "pm"), "3.000 ₽")
})
