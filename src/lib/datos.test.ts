import assert from "node:assert/strict"
import { test } from "node:test"
import { fichaMovimiento, fichaPokemon, indiceMovimientos, indicePokemon, indicePorSlug } from "./datos"

test("los índices y las fichas se reutilizan en memoria", () => {
  const charmander = fichaPokemon("charmander")
  const lanzallamas = fichaMovimiento("lanzallamas")
  assert.equal(charmander?.nacional, 4)
  assert.equal(lanzallamas?.slug, "lanzallamas")
  assert.equal(indicePokemon().length, 668)
  assert.equal(indiceMovimientos().size, 559)
  assert.equal(indicePorSlug().get("charmander")?.nacional, 4)
  assert.equal(fichaPokemon("charmander"), charmander)
  assert.equal(fichaMovimiento("lanzallamas"), lanzallamas)
})

test("las fichas rechazan slugs ajenos a sus índices", () => {
  for (const slug of ["../package", "nada"]) {
    assert.equal(fichaPokemon(slug), null)
    assert.equal(fichaMovimiento(slug), null)
  }
})
