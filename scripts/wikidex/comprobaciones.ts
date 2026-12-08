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

export function registrarComprobaciones(dirData?: string): void {
  registrar("catálogo de juegos", comprobarCatalogoJuegos)
  registrarPokemon(dirData)
  registrarLugares(dirData)
  registrarEventos(dirData)
  registrarObjetos(dirData)
  registrarSprites(dirData)
}
