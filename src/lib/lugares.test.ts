import assert from "node:assert/strict"
import { test } from "node:test"
import { esMarca } from "@data/enJuego"
import type { LugarIndice, Via } from "@data/tipos"
import { fichaPokemon, indiceLugares, indicePokemon } from "./datos"
import { JUEGOS } from "./juegos"
import { resolutorLugares } from "./lugares"

test("resuelve títulos y nombres según el juego", () => {
  const resolver = resolutorLugares(indiceLugares())
  assert.equal(resolver("Monte Luna/Monte Moon", "rojo"), "monte-luna-monte-moon")
  assert.equal(resolver("Monte Moon", "rojo"), "monte-luna-monte-moon")
  assert.equal(resolver("Cueva Granito", "rubi"), "cueva-granito")
  assert.equal(resolver("Cueva Cambiante", "rojofuego"), null)
})

test("devuelve null si dos lugares comparten un nombre en el mismo juego", () => {
  const cueva = indiceLugares().find(({ slug }) => slug === "cueva-granito")!
  const resolver = resolutorLugares([cueva, { ...cueva, slug: "otra-cueva", juegos: ["rubi"] }])
  assert.equal(resolver("Cueva Granito", "rubi"), null)
  assert.equal(resolver("Cueva Granito", "esmeralda"), cueva.slug)
})

test("resuelve al menos 7.730 de las 7.747 referencias explícitas de obtención, sin ambigüedades", () => {
  const indice = indiceLugares()
  const resolver = resolutorLugares(indice)
  let total = 0
  let resueltas = 0
  for (const { slug } of indicePokemon()) {
    const obtencion = fichaPokemon(slug)?.obtencion
    if (!obtencion) continue
    for (const { clave } of JUEGOS) {
      // Las entradas igualQue no guardan vías propias.
      const valor = obtencion[clave]
      if (esMarca(valor) || "igualQue" in valor) continue
      const vias: Via[] = valor.vias
      for (const via of vias) {
        for (const nombre of via.lugares) {
          total++
          const candidatos: LugarIndice[] = indice.filter((lugar) => lugar.juegos.includes(clave) &&
            [lugar.titulo, lugar.nombre, lugar.nombreHispano].includes(nombre))
          assert.ok(candidatos.length <= 1, `${nombre} en ${clave} (${slug})`)
          const resultado = resolver(nombre, clave)
          assert.equal(resultado, candidatos[0]?.slug ?? null)
          if (resultado !== null) resueltas++
        }
      }
    }
  }
  assert.equal(total, 7747)
  assert.ok(resueltas >= 7730, `Se resolvieron ${resueltas} de ${total}`)
})
