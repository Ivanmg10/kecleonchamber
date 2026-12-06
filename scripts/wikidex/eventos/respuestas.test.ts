import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { leerLista } from "./leer"
import { idDe, validarEvento } from "./respuestas"
import type { EntradaEvento, RespuestaPokemon } from "./respuestas"

const lista = new URL("../fixtures/Lista_de_eventos_de_la_quinta_generación.wikitext", import.meta.url)
const nombre = "Empoleon 15to Aniversario Pokémon Center-Sapporo"
const evento = leerLista(readFileSync(lista, "utf8").replace(/\r/g, ""), 5, []).find((evento) => evento.nombre === nombre)
assert.ok(evento)

const entrada: EntradaEvento = {
  nombre,
  descripcion: evento.descripcion,
  candidatos: {
    pokemon: ["Empoleon"],
    movimientos: ["hidrobomba", "rayo hielo", "acua jet", "hierba lazo"],
    objetos: ["Gloria Ball", "globo helio"],
  },
}
const empoleon: RespuestaPokemon = {
  nombre: "Empoleon",
  variocolor: false,
  nivel: 100,
  sexo: "macho",
  ball: "Gloria Ball",
  objeto: "globo helio",
  eo: ["ＰＣＳ"],
  id: ["05153"],
  naturaleza: null,
  habilidad: [],
  movimientos: entrada.candidatos.movimientos,
  cinta: "cinta principal",
}
const validar = validarEvento(entrada)
const id = idDe(entrada)

test("acepta el objeto de tarea con los datos de Empoleon documentados", () => {
  assert.deepEqual(validar({ id, pokemon: [empoleon] }), { ok: true, valor: [empoleon] })
})

test("rechaza respuestas sin objeto de tarea o sin array de Pokémon", () => {
  for (const salida of [null, [empoleon], { id }, { id, pokemon: empoleon }]) {
    assert.equal(validar(salida).ok, false)
  }
})

test("rechaza un nivel ausente, un ID ajeno, otro Pokémon y un quinto movimiento", () => {
  for (const cambio of [
    { nivel: 50 },
    { nivel: 5153 },
    { id: ["99999"] },
    { nombre: "Piplup" },
    { movimientos: [...empoleon.movimientos, "hidrobomba"] },
  ]) {
    assert.equal(validar({ id, pokemon: [{ ...empoleon, ...cambio }] }).ok, false, JSON.stringify(cambio))
  }
})

test("una tarea sin Pokémon candidatos admite solo un array vacío", () => {
  const sinPokemon = validarEvento({ ...entrada, candidatos: { ...entrada.candidatos, pokemon: [] } })
  assert.deepEqual(sinPokemon({ id, pokemon: [] }), { ok: true, valor: [] })
  assert.equal(sinPokemon({ id, pokemon: [empoleon] }).ok, false)
})
