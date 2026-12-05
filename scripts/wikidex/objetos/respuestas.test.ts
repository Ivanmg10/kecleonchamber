import assert from "node:assert/strict"
import { test } from "node:test"
import { validarBloque } from "./respuestas"

test("valida las vías del objeto devuelto por el modelo", () => {
  const validar = validarBloque({ objeto: "MT01", juegos: "rojo", vinetas: [
    { i: 1, texto: "Por 3.000 fichas en el Casino.", candidatos: ["Casino"] },
  ] })
  const via = { i: 1, metodo: "canje", lugares: ["Casino"], precio: 3000, moneda: "fichas", condicion: null }
  assert.deepEqual(validar({ id: "objeto:1", vias: [via] }), { ok: true, valor: [via] })
  for (const vias of [
    [], [via, via], [{ ...via, i: 0 }], [{ ...via, lugares: ["Ruta 1"] }],
    [{ ...via, precio: 9000 }], [{ ...via, precio: null }], [{ ...via, moneda: "euros" }],
    [{ ...via, metodo: "robo" }], [{ ...via, condicion: "x".repeat(121) }],
  ]) assert.equal(validar({ vias }).ok, false)
  assert.equal(validar([via]).ok, false)
  assert.equal(validar(null).ok, false)
})
