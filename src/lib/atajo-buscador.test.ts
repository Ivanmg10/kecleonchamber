import assert from "node:assert/strict"
import { test } from "node:test"
import { esTeclaDeBusqueda } from "./atajo-buscador"

const sinBloqueos = { ctrlKey: false, metaKey: false, altKey: false, isComposing: false, defaultPrevented: false }

test("acepta caracteres y teclas muertas, salvo el espacio", () => {
  for (const key of ["A", "ñ", "4", "/", "Dead"]) assert.equal(esTeclaDeBusqueda({ ...sinBloqueos, key }), true, key)
  for (const key of [" ", "Enter", "ArrowDown"]) assert.equal(esTeclaDeBusqueda({ ...sinBloqueos, key }), false, key)
})

test("respeta los modificadores, la composición y los eventos cancelados", () => {
  for (const bloqueo of ["ctrlKey", "metaKey", "altKey", "isComposing", "defaultPrevented"]) {
    assert.equal(esTeclaDeBusqueda({ ...sinBloqueos, key: "a", [bloqueo]: true }), false, bloqueo)
  }
})
