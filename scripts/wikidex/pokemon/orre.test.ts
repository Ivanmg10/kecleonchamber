import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { JUEGOS } from "../../../data/juegos"
import { normalizar } from "../comun"
import { leerEspeciales } from "./especiales"
import { parsearObtencion } from "./obtencion"
import { nuevoContexto } from "./respuestas"

const entrada = (titulo: string) => ({
  titulo, revid: 1, wikitext: readFileSync(path.join(__dirname, "fixtures", titulo + ".wikitext"), "utf8"),
})
const lugares = new Map(["Ciudad Oasis", "Pueblo Pirita", "Laboratorio Pokémon (Aura)", "Isla Tempesta"].map((titulo) => [normalizar(titulo), titulo]))
const juegosOrre = new Set(JUEGOS.filter((j) => j.clave === "colosseum" || j.clave === "xd").map((j) => j.nombre))

for (const [titulo, gen, colosseum, xd] of [
  ["Makuhita", 3, "Ciudad Oasis", "Pueblo Pirita"],
  ["Teddiursa", 2, null, "Laboratorio Pokémon (Aura)"],
  ["Lugia", 2, null, "Isla Tempesta"],
] as const) {
  test(`${titulo}: obtención de Orre sin modelo`, () => {
    const ctx = nuevoContexto()
    const resultado = parsearObtencion(entrada(titulo), ctx, lugares, gen)
    for (const [juego, lugar] of [["colosseum", colosseum], ["xd", xd]] as const) {
      const obtencion = resultado[juego]
      if (lugar === null) {
        assert.deepEqual(obtencion, { estado: "no_disponible" })
        continue
      }
      assert.ok("vias" in obtencion)
      assert.deepEqual(obtencion.vias.map(({ texto, ...via }) => {
        assert.ok(texto)
        return via
      }), [{ metodo: "oscuro", lugares: [lugar], nivel: null, condicion: null }])
    }
    assert.ok(!ctx.pendientes.some((p) => juegosOrre.has(String(p.entrada.juego))))
    assert.deepEqual(resultado["battle-revolution"], { estado: "sin_datos_en_origen" })
  })
}

test("Lugia: Psicoataque y Danza pluma como movimientos especiales de XD", () => {
  const especiales = leerEspeciales(entrada("Lugia").wikitext, (nombre) => nombre === "Psicoataque" ? "psicoataque" : null)
  assert.deepEqual(especiales.map(({ juego, nombre, movimiento }) => ({ juego, nombre, movimiento })), [
    { juego: "xd", nombre: "Psicoataque", movimiento: "psicoataque" },
    { juego: "xd", nombre: "Danza pluma", movimiento: null },
  ])
  for (const { texto } of especiales) assert.match(texto, /^En Pokémon XD, al capturar al Lugia Oscuro/)
})
