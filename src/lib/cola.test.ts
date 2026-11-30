import assert from "node:assert/strict"
import { test } from "node:test"
import { aplicar, CLAVE_COLA, confirmar, encolar, leerCola } from "./cola"
import type { ClaveJuego } from "./juegos"

const vacio = { captura: [], vencido: [], recogido: [] }
const op = (valor: boolean, clave = "25", juego: ClaveJuego = "esmeralda") => ({ juego, tipo: "captura" as const, clave, valor })

test("leerCola: ausente, JSON roto o que no es lista dan []", () => {
  assert.deepEqual(leerCola({ getItem: () => null }), [])
  assert.deepEqual(leerCola({ getItem: () => "{no es json" }), [])
  assert.deepEqual(leerCola({ getItem: () => '{"a":1}' }), [])
})

test("leerCola descarta entradas mal formadas y respeta las buenas", () => {
  const buena = { ...op(true), id: "a" }
  const guardado = JSON.stringify([buena, { ...op(true), clave: "X", id: "b" }, { ...op(true) }, 3])
  assert.deepEqual(leerCola({ getItem: (k) => (k === CLAVE_COLA ? guardado : null) }), [buena])
})

test("encolar añade al final con un id nuevo y no toca la cola original", () => {
  const a = encolar([], op(true, "1"))
  const b = encolar(a, op(true, "2"))
  assert.equal(a.length, 1)
  assert.deepEqual(b.map((o) => o.clave), ["1", "2"])
  assert.notEqual(b[0].id, b[1].id)
})

test("confirmar quita solo las enviadas", () => {
  const c = encolar(encolar(encolar([], op(true, "1")), op(true, "2")), op(true, "3"))
  assert.deepEqual(confirmar(c, [c[0].id, c[2].id]).map((o) => o.clave), ["2"])
  assert.equal(confirmar(c, []).length, 3)
})

test("aplicar respeta el orden: desmarcar tras marcar y marcar tras desmarcar", () => {
  const c1 = encolar(encolar([], op(true)), op(false))
  assert.equal(aplicar(vacio, c1, "esmeralda").captura.has("25"), false)
  const c2 = encolar(encolar([], op(false)), op(true))
  assert.equal(aplicar(vacio, c2, "esmeralda").captura.has("25"), true)
})

test("aplicar parte de lo del servidor y quita lo desmarcado", () => {
  const base = { captura: ["1", "25"], vencido: [], recogido: ["pocion"] }
  const r = aplicar(base, encolar([], op(false, "25")), "esmeralda")
  assert.deepEqual([...r.captura], ["1"])
  assert.deepEqual([...r.recogido], ["pocion"])
  assert.deepEqual(base.captura, ["1", "25"])
})

test("aplicar no mezcla las operaciones de otro juego", () => {
  const c = encolar(encolar([], op(true, "25", "esmeralda")), op(true, "6", "rubi"))
  assert.deepEqual([...aplicar(vacio, c, "esmeralda").captura], ["25"])
  assert.deepEqual([...aplicar(vacio, c, "rubi").captura], ["6"])
})
