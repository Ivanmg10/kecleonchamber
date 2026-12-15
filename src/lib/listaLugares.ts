import type { Region, Tipo } from "@data/tipos"
import { coincideConsulta } from "./listaObjetos"

export type GrupoLugar = "ruta" | "ciudad" | "bosque" | "cueva" | "isla" | "edificio" | "gimnasio" | "otro"

export const GRUPOS_LUGAR: readonly { id: GrupoLugar; etiqueta: string }[] = [
  { id: "ruta", etiqueta: "Rutas" },
  { id: "ciudad", etiqueta: "Ciudades y pueblos" },
  { id: "bosque", etiqueta: "Bosques" },
  { id: "cueva", etiqueta: "Cuevas" },
  { id: "isla", etiqueta: "Islas" },
  { id: "edificio", etiqueta: "Edificios" },
  { id: "gimnasio", etiqueta: "Gimnasios" },
  { id: "otro", etiqueta: "Otros" },
]

export type ResumenLugar =
  | { tipo: "datos"; especies: number; objetos: number; entrenadores: number; tienda: boolean }
  | { tipo: "lider"; nombre: string; tipoLider: Tipo | null }
  | { tipo: "sin_datos" }
  | { tipo: "sin_estructurar" }
  | { tipo: "vacio" }

export type FilaLugar = {
  slug: string
  nombre: string
  nombreHispano: string | null
  region: Region
  imagen: string | null
  resumen: ResumenLugar
}

export type PestanaLugares = { id: GrupoLugar; etiqueta: string; filas: FilaLugar[] }

export function coincideLugar({ nombre, nombreHispano }: Pick<FilaLugar, "nombre" | "nombreHispano">, consulta: string): boolean {
  return coincideConsulta(nombreHispano ? [nombre, nombreHispano] : [nombre], consulta)
}

export const nombreRegion = (r: Region): string => r[0].toUpperCase() + r.slice(1)

export function gruposPorRegion(
  todas: readonly FilaLugar[], visibles: readonly FilaLugar[], principal: Region | null,
): { region: Region; filas: FilaLugar[] }[] | null {
  const regiones = new Set(todas.map(f => f.region))
  if (regiones.size < 2) return null

  const orden = [...regiones]
  if (principal && regiones.has(principal)) {
    orden.splice(orden.indexOf(principal), 1)
    orden.unshift(principal)
  }
  return orden.map(region => ({ region, filas: visibles.filter(f => f.region === region) }))
    .filter(grupo => grupo.filas.length > 0)
}
