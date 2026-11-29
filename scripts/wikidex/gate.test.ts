import assert from "node:assert/strict"
import { test } from "node:test"
import { registrarComprobaciones } from "./comprobaciones"
import { ejecutarGate, limpiarRegistro, registrar } from "./gate"

test("una comprobación con errores hace fallar el gate", async (t) => {
  const log = t.mock.method(console, "log", () => {})
  limpiarRegistro()
  registrar("falsa", () => ["x"])
  assert.equal(await ejecutarGate(), 1)
  assert.deepEqual(log.mock.calls.map((c) => c.arguments[0]), ["✗ falsa", "  - x", "Gate: 1 errores en 1 comprobaciones"])
})

test("el catálogo de juegos pasa el gate", async (t) => {
  const log = t.mock.method(console, "log", () => {})
  limpiarRegistro()
  registrarComprobaciones()
  assert.equal(await ejecutarGate(), 0)
  assert.equal(log.mock.calls[0].arguments[0], "Gate OK (1 comprobaciones)")
})
