import { mkdir, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import { ABREVIATURAS, JUEGOS } from "../../data/juegos"
import type { ClaveJuego } from "../../data/juegos"
import type { Marca, PorJuego } from "../../data/tipos"
import { plantillas, textoLimpio } from "./wikitext"
import type { Plantilla } from "./wikitext"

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

const CODIGOS_SUP: readonly Record<string, string>[] = [
  { AM: "Amarillo", R: "Rojo", A: "Azul", Y: "Amarillo" },
  { O: "Oro", P: "Plata", C: "Cristal" },
  { RF: "Rojo Fuego", VH: "Verde Hoja", R: "Rubí", Z: "Zafiro", E: "Esmeralda" },
  { PT: "Platino", HG: "HeartGold", SS: "SoulSilver", D: "Diamante", P: "Perla" },
  { N2: "Negro 2", B2: "Blanco 2", N: "Negro", B: "Blanco" },
]

const CLAVES_SUP: readonly Record<string, ClaveJuego>[] = [
  { AM: "amarillo", R: "rojo", A: "azul", Y: "amarillo" },
  { O: "oro", P: "plata", C: "cristal" },
  { RF: "rojofuego", VH: "verdehoja", R: "rubi", Z: "zafiro", E: "esmeralda" },
  { PT: "platino", HG: "heartgold", SS: "soulsilver", D: "diamante", P: "perla" },
  { N2: "negro2", B2: "blanco2", N: "negro", B: "blanco" },
]

/** Juegos de un código de {{Sup/N|…}} (p. ej. "RZ", "Pt", "N2"); null si el código o la generación no se reconocen. */
export function clavesSup(codigo: string, gen: number): ClaveJuego[] | null {
  const codigos = CLAVES_SUP[gen - 1]
  if (!codigos || !codigo) return null
  const juegos = new Set<ClaveJuego>()
  let resto = codigo.toUpperCase()
  while (resto) {
    const clave = Object.keys(codigos).find((c) => resto.startsWith(c))
    if (!clave) return null
    juegos.add(codigos[clave])
    resto = resto.slice(clave.length)
  }
  return JUEGOS.map(({ clave }) => clave).filter((clave) => juegos.has(clave))
}

function juegosSup(codigo: string, gen: number): string {
  const codigos = CODIGOS_SUP[gen - 1]
  const juegos = new Set<string>()
  let resto = codigo.toUpperCase()
  while (resto) {
    const clave = Object.keys(codigos).find((c) => resto.startsWith(c))
    if (!clave) return ""
    juegos.add(codigos[clave])
    resto = resto.slice(clave.length)
  }
  const nombres = [...juegos]
  return nombres.length ? ` (${nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`})` : ""
}

function salidaPlantilla({ nombre, posicionales: [a = "", b = "", c = "", ...resto], nombrados }: Plantilla): string {
  const clave = nombre.toLowerCase()
  switch (clave) {
    case "n": case "nombrehaes": case "idioma": return b
    case "enlacehaes": return c
    case "t": case "clase": return a
    case "rt": return a ? `[[Ruta ${a}|${a.replace(/ \([^()]+\)$/, "")}]]` : ""
    case "!": return "|"
    case "pm": return "₽"
    case "ja": return b ? `${a} (${b})` : a
    case "imagen pop-up": {
      const { ver = "" } = nombrados
      return /^(?:ver|imagen)$/i.test(ver) ? "" : ver
    }
    case "n2b2": return "Negro 2 y Blanco 2"
    case "nb": return "Negro y Blanco"
    case "rz": return "Rubí y Zafiro"
    case "e": return "Esmeralda"
    case "gen": return a ? `gen. ${a}` : ""
    case "p": return [b, c, ...resto].find((t) => t && !/^(?:No emitida|Igual)$/i.test(t)) ?? (a ? `n.º ${a}` : "")
    case "ee": return c || b
  }
  const sup = /^sup\/([1-5])$/.exec(clave)
  return sup ? juegosSup(a, Number(sup[1])) : ""
}

export function sinPlantillas(s: string, mostrarEtiqueta = false): string {
  if (mostrarEtiqueta && s.includes("{{!}}")) {
    // Los separadores dentro de enlaces y parámetros se interpretan al limpiar su propio contenido.
    s = partirFuera(s, "\n").map((linea) => {
      const [, ...etiqueta] = partirFuera(linea, "{{!}}")
      return etiqueta.length ? etiqueta.join("{{!}}").trimStart() : linea
    }).join("\n")
  }
  let cursor = 0
  let out = ""
  for (const p of plantillas(s)) {
    if (p.inicio < cursor) continue // anidada: ya la cubre su plantilla exterior
    out += s.slice(cursor, p.inicio)
    cursor = p.fin
    const elegido = salidaPlantilla(p)
    if (elegido) out += sinPlantillas(elegido, mostrarEtiqueta)
  }
  return out + s.slice(cursor)
}

export function limpiar(wikitexto: string): string {
  return textoLimpio(sinPlantillas(wikitexto, true))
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

export interface Celda { atributos: string; contenido: string }

/** Parte `s` por `sep` fuera de [[ ]] y {{ }}. */
function partirFuera(s: string, sep: string): string[] {
  const trozos: string[] = []
  let prof = 0
  let desde = 0
  for (let i = 0; i < s.length; i++) {
    if (prof === 0 && s.startsWith(sep, i)) {
      trozos.push(s.slice(desde, i))
      i += sep.length - 1
      desde = i + 1
    } else if (s.startsWith("[[", i) || s.startsWith("{{", i)) {
      prof++
      i++
    } else if (s.startsWith("]]", i) || s.startsWith("}}", i)) {
      prof = Math.max(0, prof - 1)
      i++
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

export function tablas(wikitexto: string, clase?: string): { inicio: number; fin: number; cabecera: Celda[]; filas: Celda[][] }[] {
  const lineas = wikitexto.split("\n")
  const posiciones: number[] = []
  let pos = 0
  for (const l of lineas) {
    posiciones.push(pos)
    pos += l.length + 1
  }
  const out: { inicio: number; fin: number; cabecera: Celda[]; filas: Celda[][] }[] = []
  for (let i = 0; i < lineas.length; i++) {
    const t = lineas[i].trimStart()
    if (!t.startsWith("{|")) continue
    const cl = /class\s*=\s*"([^"]*)"/i.exec(t)
    if (clase !== undefined && !cl?.[1].toLowerCase().includes(clase.toLowerCase())) continue
    let prof = 1
    let j = i + 1
    for (; j < lineas.length; j++) {
      const u = lineas[j].trimStart()
      if (u.startsWith("{|")) prof++
      else if (u.startsWith("|}") && --prof === 0) break
    }
    const filas = parsearTabla(lineas.slice(i + 1, j))
    if (filas.length > 0) {
      out.push({ inicio: posiciones[i] + (lineas[i].length - t.length), fin: j < lineas.length ? posiciones[j] + lineas[j].indexOf("|}") + 2 : wikitexto.length, cabecera: filas[0], filas: filas.slice(1) })
    }
    if (clase === undefined) i = j
  }
  return out
}

export type Resolver = (nombre: string) => string | null

const ESPERAS_REINTENTO = [5000, 10000, 20000]

export async function descargarTexto(
  url: string, agente: string, peticion: typeof fetch = fetch,
  dormir = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
): Promise<string> {
  for (let intento = 0; ; intento++) {
    try {
      const respuesta = await peticion(url, { headers: { "User-Agent": agente } })
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
      return await respuesta.text()
    } catch (e) {
      if (intento >= ESPERAS_REINTENTO.length) throw e
      await dormir(ESPERAS_REINTENTO[intento])
    }
  }
}

export async function escribirAtomico(archivo: string, texto: string): Promise<void> {
  await mkdir(path.dirname(archivo), { recursive: true })
  const temporal = `${archivo}.tmp`
  await writeFile(temporal, texto)
  await rename(temporal, archivo)
}

export function json(v: unknown): string {
  return JSON.stringify(v) + "\n"
}

export function compactarPorJuego<T>(
  entradas: Iterable<readonly [ClaveJuego, T | Marca]>,
  compactar: (valor: T | Marca) => boolean = () => true,
): PorJuego<T> {
  const vistos = new Map<string, ClaveJuego>()
  return Object.fromEntries([...entradas].map(([clave, valor]) => {
    if (!compactar(valor)) return [clave, valor]
    const firma = JSON.stringify(valor)
    const anterior = vistos.get(firma)
    if (anterior) return [clave, { igualQue: anterior }]
    vistos.set(firma, clave)
    return [clave, valor]
  })) as PorJuego<T>
}
