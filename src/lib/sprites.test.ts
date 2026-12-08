import assert from "node:assert/strict"
import { test } from "node:test"
import { iconoDeGen, iconoMenu, iconoMt, iconoObjeto, spriteGenerico, spriteJuego } from "./sprites"

test("iconoDeGen elige el juego de iconos por generación", () => {
  assert.match(iconoDeGen(25, 1), /\/generation-iii\/icons\/25\.png$/)
  assert.match(iconoDeGen(384, 3), /\/generation-iii\/icons\/384\.png$/)
  assert.match(iconoDeGen(483, 4), /\/generation-iv\/icons\/483\.png$/)
  assert.match(iconoDeGen(643, 5), /\/generation-v\/icons\/643\.png$/)
  assert.equal(iconoDeGen(25, 1), iconoMenu(25, "amarillo"))
})

test("las rutas de sprites respetan el juego y las variantes", () => {
  assert.match(spriteJuego("4", "rojo"), /\/generation-i\/red-blue\/transparent\/4\.png$/)
  assert.match(spriteJuego("4", "oro"), /\/generation-ii\/gold\/transparent\/4\.png$/)
  assert.match(spriteJuego("386-attack", "xd"), /\/generation-iii\/emerald\/386-attack\.png$/)
  assert.match(spriteJuego("4", "negro"), /\/generation-v\/black-white\/4\.png$/)
  assert.match(spriteGenerico("386-attack"), /\/pokemon\/386-attack\.png$/)
  assert.match(iconoMt("fuego"), /\/items\/gen5\/tm-fire\.png$/)
  assert.equal(iconoMt("desconocido"), iconoMt("normal"))
  assert.match(iconoObjeto("thunder-stone"), /\/items\/gen5\/thunder-stone\.png$/)
})
