import { readFile } from "node:fs/promises"
import path from "node:path"
import type { ClaveJuego } from "../../../data/juegos"
import type { Encuentro } from "../../../data/tipos"
import { DIR_CACHE } from "../client"
import { descargarCsv, leerCsv } from "../pokemon/pokeapi"

export const TITULO_SAFARI_JOHTO = "Zona Safari (Johto)"

// Mejor cruce 1:1 por método, especie y nivel en los encuentros de HeartGold.
export const AREAS_SAFARI_JOHTO = {
  Peña: "peak",
  Pantano: "wetland",
  Arboleda: "forest",
  Montaña: "mountain",
  Laguna: "rocky-beach",
  Prado: "plains",
  Lagos: "swamp",
  Parterre: "meadow",
  Páramo: "wasteland",
  Desierto: "desert",
  Sabana: "savannah",
  Albufera: "marshland",
} as const

const CANAS = { vieja: "old-rod", buena: "good-rod", super: "super-rod" }
const MOMENTOS = { manana: "time-morning", dia: "time-day", noche: "time-night" }
const TIPOS_BLOQUE = { agua: "water", planicie: "plains", bosque: "forest", roca: "peak" }
const VERSIONES = { heartgold: "15", soulsilver: "16" } as const
const ARCHIVOS = [
  "encounters", "encounter_slots", "encounter_methods", "location_areas",
  "encounter_condition_value_map", "encounter_condition_values", "pokemon",
] as const

export interface HuecoPescaSafari {
  area: string
  pokemon: string
  metodo: string
  hueco: string
  rareza: number
  min: number
  max: number
  condiciones: string[]
}

async function cargarHuecosPesca(): Promise<Map<string, HuecoPescaSafari[]>> {
  const dir = path.join(DIR_CACHE, "pokeapi")
  await descargarCsv({ dir, archivos: ARCHIVOS })
  const tablas = await Promise.all(ARCHIVOS.map(async (nombre) =>
    leerCsv(await readFile(path.join(dir, `${nombre}.csv`), "utf8"))))
  const [encuentros, huecos, metodos, areas, mapaCondiciones, valores, pokemon] = tablas
  const metodosPorId = new Map(metodos.map(({ id, identifier }) => [id, identifier]))
  const pesca = new Set<string>(Object.values(CANAS))
  const huecosPorId = new Map(huecos.map((fila) => [fila.id, fila]))
  const areasPorId = new Map(areas.filter((fila) => fila.location_id === "814")
    .map(({ id, identifier }) => [id, identifier]))
  const pokemonPorId = new Map(pokemon.map(({ id, identifier }) => [id, identifier]))
  const condicionesPorId = new Map(valores.map(({ id, identifier }) => [id, identifier]))
  const porVersion = new Map<string, HuecoPescaSafari[]>([[VERSIONES.heartgold, []], [VERSIONES.soulsilver, []]])
  const porEncuentro = new Map<string, HuecoPescaSafari>()

  for (const fila of encuentros) {
    const destino = porVersion.get(fila.version_id)
    const area = areasPorId.get(fila.location_area_id)
    if (!destino || !area) continue
    const hueco = huecosPorId.get(fila.encounter_slot_id)
    const especie = pokemonPorId.get(fila.pokemon_id)
    if (!hueco || !especie) continue
    const metodo = metodosPorId.get(hueco.encounter_method_id)
    if (!metodo || !pesca.has(metodo)) continue
    const entrada = {
      area, pokemon: especie, metodo, hueco: hueco.slot, rareza: Number(hueco.rarity),
      min: Number(fila.min_level), max: Number(fila.max_level), condiciones: [],
    }
    destino.push(entrada)
    porEncuentro.set(fila.id, entrada)
  }
  for (const fila of mapaCondiciones) {
    const hueco = porEncuentro.get(fila.encounter_id)
    const condicion = condicionesPorId.get(fila.encounter_condition_value_id)
    if (hueco && condicion) hueco.condiciones.push(condicion)
  }
  return porVersion
}

