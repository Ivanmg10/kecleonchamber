import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import type { Moneda, ViaObjeto } from "../../../data/tipos"
import { limpiar, normalizar, numero, sinPlantillas } from "../comun"
import { marcaDeEdicion } from "../ediciones"
import { juegosDeTitulo } from "../lugares/comun"
import { enlaces, secciones, textoLimpio } from "../wikitext"

export interface Bloque { linea: string; juegos: ClaveJuego[]; vinetas: string[] }

const TODOS = JUEGOS.map(({ clave }) => clave)

export const SPINOFFS_FUERA = [
  "mundo misterioso", "ranger", "rumble", "pinball", "trozei", "pokemon dash", "pokemon snap",
  "pokemon go", "masters", "unite", "conquest", "champions", "magikarp jump", "stadium", "channel",
  "pokepark", "picross", "shuffle", "cafe", "sleep", "quest", "smile",
] as const

export const GEN6_FUERA: readonly RegExp[] = [
  /\bpokemon x\b/, /\bpokemon y\b/, /rubi omega|zafiro alfa/,
  /\bpokemon sol\b|\bpokemon luna\b|ultrasol|ultraluna/, /lets go/, /espada|escudo/,
  /diamante brillante|perla reluciente/, /leyendas pokemon/, /escarlata|purpura/,
]

export function bloquesObtencion(wikitexto: string): { bloques: Bloque[]; sinJuego: string[]; desconocidas: string[] } {
  const bloques: Bloque[] = []
  const sinJuego: string[] = []
  const desconocidas: string[] = []
  const seccion = secciones(wikitexto).find(({ titulo }) => normalizar(titulo) === "obtencion")
  if (!seccion) return { bloques, sinJuego, desconocidas }

  // undefined representa un bloque descartado y null indica que no hay bloque abierto.
  let abierto: Bloque | null | undefined = null
  let tieneAsterisco = false
  for (const linea of seccion.cuerpo.split("\n").map((linea) => linea.trim())) {
    const cabecera = /^(=+)\s*(.*?)\s*\1$/.exec(linea)
    if (linea.startsWith(";") || cabecera) {
      tieneAsterisco = false
      const titulo = textoLimpio(cabecera ? cabecera[2] : linea.slice(1))
      const tituloNormalizado = normalizar(titulo)
      if (SPINOFFS_FUERA.some((spinoff) => tituloNormalizado.includes(spinoff))) {
        abierto = undefined
        continue
      }
      const juegos = juegosDeTitulo(titulo, TODOS)
      if (juegos?.length) {
        abierto = { linea, juegos, vinetas: [] }
        bloques.push(abierto)
      } else if (juegos === null && GEN6_FUERA.some((patron) => patron.test(tituloNormalizado))) {
        abierto = undefined
      } else if (juegos === null && cabecera) {
        abierto = null
      } else {
        if (juegos === null) desconocidas.push(linea)
        abierto = undefined
      }
    } else if (linea.startsWith("*") || (!tieneAsterisco && /^:(?!:)/.test(linea) && abierto?.linea.startsWith(";"))) {
      if (linea.startsWith("*")) tieneAsterisco = true
      const vineta = linea.replace(/^[*:]+\s*/, "")
      if (abierto === null) sinJuego.push(vineta)
      else abierto?.vinetas.push(vineta)
    }
  }
  return { bloques, sinJuego, desconocidas }
}

export function juegosDeVineta(
  vineta: string, juegos: readonly ClaveJuego[], avisar: (restriccion: string) => void,
): readonly ClaveJuego[] {
  let ediciones = juegos
  for (const [, contenido] of vineta.matchAll(/\(([^()]*)\)/g)) {
    const restriccion = contenido.trim()
    if (!/^solo en\b/.test(normalizar(restriccion))) continue

    const juegosRestriccion = juegosDeTitulo(restriccion, juegos)
    if (juegosRestriccion === null) continue
    const coincidentes = ediciones.filter((juego) => juegosRestriccion.includes(juego))
    if (coincidentes.length) ediciones = coincidentes
    else avisar(restriccion)
  }
  return ediciones
}

/** Ediciones de una viñeta: primero «(solo en …)» y después la marca final.
 *  `marca` solo viene si la marca final restringe el bloque (para quitarla del texto). */
export function edicionesDeVineta(
  vineta: string, juegos: readonly ClaveJuego[], avisar: (restriccion: string) => void,
): { ediciones: readonly ClaveJuego[]; marca: string | null } {
  const ediciones = juegosDeVineta(vineta, juegos, avisar)
  const m = marcaDeEdicion(vineta)
  if (!m) return { ediciones, marca: null }
  const coincidentes = ediciones.filter((juego) => m.juegos.includes(juego))
  if (!coincidentes.length) {
    avisar(m.marca)
    return { ediciones, marca: null }
  }
  const marca = juegos.some((juego) => !m.juegos.includes(juego)) ? m.marca : null
  return { ediciones: coincidentes, marca }
}

export function lugaresDe(vineta: string, lugares: Map<string, string>): string[] {
  const encontrados = new Set<string>()
  for (const { destino } of enlaces(sinPlantillas(vineta))) {
    const slug = lugares.get(normalizar(destino))
    if (slug !== undefined) encontrados.add(slug)
  }
  return [...encontrados]
}

const CANJES: readonly (readonly [RegExp, Moneda])[] = [
  [/([\d.]+)\s*(?:\[\[)?Pok[eé]vales?/i, "pv"],
  [/([\d.]+)\s*fichas/i, "fichas"],
  [/([\d.]+)\s*(?:\[\[)?(?:PB|Puntos de Batalla)\b/i, "pb"],
]

export function viaPorCodigo(vineta: string, lugares: Map<string, string>): ViaObjeto | null {
  const texto = limpiar(vineta)
  const venta = /a la venta/i.test(texto) && /por\s+([\d.]+)\s*₽/i.exec(texto)
  if (venta) {
    return { metodo: "tienda", lugares: lugaresDe(vineta, lugares), precio: numero(venta[1]), moneda: "pm", condicion: null, texto }
  }
  for (const [patron, moneda] of CANJES) {
    const canje = patron.exec(texto)
    if (canje) {
      return { metodo: "canje", lugares: lugaresDe(vineta, lugares), precio: numero(canje[1]), moneda, condicion: null, texto }
    }
  }
  if (/habilidad\s+\[\[(?:[^\]|]*\/)?recogida/i.test(vineta)) {
    return { metodo: "recogida", lugares: [], precio: null, moneda: null, condicion: null, texto }
  }
  return null
}
