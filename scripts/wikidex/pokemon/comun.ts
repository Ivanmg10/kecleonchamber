import { ABREVIATURAS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import { JUEGOS_PRINCIPALES, genDe } from "../../../data/enJuego"
import type { Clase, Gen, Tipo } from "../../../data/tipos"
import { plantillas, textoLimpio } from "../wikitext"

export const ORDINALES: Record<string, number> = {
  primera: 1, segunda: 2, tercera: 3, cuarta: 4, quinta: 5, sexta: 6, septima: 7, séptima: 7, octava: 8, novena: 9,
}

const ORD = "(primera|segunda|tercera|cuarta|quinta|sexta|septima|octava|novena)"

function sinTildes(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "")
}

/** Minúsculas, sin tildes y sin espacios repetidos. */
export function normalizar(s: string): string {
  return sinTildes(s).toLowerCase().replace(/\s+/g, " ").trim()
}

export function slug(nombre: string): string {
  return sinTildes(nombre)
    .toLowerCase()
    .replace(/♀/g, " hembra")
    .replace(/♂/g, " macho")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function nombres(titulo: string): { nombre: string; hispano: string | null } {
  const i = titulo.indexOf("/")
  return i < 0 ? { nombre: titulo, hispano: null } : { nombre: titulo.slice(i + 1), hispano: titulo.slice(0, i) }
}

function sinPlantillas(s: string): string {
  let cursor = 0
  let out = ""
  for (const p of plantillas(s)) {
    if (p.inicio < cursor) continue // anidada: ya la cubre su plantilla exterior
    out += s.slice(cursor, p.inicio)
    cursor = p.fin
    const elegido =
      p.nombre === "N" || p.nombre === "NombreHaEs" ? p.posicionales[1] : p.nombre === "EnlaceHaEs" ? p.posicionales[2] : p.nombre === "T" ? p.posicionales[0] : ""
    if (elegido) out += sinPlantillas(elegido)
  }
  return out + s.slice(cursor)
}

export function limpiar(wikitexto: string): string {
  return textoLimpio(sinPlantillas(wikitexto)).replace(/[^\S\n]+/g, " ").trim()
}

export function numero(s: string): number | null {
  const t = s
    .replace(/<ref\b[^>]*\/>/gi, "")
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
  const m = /\d[\d.,]*/.exec(t)
  if (!m) return null
  const crudo = m[0].replace(/[.,]+$/, "")
  const n = crudo.includes(",")
    ? crudo.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(\.\d{3})+$/.test(crudo)
      ? crudo.replace(/\./g, "")
      : crudo
  const v = Number(n)
  return Number.isNaN(v) ? null : v
}

export function rango(titulo: string): { desde: number; hasta: number | null } | null {
  const t = normalizar(limpiar(titulo)).replace(/[.:]+$/, "")
  const o = (s: string) => ORDINALES[s]
  let m: RegExpExecArray | null
  // Los rangos se buscan en cualquier punto del título (p. ej. el title de un <sup>); una sola generación, solo si es el título entero.
  if ((m = new RegExp(`\\ba partir de (?:la )?${ORD}\\b`).exec(t))) return { desde: o(m[1]), hasta: null }
  if ((m = new RegExp(`\\b(?:de|desde) (?:la )?${ORD} (?:a|hasta) (?:la )?${ORD}\\b`).exec(t))) return { desde: o(m[1]), hasta: o(m[2]) }
  if ((m = new RegExp(`\\bdesde (?:la )?${ORD}(?: generacion)? hasta (?!(?:la )?${ORD}\\b)`).exec(t))) return { desde: o(m[1]), hasta: null }
  if ((m = new RegExp(`\\b${ORD} y (?:la )?${ORD}\\b`).exec(t))) return { desde: o(m[1]), hasta: o(m[2]) }
  if ((m = new RegExp(`\\bhasta (?:la )?${ORD}\\b`).exec(t))) return { desde: 1, hasta: o(m[1]) }
  if ((m = new RegExp(`\\bantes de (?:la )?${ORD}\\b`).exec(t))) return { desde: 1, hasta: o(m[1]) - 1 }
  if ((m = new RegExp(`^(?:en )?(?:la )?${ORD} generacion$`).exec(t))) return { desde: o(m[1]), hasta: o(m[1]) }
  return null
}

const TABLA_MARCAS: Record<string, readonly ClaveJuego[]> = {
  ...ABREVIATURAS,
  C: ["cristal"],
  Cr: ["cristal"],
  XD: ["xd"],
  PtHGSS: ["platino", "heartgold", "soulsilver"],
}
const TABLA_MARCAS_MIN = new Map(Object.entries(TABLA_MARCAS).map(([k, v]) => [k.toLowerCase(), v]))

export function juegosDeMarca(abbr: string): readonly ClaveJuego[] | null {
  const a = abbr.trim()
  if (Object.hasOwn(TABLA_MARCAS, a)) return TABLA_MARCAS[a]
  // La caja se ignora de reserva ("RF", "VH" en las subpáginas de Deoxys): ninguna clave choca en minúsculas.
  return TABLA_MARCAS_MIN.get(a.toLowerCase()) ?? null
}

export function juegosDeSufijo(sufijo: string): { juegos: readonly ClaveJuego[]; forma: string | null } | null {
  const m = /^(\S+?)(?:\s*\(([^)]*)\))?$/.exec(sufijo.trim())
  if (!m) return null
  const forma = m[2] ? m[2].trim().toLowerCase() : null
  const g = /^G([1-5])$/.exec(m[1])
  if (g) return { juegos: JUEGOS_PRINCIPALES.filter((j) => genDe(j) === Number(g[1])), forma }
  const juegos = juegosDeMarca(m[1])
  return juegos ? { juegos, forma } : null
}

