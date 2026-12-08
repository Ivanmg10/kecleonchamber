import assert from "node:assert/strict"
import { test } from "node:test"
import { celdaEnLamina, laminaPared } from "./pared"

test("celdaEnLamina calcula la columna y la fila", () => {
  assert.deepEqual(celdaEnLamina(1), { c: 0, f: 0 })
  assert.deepEqual(celdaEnLamina(32), { c: 31, f: 0 })
  assert.deepEqual(celdaEnLamina(33), { c: 0, f: 1 })
  assert.deepEqual(celdaEnLamina(649), { c: 8, f: 20 })
})

test("laminaPared devuelve la ruta pública versionada", () => {
  assert.equal(laminaPared(3), "/pared/v1/gen-3.png")
})
