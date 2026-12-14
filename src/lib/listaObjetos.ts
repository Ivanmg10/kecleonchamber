import type { Bolsillo, MetodoObjeto, Moneda, Tipo } from "@data/tipos"
import { normalizar } from "./texto"

export type LugarFila = { nombre: string; href: string | null; imagen: string | null }
export type PrecioFila = { cantidad: number; moneda: Moneda }
export type ResumenObjeto =
  | { tipo: "vias"; metodos: MetodoObjeto[]; lugares: LugarFila[]; precio: PrecioFila | null }
  | { tipo: "sin_datos" }
  | { tipo: "sin_estructurar" }

export type FilaObjeto = {
  slug: string
  nombre: string
  categoria: string | null
  imagen: { src: string; respaldo: string } | null
  resumen: ResumenObjeto
}

export type FilaMaquina = {
  codigo: string
  slug: string
  movimiento: { slug: string; nombre: string | null }
  tipo: Tipo | null
  lugares: LugarFila[] | null
  precio: PrecioFila | null
  medalla: string | null
}

export type BolsilloObjetos =
  | { id: Bolsillo; etiqueta: string; tipo: "objetos"; objetos: FilaObjeto[] }
  | { id: "mt"; etiqueta: string; tipo: "maquinas"; ocultas: FilaMaquina[]; tecnicas: FilaMaquina[] }

export function coincideConsulta(textos: readonly string[], consulta: string): boolean {
  const n = normalizar(consulta.trim())
  return !n || textos.some((t) => normalizar(t).includes(n))
}

export function gruposPorCategoria<T extends { categoria: string | null }>(
  todos: readonly T[], visibles: readonly T[],
): { categoria: string; filas: T[] }[] | null {
  const grupos = new Map<string, T[]>()
  for (const { categoria } of todos) {
    grupos.set(categoria ?? "Otros", [])
  }
  if (grupos.size < 2) return null

  for (const fila of visibles) {
    grupos.get(fila.categoria ?? "Otros")?.push(fila)
  }

  return [...grupos]
    .filter(([, filas]) => filas.length > 0)
    .sort(([a], [b]) => a === "Otros" ? 1 : b === "Otros" ? -1 : a.localeCompare(b, "es"))
    .map(([categoria, filas]) => ({ categoria, filas }))
}
