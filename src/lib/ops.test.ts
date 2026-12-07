import assert from "node:assert/strict"
import { test } from "node:test"
import { validarOps } from "./ops"

const buena = { juego: "esmeralda", tipo: "captura", clave: "25", valor: true }

test("validarOps acepta una operación correcta", () => {
  const r = validarOps([buena])
  assert.ok(r.ok)
  if (r.ok) assert.deepEqual(r.ops, [buena])
})

test("validarOps acepta 200 y rechaza 201", () => {
  assert.equal(validarOps(Array.from({ length: 200 }, () => buena)).ok, true)
  assert.equal(validarOps(Array.from({ length: 201 }, () => buena)).ok, false)
})

test("validarOps rechaza lo que no es una lista o está vacía", () => {
  assert.equal(validarOps([]).ok, false)
  assert.equal(validarOps(undefined).ok, false)
  assert.equal(validarOps({ ...buena }).ok, false)
})

test("validarOps rechaza juego desconocido, tipo raro, clave con mayúsculas o larga, y valor no booleano", () => {
  assert.equal(validarOps([{ ...buena, juego: "kalos" }]).ok, false)
  assert.equal(validarOps([{ ...buena, tipo: "otro" }]).ok, false)
  assert.equal(validarOps([{ ...buena, clave: "Poción" }]).ok, false)
  assert.equal(validarOps([{ ...buena, clave: "A" }]).ok, false)
  assert.equal(validarOps([{ ...buena, clave: "" }]).ok, false)
  assert.equal(validarOps([{ ...buena, clave: "a".repeat(121) }]).ok, false)
  assert.equal(validarOps([{ ...buena, valor: "true" }]).ok, false)
  assert.equal(validarOps([{ ...buena, valor: 1 }]).ok, false)
  assert.equal(validarOps([null]).ok, false)
  assert.equal(validarOps([buena, { ...buena, clave: "X" }]).ok, false)
})

test("validarOps quita campos de más", () => {
  const r = validarOps([{ ...buena, extra: "x" }])
  assert.ok(r.ok)
  if (r.ok) assert.deepEqual(r.ops, [buena])
})

test("validarOps admite claves de 120 caracteres y marcas del lugar con el slug más largo", () => {
  const slug = "guarida-magma-pokemon-rubi-y-pokemon-rubi-omega-guarida-aqua-pokemon-zafiro-y-pokemon-esmeralda"
  assert.equal(validarOps([{ ...buena, clave: "a".repeat(120) }]).ok, true)
  assert.equal(validarOps([{ ...buena, tipo: "recogido", clave: `${slug}-99` }]).ok, true)
})
