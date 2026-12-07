import assert from "node:assert/strict"
import { test } from "node:test"
import { compactar, consultaValida, limpiarTexto, normalizar, urlWikidex } from "./texto"

test("normaliza mayúsculas y tildes y compacta los separadores", () => {
  assert.equal(normalizar("Poké Ball"), "poke ball")
  assert.equal(compactar("Poké Ball"), "pokeball")
})

test("conserva el símbolo de género al compactar", () => {
  assert.equal(compactar("Nidoran♂"), "nidoran♂")
})

test("valida la longitud de la consulta sin contar los espacios exteriores", () => {
  assert.equal(consultaValida("a"), false)
  assert.equal(consultaValida(" a "), false)
  assert.equal(consultaValida("ab"), true)
  assert.equal(consultaValida("4"), true)
  assert.equal(consultaValida("#"), false)
})

test("limpia las marcas iniciales y conserva la puntuación del texto", () => {
  assert.deepEqual(limpiarTexto("* Especial: a\n\n* b"), ["Especial: a", "b"])
  assert.deepEqual(limpiarTexto("  # : * a\r\n : \r\n b "), ["a", "b"])
})

test("codifica el título para WikiDex", () => {
  assert.equal(urlWikidex("Pokémon #4"), "https://www.wikidex.net/wiki/Pok%C3%A9mon_%234")
})
