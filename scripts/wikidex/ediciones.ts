import { JUEGOS } from "../../data/juegos"
import type { ClaveJuego } from "../../data/juegos"
import { clavesSup, juegosDeMarca, limpiar, normalizar } from "./comun"

export interface MarcaEdicion {
  juegos: readonly ClaveJuego[]
  /** La marca tal como queda en el texto limpio, p. ej. "(Esmeralda)" o "(Rubí y Zafiro)". */
  marca: string
}

const nombres = new Map<string, ClaveJuego>(
  JUEGOS.filter(({ spinoff }) => !spinoff).map(({ nombre, clave }) => [normalizar(nombre), clave]),
)
nombres.set("heartgold", "heartgold")
nombres.set("soulsilver", "soulsilver")
const nombresOrdenados = [...nombres.keys()].sort((a, b) => b.length - a.length)
const patronNombre = new RegExp(`\\b(?:${nombresOrdenados.join("|")})\\b`, "g")

function ordenar(juegos: Set<ClaveJuego>): ClaveJuego[] {
  return JUEGOS.map(({ clave }) => clave).filter((clave) => juegos.has(clave))
}

/** Ediciones de un texto que solo nombra ediciones; null si dice algo más o no nombra ninguna. */
export function edicionesNombradas(texto: string): ClaveJuego[] | null {
  const juegos = new Set<ClaveJuego>()
  const resto = normalizar(texto)
    .replace(patronNombre, (nombre) => {
      juegos.add(nombres.get(nombre)!)
      return " "
    })
    .replace(/\b(?:solo|solamente|en|pokemon|y|e|o|la|las|edicion|ediciones)\b|[,/&-]/g, " ")
  for (const palabra of resto.match(/\S+/g) ?? []) {
    const claves = palabra.length >= 2 ? juegosDeMarca(palabra) : null
    if (!claves) return null
    for (const clave of claves) juegos.add(clave)
  }
  return juegos.size ? ordenar(juegos) : null
}

const REFERENCIAS_FINALES = /(?:<ref\b[^>]*\/>\s*|<ref\b[^>]*(?<!\/)>(?:(?!<\/ref>)[\s\S])*<\/ref>\s*)+$/i

function hayOtraMarca(texto: string): boolean {
  if (/\{\{\s*sup\//i.test(texto)) return true
  for (const [, contenido] of texto.matchAll(/\(([^()]*)\)/g)) {
    if (edicionesNombradas(limpiar(contenido)) !== null) return true
  }
  return false
}

/** Marca de edición al final de un trozo de wikitexto crudo (viñeta, descripción o nota de TP/Objeto). */
export function marcaDeEdicion(wikitexto: string): MarcaEdicion | null {
  // Las referencias pueden ir antes o después del signo de puntuación.
  const texto = wikitexto.replace(REFERENCIAS_FINALES, "").trimEnd()
    .replace(/[.;:]$/, "").replace(REFERENCIAS_FINALES, "").trimEnd()
  const grupo = /(?:\{\{\s*sup\/\d\s*\|[^{}|]*\}\}\s*)+$/i.exec(texto)
  if (grupo) {
    if (hayOtraMarca(texto.slice(0, grupo.index))) return null
    const juegos = new Set<ClaveJuego>()
    for (const [, gen, codigo] of grupo[0].matchAll(/sup\/(\d)\s*\|([^{}|]*)\}\}/gi)) {
      const claves = clavesSup(codigo.trim(), Number(gen))
      if (!claves) return null
      for (const clave of claves) juegos.add(clave)
    }
    return { juegos: ordenar(juegos), marca: limpiar(grupo[0]).trim() }
  }
  const parentesis = /\(([^()]*)\)$/.exec(texto)
  if (!parentesis || hayOtraMarca(texto.slice(0, parentesis.index))) return null
  const contenido = limpiar(parentesis[1]).trim()
  const juegos = edicionesNombradas(contenido)
  return juegos ? { juegos, marca: `(${contenido})` } : null
}

/** Quita la última aparición de la marca y arregla espacios y puntuación. */
export function quitarMarca(texto: string, marca: string): string {
  if (!marca) return texto
  const patron = marca.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s*")
  const ultima = [...texto.matchAll(new RegExp(patron, "g"))].at(-1)
  if (!ultima) return texto
  const sinMarca = texto.slice(0, ultima.index) + texto.slice(ultima.index + ultima[0].length)
  return sinMarca.replace(/\s+([.,;:])/g, "$1").replace(/\s{2,}/g, " ").trim()
}
