import assert from "node:assert/strict"
import { test } from "node:test"
import { anotar, CLAVE_RECIENTES, delJuego, leerRecientes, type Reciente } from "./recientes"

const rojo = (n: number): Reciente => ({ juego: "rojo", href: `/rojo/pokemon/${n}`, nombre: `Pokémon ${n}`, icono: `${n}.png` })
const oro: Reciente = { ...rojo(1), juego: "oro", href: "/oro/pokemon/1" }

test("anotar mueve el reciente delante y limita a cinco por juego", () => {
  let lista = [oro]
  for (let n = 1; n <= 6; n++) lista = anotar(lista, rojo(n))
  assert.deepEqual(lista, [6, 5, 4, 3, 2].map(rojo).concat(oro))
  lista = anotar(lista, rojo(4))
  assert.deepEqual(delJuego(lista, "rojo"), [4, 6, 5, 3, 2].map(rojo))
  assert.deepEqual(delJuego(lista, "oro"), [oro])
})

test("leerRecientes tolera errores y descarta entradas mal formadas", () => {
  assert.deepEqual(leerRecientes({ getItem: () => "basura" }), [])
  assert.deepEqual(leerRecientes({ getItem: () => "{}" }), [])
  assert.deepEqual(leerRecientes({ getItem: () => { throw new Error("Almacenamiento inaccesible") } }), [])
  assert.deepEqual(leerRecientes({ getItem: (clave) => {
    assert.equal(clave, CLAVE_RECIENTES)
    return JSON.stringify([null, oro, { ...oro, juego: "nada" }, { ...oro, href: 3 }])
  } }), [oro])
})
