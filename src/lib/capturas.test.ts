import assert from "node:assert/strict"
import { test } from "node:test"
import { filtrar, listaNacional, listaRegional } from "./capturas"
import { indicePokemon } from "./datos"

test("las regionales usan el orden y la numeración de su edición", () => {
  const indice = indicePokemon()
  const hoenn = listaRegional(indice, "esmeralda")
  assert.equal(hoenn?.length, 202)
  assert.deepEqual(hoenn[0], { nacional: 252, numero: 1, nombre: "Treecko", sprite: "252" })
  assert.equal(listaRegional(indice, "rojofuego")?.length, 151)
  assert.equal(listaRegional(indice, "colosseum"), null)
  assert.equal(listaRegional(indice, "battle-revolution"), null)
  assert.equal(listaNacional(indice, "esmeralda").find((p) => p.nacional === 252)?.numero, 252)
})

test("el filtro ignora mayúsculas y tildes y busca el número mostrado", () => {
  const fila = { nacional: 252, numero: 1, nombre: "Pokémon de prueba", sprite: "252" }
  assert.deepEqual(filtrar([fila], " pokemon "), [fila])
  assert.deepEqual(filtrar([fila], "POKÉMON"), [fila])
  assert.deepEqual(filtrar([fila], "#001"), [fila])
  assert.deepEqual(filtrar([fila], "252"), [])
})
