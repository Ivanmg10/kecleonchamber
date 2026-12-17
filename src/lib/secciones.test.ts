import assert from "node:assert/strict"
import { test } from "node:test"
import type { ClaveJuego } from "./juegos"
import { SECCIONES } from "./secciones"

const etiquetas = (juego: ClaveJuego) => SECCIONES.filter((s) => s.juegos(juego)).map((s) => s.etiqueta)

test("la portada muestra las secciones disponibles en cada juego y en el orden previsto", () => {
  assert.deepEqual(etiquetas("esmeralda"), ["Pokédex", "Lugares", "Objetos", "Eventos", "Capturas", "Cría"])
  assert.deepEqual(etiquetas("colosseum"), ["Pokédex", "Lugares", "Objetos", "Eventos", "Pokémon oscuros", "Capturas"])
  assert.deepEqual(etiquetas("battle-revolution"), ["Pokédex", "Capturas"])
  assert.ok(!etiquetas("rojo").includes("Cría"))
})