export const TIPOS: readonly Tipo[] = [
  "normal", "lucha", "volador", "veneno", "tierra", "roca", "bicho", "fantasma", "acero",
  "fuego", "agua", "planta", "electrico", "psiquico", "hielo", "dragon", "siniestro", "desconocido",
]

export function normalizarTipo(s: string): Tipo | "hada" | null {
  const t = normalizar(limpiar(s))
  if (t === "???" || t === "desconocido") return "desconocido"
  if (t === "hada") return "hada"
  return (TIPOS as readonly string[]).includes(t) ? (t as Tipo) : null
}

const ESPECIALES: readonly Tipo[] = ["fuego", "agua", "planta", "electrico", "psiquico", "hielo", "dragon", "siniestro"]

export function claseEnGen(tipo: Tipo, claseActual: Clase, gen: Gen): Clase {
  if (gen >= 4 || claseActual === "estado") return claseActual
  return ESPECIALES.includes(tipo) ? "especial" : "fisico"
}

export interface Celda { atributos: string; contenido: string }

/** Parte `s` por `sep` fuera de [[ ]] y {{ }}. */
function partirFuera(s: string, sep: string): string[] {
  const trozos: string[] = []
  let prof = 0
  let desde = 0
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith("[[", i) || s.startsWith("{{", i)) {
      prof++
      i++
    } else if (s.startsWith("]]", i) || s.startsWith("}}", i)) {
      prof = Math.max(0, prof - 1)
      i++
    } else if (prof === 0 && s.startsWith(sep, i)) {
      trozos.push(s.slice(desde, i))
      i += sep.length - 1
      desde = i + 1
    }
  }
  trozos.push(s.slice(desde))
  return trozos
}

function celda(texto: string): Celda {
  // El primer "|" fuera de enlaces y plantillas separa atributos y contenido.
  const partes = partirFuera(texto, "|")
  return partes.length > 1
    ? { atributos: partes[0].trim(), contenido: partes.slice(1).join("|").trim() }
    : { atributos: "", contenido: texto.trim() }
}

function sinCerrar(s: string): boolean {
  const cuenta = (a: string) => s.split(a).length - 1
  return cuenta("{{") > cuenta("}}") || cuenta("[[") > cuenta("]]")
}

function parsearTabla(lineas: string[]): Celda[][] {
  const filas: Celda[][] = [[]]
  let profundidad = 0 // tablas anidadas dentro de la actual
  const ultima = (): Celda | undefined => filas[filas.length - 1].at(-1)
  for (const linea of lineas) {
    const t = linea.trimStart()
    const u = ultima()
    if (profundidad > 0 || t.startsWith("{|")) {
      if (t.startsWith("{|")) profundidad++
      else if (t.startsWith("|}")) profundidad--
      if (u) u.contenido += "\n" + linea
    } else if (u && sinCerrar(u.contenido)) {
      u.contenido += "\n" + linea
    } else if (t.startsWith("|-")) {
      filas.push([])
    } else if (t.startsWith("|+")) {
      continue
    } else if (t.startsWith("|") || t.startsWith("!")) {
      const cuerpo = t.slice(1)
      const trozos = partirFuera(cuerpo, "||").flatMap((x) => (t[0] === "!" ? partirFuera(x, "!!") : [x]))
      for (const x of trozos) filas[filas.length - 1].push(celda(x))
    } else if (u) {
      u.contenido += "\n" + linea
    }
  }
  for (const f of filas) for (const c of f) c.contenido = c.contenido.trim()
  return filas.filter((f) => f.length > 0)
}

export function tablas(wikitexto: string, clase: string): { inicio: number; cabecera: Celda[]; filas: Celda[][] }[] {
  const lineas = wikitexto.split("\n")
  const posiciones: number[] = []
  let pos = 0
  for (const l of lineas) {
    posiciones.push(pos)
    pos += l.length + 1
  }
  const out: { inicio: number; cabecera: Celda[]; filas: Celda[][] }[] = []
  for (let i = 0; i < lineas.length; i++) {
    const t = lineas[i].trimStart()
    if (!t.startsWith("{|")) continue
    const cl = /class\s*=\s*"([^"]*)"/i.exec(t)
    if (!cl || !cl[1].toLowerCase().includes(clase.toLowerCase())) continue
    let prof = 1
    let j = i + 1
    for (; j < lineas.length; j++) {
      const u = lineas[j].trimStart()
      if (u.startsWith("{|")) prof++
      else if (u.startsWith("|}") && --prof === 0) break
    }
    const filas = parsearTabla(lineas.slice(i + 1, j))
    if (filas.length === 0) continue
    out.push({ inicio: posiciones[i] + (lineas[i].length - t.length), cabecera: filas[0], filas: filas.slice(1) })
  }
  return out
}

export type Resolver = (nombre: string) => string | null
