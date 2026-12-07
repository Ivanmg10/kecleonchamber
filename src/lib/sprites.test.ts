import assert from "node:assert/strict"
import { test } from "node:test"
import { iconoMt, iconoObjeto, spriteGenerico, spriteJuego } from "./sprites"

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
