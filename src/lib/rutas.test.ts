import assert from "node:assert/strict"
import { test } from "node:test"
import { juegoDeRuta, rutaEnJuego } from "./rutas"

test("rutaEnJuego cambia solo el primer segmento", () => {
  assert.equal(rutaEnJuego("/esmeralda/x/y", "rubi"), "/rubi/x/y")
  assert.equal(rutaEnJuego("/esmeralda", "rubi"), "/rubi")
  assert.equal(rutaEnJuego("/esmeralda/", "rubi"), "/rubi/")
  assert.equal(rutaEnJuego("/", "rubi"), "/rubi")
})

test("juegoDeRuta devuelve el juego o null", () => {
  assert.equal(juegoDeRuta("/esmeralda/x"), "esmeralda")
  assert.equal(juegoDeRuta("/battle-revolution"), "battle-revolution")
  assert.equal(juegoDeRuta("/kalos"), null)
  assert.equal(juegoDeRuta("/"), null)
  assert.equal(juegoDeRuta("/constructor"), null)
})
