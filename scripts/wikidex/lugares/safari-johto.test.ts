import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import type { Encuentro, Lugar } from "../../../data/tipos"
import { AREAS_SAFARI_JOHTO, rellenarPescaSafari } from "./safari-johto"
import type { HuecoPescaSafari } from "./safari-johto"

const fila: Encuentro = {
  slug: "magikarp", nombre: "Magikarp", metodo: "pescando", cana: "vieja", momento: null,
  zona: "Pantano", nivel: { min: 12, max: 15 }, nivelTexto: "12 - 15",
  porcentaje: null, porcentajeTexto: "Alta", condicion: null,
}
const hueco: HuecoPescaSafari = {
  area: "wetland", pokemon: "magikarp", metodo: "old-rod", hueco: "1",
  rareza: 10, min: 12, max: 15, condiciones: ["johto-safari-blocks-inactive"],
}

test("suma seis huecos de Magikarp y cuenta una sola vez las variantes horarias de un hueco", () => {
  const huecos = Array.from({ length: 6 }, (_, i) => ({ ...hueco, hueco: String(i + 1) }))
  huecos[0].condiciones = [...hueco.condiciones, "time-morning"]
  huecos.push({ ...huecos[0], condiciones: [...hueco.condiciones, "time-night"] })
  const avisos: string[] = []
  assert.deepEqual(rellenarPescaSafari([fila], huecos, avisos), [
    { ...fila, porcentaje: 60, porcentajeTexto: "60%" },
  ])
  assert.deepEqual(rellenarPescaSafari([{ ...fila, momento: "dia" }], huecos, avisos), [
    { ...fila, momento: "dia", porcentaje: 50, porcentajeTexto: "50%" },
  ])
  assert.deepEqual(avisos, [])
})

test("usa el umbral exacto y añade los bloques delante de la condición de WikiDex", () => {
  const conBloques = {
    ...fila, porcentajeTexto: "2 bloques agua", condicion: "Después de conseguir la Pokédex Nacional",
  }
  const avisos: string[] = []
  const huecos = [
    hueco,
    { ...hueco, condiciones: ["johto-safari-blocks-water-min-2"] },
    { ...hueco, hueco: "2", condiciones: ["johto-safari-blocks-water-min-3"] },
  ]
  assert.deepEqual(rellenarPescaSafari([conBloques], huecos, avisos), [{
    ...conBloques, porcentaje: 10, porcentajeTexto: "10%",
    condicion: "2 bloques agua · Después de conseguir la Pokédex Nacional",
  }])
  assert.deepEqual(avisos, [])
})

test("conserva una fila sin huecos y avisa", () => {
  const sinCruce = { ...fila, porcentajeTexto: "3 bloques agua" }
  const avisos: string[] = []
  assert.deepEqual(rellenarPescaSafari([sinCruce], [hueco], avisos), [sinCruce])
  assert.equal(avisos.length, 1)
  assert.match(avisos[0], /Pantano.*Magikarp.*3 bloques agua.*sin huecos/)
})

test("si falta el umbral exacto, usa un solo hueco del menor umbral y conserva la nota de WikiDex", () => {
  const kingler = {
    ...fila, slug: "kingler", nombre: "Kingler", zona: "Laguna", cana: "buena" as const,
    porcentajeTexto: "3 bloques agua", condicion: "Después de conseguir la Pokédex Nacional",
  }
  const base = { ...hueco, area: "rocky-beach", pokemon: "kingler", metodo: "good-rod" }
  const huecos = [
    { ...base, hueco: "2", condiciones: ["johto-safari-blocks-water-min-8"] },
    { ...base, area: "wetland", condiciones: ["johto-safari-blocks-water-min-2"] },
    base,
    { ...base, condiciones: ["johto-safari-blocks-water-min-5"] },
  ]
  const avisos: string[] = []
  assert.deepEqual(rellenarPescaSafari([kingler], huecos, avisos), [{
    ...kingler, porcentaje: 10, porcentajeTexto: "10%",
    condicion: "3 bloques agua · Después de conseguir la Pokédex Nacional",
  }])
  assert.equal(avisos.length, 1)
  assert.match(avisos[0], /Laguna.*Kingler.*3 bloques agua.*umbral distinto.*PokeAPI.*5 bloques de agua/)
})

test("avisa si los niveles difieren y conserva el rango de WikiDex", () => {
  const avisos: string[] = []
  assert.deepEqual(rellenarPescaSafari([fila], [{ ...hueco, max: 14 }], avisos), [
    { ...fila, porcentaje: 10, porcentajeTexto: "10%" },
  ])
  assert.equal(avisos.length, 1)
  assert.match(avisos[0], /WikiDex 12–15.*PokeAPI 12–14/)
})

// Muestra de HeartGold en PokeAPI, con un hueco por cada método presente en el área.
const HUECOS_POR_AREA = {
  peak: "walk geodude 15",
  wetland: "walk spearow 15, surf quagsire 16, old-rod poliwhirl 17, good-rod corphish 26, super-rod poliwag 35",
  forest: "walk bellsprout 15",
  mountain: "walk lickitung 15",
  "rocky-beach": "walk slowpoke 15, surf poliwhirl 16, old-rod krabby 13, good-rod krabby 22, super-rod kingler 38",
  plains: "walk abra 15",
  swamp: "walk paras 15, surf goldeen 15, old-rod goldeen 17, good-rod seaking 24, super-rod dratini 36",
  meadow: "walk hoppip 15, surf marill 16, old-rod poliwhirl 15, good-rod poliwhirl 27, super-rod poliwag 35",
  wasteland: "walk onix 15",
  desert: "walk sandshrew 15",
  savannah: "walk tauros 15",
  marshland: "walk koffing 15, surf grimer 15, old-rod poliwag 16, good-rod gyarados 26, super-rod gyarados 36",
}

test("las doce zonas casan con su área por método, especie y nivel", async () => {
  const ficha: Lugar = JSON.parse(await readFile("data/lugares/zona-safari-johto.json", "utf8"))
  const filas = ficha.encuentros.heartgold
  assert.ok(Array.isArray(filas))
  const zonas = new Set(filas.map(({ zona }) => zona))
  assert.deepEqual(zonas, new Set(Object.keys(AREAS_SAFARI_JOHTO)))
  assert.deepEqual(new Set(Object.values(AREAS_SAFARI_JOHTO)), new Set(Object.keys(HUECOS_POR_AREA)))

  const metodos = { hierba: "walk", surfeando: "surf", vieja: "old-rod", buena: "good-rod", super: "super-rod" }
  for (const [zona, area] of Object.entries(AREAS_SAFARI_JOHTO)) {
    const candidatas = filas.filter((fila) => fila.zona === zona)
    for (const muestra of HUECOS_POR_AREA[area].split(", ")) {
      const [metodo, pokemon, nivel] = muestra.split(" ")
      assert.ok(candidatas.some((fila) => {
        const clave = fila.cana ?? fila.metodo
        return clave in metodos && metodos[clave as keyof typeof metodos] === metodo &&
          fila.slug === pokemon && fila.nivel && fila.nivel.min <= Number(nivel) && Number(nivel) <= fila.nivel.max
      }), `${zona} → ${area}: ${muestra}`)
    }
  }
})
