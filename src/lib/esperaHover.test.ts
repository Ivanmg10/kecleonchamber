import assert from "node:assert/strict"
import { test } from "node:test"
import { esperaHover, marcarCierreHover } from "./esperaHover"

test("solo se omite la espera durante los 300 ms posteriores a un cierre", () => {
  assert.equal(esperaHover(0), 700)
  marcarCierreHover(1000)
  assert.equal(esperaHover(1100), 0)
  assert.equal(esperaHover(1300), 700)
})
