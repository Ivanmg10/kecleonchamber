import assert from "node:assert/strict"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import { comprobarTextoVisible, registrarComprobaciones } from "./comprobaciones"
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
  // Sin datos de Pokémon en esa carpeta: aquí solo importa que el catálogo no falle.
  registrarComprobaciones(path.join(os.tmpdir(), "wikidex-sin-datos"))
  await ejecutarGate()
  const salida = log.mock.calls.map((c) => c.arguments[0])
  assert.ok(!salida.includes("✗ catálogo de juegos"))
  assert.ok(salida.includes("✗ pokémon · datos"))
})

test("el gate encuentra restos de wikitexto en campos y listas de texto", () => {
  const restos = ["{{", "}}", "[[", "]]", "{|", "Destino|Etiqueta", "[https://example.com", "&bull;", "&#8594;", "( )",
    "X , Y", "X .", "X, , Y", "X: , Y", "rutas y"]
  const errores = comprobarTextoVisible({ textos: restos }, "ejemplo")
  for (const i of restos.keys()) assert.ok(errores.some((error) => error.startsWith(`ejemplo.textos[${i}]:`)))
  assert.deepEqual(comprobarTextoVisible("Una pausa ...", "ejemplo"), [])
  assert.deepEqual(comprobarTextoVisible("El túnel une varias rutas y sirve de atajo", "lugares/via-subterranea.json.descripcion"), [])
  assert.equal(comprobarTextoVisible("El túnel une varias rutas y sirve de atajo ()", "lugares/via-subterranea.json.descripcion").length, 1)
})
