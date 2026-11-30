import assert from "node:assert/strict"
import { afterEach, test } from "node:test"
import { claveConfigurada, claveCorrecta, firmaSesion, sesionValida } from "./sesion"

const original = process.env.KC_CLAVE
afterEach(() => {
  if (original === undefined) delete process.env.KC_CLAVE
  else process.env.KC_CLAVE = original
})

test("claveConfigurada exige 8 caracteres", () => {
  delete process.env.KC_CLAVE
  assert.equal(claveConfigurada(), null)
  process.env.KC_CLAVE = "corta"
  assert.equal(claveConfigurada(), null)
  process.env.KC_CLAVE = "kecleon-secreta"
  assert.equal(claveConfigurada(), "kecleon-secreta")
})

test("la firma es estable, depende de la clave y es base64url", () => {
  assert.equal(firmaSesion("kecleon-secreta"), firmaSesion("kecleon-secreta"))
  assert.notEqual(firmaSesion("kecleon-secreta"), firmaSesion("kecleon-secreta2"))
  assert.match(firmaSesion("kecleon-secreta"), /^[A-Za-z0-9_-]{43}$/)
})

test("sesionValida acepta la firma y rechaza una cookie manipulada", () => {
  const clave = "kecleon-secreta"
  const firma = firmaSesion(clave)
  assert.equal(sesionValida(firma, clave), true)
  assert.equal(sesionValida(undefined, clave), false)
  assert.equal(sesionValida("", clave), false)
  assert.equal(sesionValida(firma.slice(0, -1) + (firma.endsWith("A") ? "B" : "A"), clave), false)
  assert.equal(sesionValida(firma + "x", clave), false)
  assert.equal(sesionValida(firma.slice(1), clave), false)
  assert.equal(sesionValida(firmaSesion("otra-clave-larga"), clave), false)
})

test("claveCorrecta compara claves de longitudes distintas sin fallar", () => {
  assert.equal(claveCorrecta("kecleon-secreta", "kecleon-secreta"), true)
  assert.equal(claveCorrecta("kecleon", "kecleon-secreta"), false)
  assert.equal(claveCorrecta("kecleon-secreta-y-mas-larga", "kecleon-secreta"), false)
  assert.equal(claveCorrecta("", "kecleon-secreta"), false)
})
