import assert from "node:assert/strict"
import { test } from "node:test"
import { genDe } from "@data/enJuego"
import { fichaObjeto, fichaPokemon, indiceMovimientos, indiceObjetos, indicePokemon, indicePorSlug, tablaMt } from "./datos"
import { codigoEnJuego, evolucionaCon, maquinasDe, slugObjetoPorSprite, viasDeObjeto } from "./objeto"

test("Esmeralda tiene 50 MT y 8 MO, y Colosseum no tiene grupo", () => {
  const mt = tablaMt()
  const esmeralda = maquinasDe("esmeralda", mt)
  assert.ok(esmeralda)
  assert.equal(esmeralda.tecnicas.length, 50)
  assert.equal(esmeralda.ocultas.length, 8)
  assert.equal(maquinasDe("colosseum", mt), null)
})

test("la MT35 enseña el movimiento del grupo de la edición", () => {
  for (const [juego, nombre] of [["rojo", "Metrónomo"], ["esmeralda", "Lanzallamas"]] as const) {
    const maquina = codigoEnJuego("mt35", juego, tablaMt())
    assert.ok(maquina)
    assert.equal(maquina.codigo, "MT35")
    assert.equal(indiceMovimientos().get(maquina.movimiento)?.nombrePorGen[genDe(juego)], nombre)
  }
})

test("la Piedra Trueno conserva las parejas de evolución de Esmeralda", () => {
  const fichas = indicePokemon().map(({ slug }) => fichaPokemon(slug)).filter((ficha) => ficha !== null)
  const vistas = evolucionaCon("thunder-stone", "esmeralda", fichas, indicePorSlug())
  assert.deepEqual(vistas.map(({ modo, etapas }) => [modo, ...etapas.map(([e]) => e.slug)]), [
    ["linea", "pikachu", "raichu"],
    ["linea", "eevee", "jolteon"],
  ])
})

test("la Piedra Agua se resuelve al objeto de Rubí", () => {
  assert.equal(slugObjetoPorSprite("water-stone", "rubi", indiceObjetos()), "piedra-agua")
})

test("la Baya Algama se consigue en las Rutas 115 y 123 de Rubí", () => {
  const baya = fichaObjeto("algama")
  assert.ok(baya)
  const vias = viasDeObjeto(baya, "rubi")
  assert.ok(Array.isArray(vias))
  assert.deepEqual(vias.map(({ lugares, metodo, texto }) => ({ lugares, metodo, texto })), [
    { lugares: ["ruta-115"], metodo: "suelo", texto: "Al lado de la zona de hierba de esta ruta. · ×6" },
    { lugares: ["ruta-123"], metodo: "suelo", texto: "Al azar diariamente." },
  ])
})
