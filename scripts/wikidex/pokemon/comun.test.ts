import assert from "node:assert/strict"
import { test } from "node:test"
import { claseEnGen, juegosDeSufijo, normalizarTipo } from "./comun"

test("juegosDeSufijo", () => {
  assert.deepEqual(juegosDeSufijo("PtHGSS"), { juegos: ["platino", "heartgold", "soulsilver"], forma: null })
  assert.deepEqual(juegosDeSufijo("E (forma velocidad)"), { juegos: ["esmeralda"], forma: "forma velocidad" })
  assert.deepEqual(juegosDeSufijo("G4")?.juegos, ["diamante", "perla", "platino", "heartgold", "soulsilver"])
  assert.equal(juegosDeSufijo("USUL (blanco)"), null)
  assert.equal(juegosDeSufijo("ROZA"), null)
  assert.equal(juegosDeSufijo("G8"), null)
  assert.equal(juegosDeSufijo("ROZA (forma normal)"), null)
})

test("normalizarTipo", () => {
  assert.equal(normalizarTipo("[[Tipo Eléctrico|Eléctrico]]"), "electrico")
  assert.equal(normalizarTipo("Psíquico"), "psiquico")
  assert.equal(normalizarTipo("???"), "desconocido")
  assert.equal(normalizarTipo("Hada"), "hada")
  assert.equal(normalizarTipo("belleza"), null)
})

test("claseEnGen", () => {
  assert.equal(claseEnGen("siniestro", "fisico", 3), "especial")
  assert.equal(claseEnGen("siniestro", "fisico", 4), "fisico")
  assert.equal(claseEnGen("normal", "estado", 2), "estado")
  assert.equal(claseEnGen("volador", "especial", 3), "fisico")
})
