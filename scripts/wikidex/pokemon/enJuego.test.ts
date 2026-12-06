import assert from "node:assert/strict"
import { test } from "node:test"
import { JUEGOS_PRINCIPALES, enJuego, esMarca, genDe, grupoMt } from "../../../data/enJuego"
import type { ClaveJuego } from "../../../data/juegos"
import type { PorJuego } from "../../../data/tipos"

const claves = (x: Partial<Record<ClaveJuego, unknown>>) => x as PorJuego<string>

test("JUEGOS_PRINCIPALES: los 20 que no son spin-off, en orden del catálogo", () => {
  assert.equal(JUEGOS_PRINCIPALES.length, 20)
  assert.equal(JUEGOS_PRINCIPALES[0], "rojo")
  assert.equal(JUEGOS_PRINCIPALES.at(-1), "blanco2")
  assert.ok(!JUEGOS_PRINCIPALES.includes("xd"))
})

test("enJuego sigue igualQue y falla si se encadena", () => {
  assert.equal(enJuego(claves({ rojo: "x", azul: { igualQue: "rojo" } }), "azul"), "x")
  assert.equal(enJuego(claves({ rojo: "x" }), "rojo"), "x")
  assert.throws(() => enJuego(claves({ rojo: { igualQue: "amarillo" }, azul: { igualQue: "rojo" } }), "azul"), Error)
})

test("esMarca, genDe y grupoMt", () => {
  assert.ok(esMarca({ estado: "no_disponible" }))
  assert.ok(!esMarca(["a"]) && !esMarca(null) && !esMarca({ igualQue: "rojo" }))
  assert.equal(genDe("colosseum"), 3)
  assert.equal(genDe("battle-revolution"), 4)
  assert.equal(grupoMt("amarillo"), "1")
  assert.equal(grupoMt("esmeralda"), "3-rze")
  assert.equal(grupoMt("verdehoja"), "3-rfvh")
  assert.equal(grupoMt("platino"), "4-dppt")
  assert.equal(grupoMt("soulsilver"), "4-hgss")
  assert.equal(grupoMt("blanco2"), "5")
  assert.equal(grupoMt("xd"), null)
})
