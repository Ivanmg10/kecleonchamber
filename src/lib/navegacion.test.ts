import assert from "node:assert/strict"
import { test } from "node:test"
import { esNavegacionInterna } from "./navegacion"

const actual = new URL("https://ejemplo.test/rojo/pokemon?q=pika")
const otraRuta = new URL("/rojo/capturas", actual)
const clic = { boton: 0, modificadores: false, target: null, descarga: false }

test("detecta otra ruta del mismo origen", () => {
  assert.equal(esNavegacionInterna(otraRuta, actual, clic), true)
  assert.equal(esNavegacionInterna(otraRuta, actual, { ...clic, target: "" }), true)
  assert.equal(esNavegacionInterna(otraRuta, actual, { ...clic, target: "_self" }), true)
})

test("ignora la misma ruta con la misma consulta", () => {
  assert.equal(esNavegacionInterna(new URL(actual), actual, clic), false)
})

test("ignora un cambio solo de fragmento", () => {
  assert.equal(esNavegacionInterna(new URL("#tipos", actual), actual, clic), false)
})

test("detecta un cambio de consulta", () => {
  assert.equal(esNavegacionInterna(new URL("?q=ditto", actual), actual, clic), true)
})

test("ignora un enlace a otro origen", () => {
  assert.equal(esNavegacionInterna(new URL("https://otro.test/rojo/capturas"), actual, clic), false)
})

test("ignora un enlace que abre otra pestaña", () => {
  assert.equal(esNavegacionInterna(otraRuta, actual, { ...clic, target: "_blank" }), false)
})

test("ignora un clic con modificadores", () => {
  assert.equal(esNavegacionInterna(otraRuta, actual, { ...clic, modificadores: true }), false)
})

test("ignora un clic del botón central", () => {
  assert.equal(esNavegacionInterna(otraRuta, actual, { ...clic, boton: 1 }), false)
})

test("ignora un enlace de descarga", () => {
  assert.equal(esNavegacionInterna(otraRuta, actual, { ...clic, descarga: true }), false)
})
