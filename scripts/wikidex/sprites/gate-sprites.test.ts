import assert from "node:assert/strict"
import { test } from "node:test"
import { comprobarSpritesEntrenadores, comprobarSpritesObjetos } from "./gate-sprites"
import type { Listado } from "./listado"

const listado: Listado = {
  generado: "2026-01-01T00:00:00.000Z",
  pokeapi: { gen5: ["poke-ball"], items: ["oran-berry"] },
  showdown: ["youngster", "youngster-gen3rs"],
}
const tabla = { Joven: { id: "youngster", variantes: ["", "gen3rs"] }, Cazador: null }
const objetos = { objetos: [], lugares: [], pokemon: [] }

test("el gate de objetos avisa de sprites inexistentes en todas las fuentes", () => {
  assert.deepEqual(comprobarSpritesObjetos({
    objetos: [{ nombre: "Objeto", sprite: "inventado" }],
    lugares: [{
      slug: "ruta-1",
      objetos: { rojo: [{ nombre: "Fila", sprite: "fila" }], azul: { igualQue: "rojo" } },
      tiendas: { rojo: [{ articulos: [{ nombre: "Artículo", sprite: "articulo" }] }] },
    }],
    pokemon: [{
      slug: "pikachu",
      evolucion: [[{ condicion: { 1: { objeto: { nombre: "Piedra", sprite: "piedra" } } } }]],
    }],
  }, listado), [
    "objetos.json: Objeto → inventado no existe en PokeAPI sprites",
    "lugares/ruta-1.json: Fila → fila no existe en PokeAPI sprites",
    "lugares/ruta-1.json: Artículo → articulo no existe en PokeAPI sprites",
    "pokemon/pikachu.json: Piedra → piedra no existe en PokeAPI sprites",
  ])
})

test("el gate de entrenadores avisa de clases sin entrada y variantes inexistentes", () => {
  const lugares = [{ titulo: "Ruta 1", entrenadores: { rojo: [{ clase: "Clase inventada" }] } }]
  assert.deepEqual(comprobarSpritesEntrenadores(lugares, listado, {
    ...tabla, Joven: { id: "youngster", variantes: ["", "inventada"] },
  }), [
    "clase sin entrada en la tabla: Clase inventada (Ruta 1)",
    "Joven: youngster-inventada.png no existe en Showdown",
  ])
})

test("las dos comprobaciones indican cómo descargar el listado si falta", () => {
  const esperado = ["Falta el listado de sprites: npm run data:wikidex -- sprites"]
  assert.deepEqual(comprobarSpritesObjetos(objetos, null), esperado)
  assert.deepEqual(comprobarSpritesEntrenadores([], null, tabla), esperado)
})

test("el gate acepta ambos directorios de objetos, variantes válidas y entradas nulas", () => {
  assert.deepEqual(comprobarSpritesObjetos({
    ...objetos,
    objetos: [{ nombre: "Poké Ball", sprite: "poke-ball" }, { nombre: "Aranja", sprite: "oran-berry" }],
    lugares: [{
      slug: "ruta-1", tiendas: {},
      objetos: { rojo: [{ nombre: "Baya", sprite: null }, { nombre: "Fila anterior" }] },
    }],
  }, listado), [])
  assert.deepEqual(comprobarSpritesEntrenadores([
    { titulo: "Ruta 1", entrenadores: { rojo: [{ clase: "Joven" }, { clase: "Cazador" }] } },
  ], listado, tabla), [])
})
