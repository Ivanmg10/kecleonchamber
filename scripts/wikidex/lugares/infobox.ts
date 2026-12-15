import { JUEGOS_PRINCIPALES } from "../../../data/enJuego"
import type { ClaveJuego } from "../../../data/juegos"
import type { Conexion, TipoLugar } from "../../../data/tipos"
import { ORDINALES, juegosDeMarca, limpiar, nombres, normalizar, slug } from "../comun"
import { enlaces, plantillas, plantillasLlamadas } from "../wikitext"
import { juegosDeTitulo } from "./comun"

export const INFOBOXES: readonly (Exclude<TipoLugar, "otro"> | "lugar")[] = [
  "ruta", "ciudad", "pueblo", "bosque", "cueva", "edificio", "isla", "gimnasio", "lugar",
]

export function tipoDeInfobox(nombre: string): TipoLugar {
  const clave = normalizar(nombre)
  const tipo = INFOBOXES.find((nombre) => nombre === clave)
  return tipo === "lugar" ? "otro" : tipo ?? "otro"
}

const ABREVIATURAS_IMAGEN: Record<string, ClaveJuego[]> = {
  n: ["negro"], b: ["blanco"], n2: ["negro2"], b2: ["blanco2"],
}

const ORDINAL = new RegExp("\\b(?:" + [...new Set(Object.keys(ORDINALES).map(normalizar))].join("|") + ")\\b", "g")

export interface DatosInfobox {
  nombre: string
  nombreHispano: string | null
  conexiones: Conexion[]
  imagenes: { archivo: string; juegos: ClaveJuego[] | null }[]
  generaciones: number[] | null
  mapa: string | null
  descartadas: string[]
}

function leerConexiones(valor: string): Conexion[] {
  const conexiones: Conexion[] = []
  for (const trozo of valor.split(/<br\s*\/?>|,/i)) {
    const [enlace] = enlaces(trozo)
    if (!enlace) continue
    const despues = trozo.slice(trozo.indexOf("]]") + 2)
    const direccion = /\(([^)]*)\)/.exec(despues)?.[1]
    conexiones.push({
      nombre: limpiar(enlace.texto || enlace.destino),
      slug: slug(enlace.destino),
      direccion: direccion ? limpiar(direccion).toLowerCase() || null : null,
    })
  }
  return conexiones
}

function archivoDe(valor: string): string {
  const enlace = /^\[\[\s*([^|\[\]]+)(?:\|[^\[\]]*)?\]\]$/.exec(valor)
  if (!enlace && valor.includes("[[")) return ""
  return limpiar((enlace?.[1] ?? valor).replace(/^\s*:?\s*(?:archivo|imagen|file):\s*/i, ""))
    .replace(/[\u200e\u200f]+$/, "")
    .trimEnd()
}

export function generacionesDeEncabezados(texto: string): number[] | null {
  // «=== Primera, tercera y séptima generación ===» cuenta las tres.
  const patron = /^={2,4}[ \t]*\[{0,2}((?:[a-zé]+(?:,[ \t]*|[ \t]+y[ \t]+))*[a-zé]+)[ _]generación/gim
  const generaciones = new Set<number>()
  for (const [, lista] of texto.matchAll(patron)) {
    const ordinales = lista.toLowerCase().split(/,\s*|\s+y\s+/)
    if (ordinales.every((o) => o in ORDINALES)) for (const o of ordinales) generaciones.add(ORDINALES[o])
  }
  return generaciones.size ? [...generaciones].sort((a, b) => a - b) : null
}

function leerGeneraciones(valor: string): number[] | null {
  const generaciones = new Set<number>()
  for (const { posicionales: [generacion] } of plantillasLlamadas(valor, (nombre) => nombre.toLowerCase() === "gen")) {
    if (generacion && /^\d+$/.test(generacion)) generaciones.add(Number(generacion))
  }
  for (const [ordinal] of normalizar(limpiar(valor)).matchAll(ORDINAL)) {
    generaciones.add(ORDINALES[ordinal])
  }
  return generaciones.size ? [...generaciones].sort((a, b) => a - b) : null
}

function leerSelector(valor: string, juegosDelLugar: readonly ClaveJuego[], datos: DatosInfobox): void {
  for (const [, bloque] of valor.matchAll(/<div\b[^>]*\bclass\s*=\s*["'][^"']*\bimageswitch_links\b[^"']*["'][^>]*>([\s\S]*?)<\/div\s*>/gi)) {
    // enlaces omite los enlaces de archivo sin dos puntos.
    for (const [, nombre, etiqueta] of bloque.matchAll(/\[\[\s*:?\s*Archivo:\s*([^|[\]]+)\|([^[\]]*)\]\]/gi)) {
      const archivo = archivoDe(nombre)
      if (!archivo) continue
      const juegos = juegosDeTitulo(etiqueta, juegosDelLugar)
      if (juegos === null) datos.descartadas.push(archivo)
      else if (juegos.length) datos.imagenes.push({ archivo, juegos })
    }
  }
}

export function leerInfobox(
  titulo: string,
  wikitexto: string,
  juegosDelLugar: readonly ClaveJuego[] = JUEGOS_PRINCIPALES,
): DatosInfobox {
  const { nombre, hispano } = nombres(titulo)
  const datos: DatosInfobox = {
    nombre, nombreHispano: hispano, conexiones: [], imagenes: [], generaciones: null, mapa: null, descartadas: [],
  }
  // La apertura de tabla con { y {{!}} juntos parece un parámetro de plantilla.
  const texto = wikitexto.replace(/^([ \t]*)\{\{\{!\}\}/gm, "$1{ {{!}}")
  const infobox = plantillas(texto).find((p) => INFOBOXES.some((tipo) => tipo === normalizar(p.nombre)))
  if (!infobox) {
    datos.descartadas.push("sin infobox")
    return datos
  }

  for (const [campo, valor] of Object.entries(infobox.nombrados)) {
    const clave = normalizar(campo)
    if (clave === "lugares") datos.conexiones = leerConexiones(valor)
    if (clave === "mapa") datos.mapa = archivoDe(valor) || null
    if (clave === "generaciones" || clave === "generacion") datos.generaciones = leerGeneraciones(valor)
    if (clave === "imagen especial" && normalizar(valor) === "si") continue
    if (clave !== "imagen" && !clave.startsWith("imagen ") && clave !== "imagenmedalla") continue
    if (clave === "imagen" && /imageswitch/i.test(valor)) {
      leerSelector(valor, juegosDelLugar, datos)
      continue
    }

    const abbr = clave.startsWith("imagen ") ? campo.trim().replace(/\s+/g, " ").slice(7) : null
    const abreviatura = clave.slice(7)
    const juegos = abbr === null ? null : juegosDeMarca(abbr)
      ?? (Object.hasOwn(ABREVIATURAS_IMAGEN, abreviatura) ? ABREVIATURAS_IMAGEN[abreviatura] : null)
    if (clave === "imagenmedalla" || (abbr !== null && juegos === null)) {
      datos.descartadas.push(campo)
      continue
    }
    const archivo = archivoDe(valor)
    if (archivo) datos.imagenes.push({ archivo, juegos: juegos && [...juegos] })
  }
  return datos
}