function primerHuecoConBloques(huecos: readonly HuecoPescaSafari[]) {
  let primero: { hueco: HuecoPescaSafari; tipo: string; umbral: number } | undefined
  for (const hueco of huecos) {
    for (const condicion of hueco.condiciones) {
      const bloques = condicion.match(/^johto-safari-blocks-([a-z]+)-min-(\d+)$/)
      if (!bloques) continue
      const umbral = Number(bloques[2])
      if (!primero || umbral < primero.umbral) primero = { hueco, tipo: bloques[1], umbral }
    }
  }
  return primero
}

export function rellenarPescaSafari(filas: readonly Encuentro[], huecos: readonly HuecoPescaSafari[], avisos: string[]): Encuentro[] {
  return filas.map((fila) => {
    if (fila.metodo !== "pescando" || fila.porcentaje !== null) return fila

    const area = AREAS_SAFARI_JOHTO[fila.zona as keyof typeof AREAS_SAFARI_JOHTO]
    const metodo = fila.cana && CANAS[fila.cana]
    const momento = fila.momento && MOMENTOS[fila.momento]
    const bloques = fila.porcentajeTexto.match(/^(\d+) bloques? (agua|planicie|bosque|roca)$/)
    const condicion = bloques
      ? `johto-safari-blocks-${TIPOS_BLOQUE[bloques[2] as keyof typeof TIPOS_BLOQUE]}-min-${bloques[1]}`
      : /^(Alta|Media|Baja)$/.test(fila.porcentajeTexto) ? "johto-safari-blocks-inactive" : null
    const candidatos = huecos.filter((hueco) =>
      hueco.area === area && hueco.metodo === metodo && hueco.pokemon === fila.slug
      && (!momento || !hueco.condiciones.some((c) => c.startsWith("time-")) || hueco.condiciones.includes(momento)))
    const coincidentes = condicion === null ? [] : candidatos.filter((hueco) => hueco.condiciones.includes(condicion))
    const detalle = `${TITULO_SAFARI_JOHTO}: pesca en ${fila.zona ?? "zona desconocida"}, ${fila.nombre}, caña ${fila.cana ?? "desconocida"} (${fila.porcentajeTexto})`
    if (bloques && !coincidentes.length) {
      const primero = primerHuecoConBloques(candidatos)
      if (primero) {
        const tipo = Object.entries(TIPOS_BLOQUE).find(([, valor]) => valor === primero.tipo)?.[0] ?? primero.tipo
        const bloquesPokeApi = primero.umbral === 1 ? "bloque" : "bloques"
        coincidentes.push(primero.hueco)
        avisos.push(`${detalle}: umbral distinto en PokeAPI, se usa el hueco de ${primero.umbral} ${bloquesPokeApi} de ${tipo}`)
      }
    }
    if (!coincidentes.length) {
      avisos.push(`${detalle}: sin huecos en PokeAPI`)
      return fila
    }

    const min = Math.min(...coincidentes.map((hueco) => hueco.min))
    const max = Math.max(...coincidentes.map((hueco) => hueco.max))
    if (fila.nivel?.min !== min || fila.nivel?.max !== max) {
      const rangoWikiDex = fila.nivel ? `${fila.nivel.min}–${fila.nivel.max}` : fila.nivelTexto
      avisos.push(`${detalle}: niveles distintos (WikiDex ${rangoWikiDex}, PokeAPI ${min}–${max})`)
    }
    // PokeAPI puede repetir un hueco con la misma rareza para varias franjas horarias.
    const rarezas = new Map(coincidentes.map(({ hueco, rareza }) => [hueco, rareza]))
    const porcentaje = [...rarezas.values()].reduce((suma, rareza) => suma + rareza, 0)
    return {
      ...fila, porcentaje, porcentajeTexto: `${porcentaje}%`,
      condicion: bloques ? [fila.porcentajeTexto, fila.condicion].filter(Boolean).join(" · ") : fila.condicion,
    }
  })
}

export async function completarPescaSafari(encuentros: Map<ClaveJuego, Encuentro[]>, avisos: string[]): Promise<void> {
  const huecos = await cargarHuecosPesca()
  for (const juego of ["heartgold", "soulsilver"] as const) {
    const filas = encuentros.get(juego)
    if (filas) encuentros.set(juego, rellenarPescaSafari(filas, huecos.get(VERSIONES[juego]) ?? [], avisos))
  }
}
