import assert from "node:assert/strict"
import { test } from "node:test"
import { esMarca } from "@data/enJuego"
import { fichaPokemon, indiceMovimientos, indicePokemon, indicePorSlug } from "./datos"
import { aprendizajeEn, especialesEn, evolucionEn, existeEn, juegosDe, pokedexDe } from "./pokemon"

test("la Pokédex nacional lista solo especies base en orden", () => {
  const indice = indicePokemon()
  for (const [juego, total] of [["rojo", 151], ["esmeralda", 386], ["negro", 649]] as const) {
    const filas = pokedexDe(indice, juego)
    assert.equal(filas.length, total)
    filas.forEach((fila, i) => {
      assert.equal(fila.nacional, i + 1)
      assert.equal(fila.slug, indicePorSlug().get(fila.slug)?.especie)
    })
  }
  assert.deepEqual(pokedexDe(indice, "esmeralda")[0], {
    slug: "bulbasaur", especie: "bulbasaur", nacional: 1, nombre: "Bulbasaur", tipos: ["planta", "veneno"],
  })
})

test("Butterfree tiene Sol matinal en XD y ningún especial en Rojo", () => {
  const ficha = fichaPokemon("butterfree")
  assert.ok(ficha)
  const movs = indiceMovimientos()
  const [especial] = especialesEn(ficha, "xd", movs)
  assert.equal(especial.nombre, "Sol matinal")
  assert.equal(especial.mov?.slug, "sol-matinal")
  assert.equal(especial.texto, "Tras ser purificado en Pokémon XD")
  assert.deepEqual(especialesEn(ficha, "rojo", movs), [])
})

test("la disponibilidad por generación incluye los juegos derivados", () => {
  const juegos = juegosDe(3)
  assert.equal(juegos[0], "rubi")
  for (const juego of ["colosseum", "xd", "battle-revolution"] as const) assert.ok(juegos.includes(juego))
  assert.ok(!juegos.includes("rojo"))
  assert.equal(existeEn(3, "rojo"), false)
  assert.equal(existeEn(3, "colosseum"), true)
})

test("Charmander evoluciona en línea y conserva sus niveles", () => {
  const ficha = fichaPokemon("charmander")
  assert.ok(ficha)
  const vista = evolucionEn(ficha.evolucion, "esmeralda", indicePorSlug())
  assert.equal(vista?.modo, "linea")
  assert.deepEqual(vista.etapas.map(([e]) => e.condicion?.texto ?? null), [null, "Nivel 16", "Nivel 36"])
})

test("Pikachu en Rojo no tiene Pichu y conserva la piedra de Raichu", () => {
  const ficha = fichaPokemon("pikachu")
  assert.ok(ficha)
  const vista = evolucionEn(ficha.evolucion, "rojo", indicePorSlug())
  assert.ok(vista)
  assert.deepEqual(vista.etapas.map(([e]) => e.slug), ["pikachu", "raichu"])
  assert.equal(vista.etapas[0][0].condicion, null)
  assert.equal(vista.etapas[1][0].condicion?.texto, "Piedra trueno")
  assert.equal(vista.etapas[1][0].condicion?.objeto?.sprite, "thunder-stone")
})

test("Eevee cambia de ramas a estrella y Deoxys no tiene bloque", () => {
  const eevee = fichaPokemon("eevee")
  const deoxys = fichaPokemon("deoxys")
  assert.ok(eevee && deoxys)
  const rojo = evolucionEn(eevee.evolucion, "rojo", indicePorSlug())
  assert.equal(rojo?.modo, "ramas")
  assert.equal(rojo.etapas[1].length, 3)
  assert.equal(evolucionEn(eevee.evolucion, "negro", indicePorSlug())?.modo, "estrella")
  assert.equal(evolucionEn(deoxys.evolucion, "esmeralda", indicePorSlug()), null)
})

test("el aprendizaje conserva orden, marcas y ausencia de crianza", () => {
  const charmander = fichaPokemon("charmander")
  const pikachu = fichaPokemon("pikachu")
  assert.ok(charmander && pikachu)
  const movs = indiceMovimientos()
  const rojo = aprendizajeEn(charmander, "rojo", movs)
  assert.ok(!esMarca(rojo) && Array.isArray(rojo.nivel))
  assert.equal(rojo.nivel[0].slug, "aranazo")
  assert.equal(rojo.nivel[0].nivel, 1)
  assert.deepEqual(aprendizajeEn(charmander, "colosseum", movs), { estado: "sin_datos_en_origen" })
  const esmeralda = aprendizajeEn(charmander, "esmeralda", movs)
  assert.ok(!esMarca(esmeralda) && Array.isArray(esmeralda.huevo))
  const pikachuRojo = aprendizajeEn(pikachu, "rojo", movs)
  assert.ok(!esMarca(pikachuRojo))
  assert.equal(pikachuRojo.huevo, null)
})

test("el aprendizaje usa el nombre de la generación del juego", () => {
  const pikachu = fichaPokemon("pikachu")
  const movs = indiceMovimientos()
  const pantalla = movs.get("pantalla-de-luz")
  assert.ok(pikachu && pantalla)
  assert.notEqual(pantalla.nombrePorGen[3], pantalla.nombrePorGen[5])
  const esmeralda = aprendizajeEn(pikachu, "esmeralda", movs)
  assert.ok(!esMarca(esmeralda) && Array.isArray(esmeralda.nivel))
  assert.equal(esmeralda.nivel.find((fila) => fila.slug === pantalla.slug)?.nombre, pantalla.nombrePorGen[3])
})
