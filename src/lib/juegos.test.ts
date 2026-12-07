import assert from "node:assert/strict"
import { test } from "node:test"
import { JUEGOS, gruposPanel, nombreJuego, PORTADA } from "./juegos"
import { iconoMenu, iconoPanel } from "./sprites"

test("gruposPanel reparte los 23 juegos en I–V y Orre", () => {
  const g = gruposPanel()
  assert.deepEqual(g.map((x) => x.etiqueta), ["I", "II", "III", "IV", "V", "Orre"])
  assert.deepEqual(g[5].juegos, ["colosseum", "xd", "battle-revolution"])
  assert.equal(g.flatMap((x) => x.juegos).length, 23)
  assert.equal(new Set(g.flatMap((x) => x.juegos)).size, JUEGOS.length)
})

test("todos los juegos tienen Pokémon de portada y nombre", () => {
  for (const j of JUEGOS) {
    assert.ok(PORTADA[j.clave] > 0)
    assert.ok(nombreJuego(j.clave).length > 0)
  }
  assert.equal(nombreJuego("xd"), "XD")
  assert.equal(nombreJuego("heartgold"), "Oro HeartGold")
})

test("iconoMenu elige la generación del icono por juego", () => {
  assert.match(iconoMenu(25, "amarillo"), /generation-iii\/icons\/25\.png$/)
  assert.match(iconoMenu(384, "esmeralda"), /generation-iii\/icons\/384\.png$/)
  assert.match(iconoMenu(196, "colosseum"), /generation-iii\/icons\/196\.png$/)
  assert.match(iconoMenu(483, "diamante"), /generation-iv\/icons\/483\.png$/)
  assert.match(iconoMenu(395, "battle-revolution"), /generation-iv\/icons\/395\.png$/)
  assert.match(iconoMenu(643, "negro"), /generation-v\/icons\/643\.png$/)
  assert.match(iconoPanel(25), /generation-vii\/icons\/25\.png$/)
})
