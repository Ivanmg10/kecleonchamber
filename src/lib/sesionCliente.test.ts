import assert from "node:assert/strict"
import { test } from "node:test"
import { textoAviso, tieneSesion } from "./sesionCliente"

test("solo reconoce la cookie exacta con valor", () => {
  assert.equal(tieneSesion(""), false)
  assert.equal(tieneSesion("kc-con-clave=1"), true)
  assert.equal(tieneSesion("a=b; kc-con-clave=1"), true)
  assert.equal(tieneSesion("kc-con-clave="), false)
  assert.equal(tieneSesion("xkc-con-clave=1"), false)
})

test("el aviso concuerda con el número de marcas", () => {
  assert.equal(textoAviso(1), "Tienes 1 marca sin guardar. Si cierras sesión, se pierde.")
  assert.equal(textoAviso(3), "Tienes 3 marcas sin guardar. Si cierras sesión, se pierden.")
})
