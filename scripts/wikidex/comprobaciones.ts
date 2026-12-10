import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { ABREVIATURAS, JUEGOS } from "../../data/juegos"
import { registrarEventos } from "./eventos/gate-eventos"
import { registrar } from "./gate"
import { registrarLugares } from "./lugares/gate-lugares"
import { registrarObjetos } from "./objetos/gate-objetos"
import { registrarPokemon } from "./pokemon/gate-pokemon"
import { registrarSprites } from "./sprites/gate-sprites"

function duplicados(valores: string[]): string[] {
  return valores.filter((v, i) => valores.indexOf(v) !== i)
}

function comprobarCatalogoJuegos(): string[] {
  const errores: string[] = []
  const claves = new Set<string>(JUEGOS.map((j) => j.clave))
  for (const [abreviatura, juegos] of Object.entries(ABREVIATURAS)) {
    for (const k of juegos) {
      if (!claves.has(k)) {
        errores.push(`abreviatura ${abreviatura}: juego desconocido ${k}`)
      }
    }
  }
  for (const k of duplicados(JUEGOS.map((j) => j.clave))) {
    errores.push(`clave de juego duplicada: ${k}`)
  }
  const localizaciones = JUEGOS.map((j) => j.claveLocalizacion).filter((c) => c !== null)
  for (const k of duplicados(localizaciones)) {
    errores.push(`claveLocalizacion duplicada: ${k}`)
  }
  return errores
}

const RESTOS_WIKI = /\{\{|\}\}|\[\[|\]\]|\{\||\|\}|\||\[http|&(?:#(?:x[\da-f]+|\d+)|[a-z][a-z\d]*);|\(\s*\)| ,| \.(?!\.\.)|,\s*,|:\s*,|\brutas\s+y\b/gi
const EXCEPCIONES_TEXTO = new Map([
  // La fuente dice «une varias rutas y sirve de atajo»: la conjunción une dos verbos.
  ["lugares/via-subterranea.json.descripcion", "une varias rutas y sirve de atajo"],
])

export function comprobarTextoVisible(valor: unknown, ruta: string): string[] {
  if (typeof valor === "string") {
    const excepcion = EXCEPCIONES_TEXTO.get(ruta)
    const texto = excepcion ? valor.replace(excepcion, "") : valor
    return [...new Set(texto.match(RESTOS_WIKI) ?? [])].map((resto) => `${ruta}: resto de wikitexto «${resto}»`)
  }
  if (Array.isArray(valor)) return valor.flatMap((v, i) => comprobarTextoVisible(v, `${ruta}[${i}]`))
  if (valor && typeof valor === "object") {
    return Object.entries(valor).flatMap(([k, v]) => comprobarTextoVisible(v, `${ruta}.${k}`))
  }
  return []
}

function comprobarTextos(dirData: string): string[] {
  const tipos = ["pokemon", "movimientos", "lugares", "objetos", "eventos"]
  const archivos = tipos.flatMap((tipo) => {
    const carpeta = path.join(dirData, tipo)
    const fichas = existsSync(carpeta) ? readdirSync(carpeta).filter((n) => n.endsWith(".json")) : []
    return [`${tipo}.json`, ...fichas.map((n) => `${tipo}/${n}`)]
  })
  return archivos.flatMap((archivo) => {
    const destino = path.join(dirData, archivo)
    if (!existsSync(destino)) return [] // Los gates de cada catálogo informan de las ausencias.
    return comprobarTextoVisible(JSON.parse(readFileSync(destino, "utf8")), archivo)
  })
}

export function registrarComprobaciones(dirData = "data"): void {
  registrar("catálogo de juegos", comprobarCatalogoJuegos)
  registrar("datos · textos visibles", () => comprobarTextos(dirData))
  registrarPokemon(dirData)
  registrarLugares(dirData)
  registrarEventos(dirData)
  registrarObjetos(dirData)
  registrarSprites(dirData)
}
