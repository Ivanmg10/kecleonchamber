import assert from "node:assert/strict"
import { test } from "node:test"
import { limpiarTexto, urlWikidex } from "./texto"

test("limpia las marcas iniciales y conserva la puntuación del texto", () => {
  assert.deepEqual(limpiarTexto("* Especial: a\n\n* b"), ["Especial: a", "b"])
  assert.deepEqual(limpiarTexto("  # : * a\r\n : \r\n b "), ["a", "b"])
})

test("codifica el título para WikiDex", () => {
  assert.equal(urlWikidex("Pokémon #4"), "https://www.wikidex.net/wiki/Pok%C3%A9mon_%234")
})
