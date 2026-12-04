import type { ClaveJuego } from "../../../data/juegos"
import { JUEGOS_PRINCIPALES, genDe } from "../../../data/enJuego"
import type { Clase, Gen, Tipo } from "../../../data/tipos"
import { juegosDeMarca, limpiar, normalizar } from "../comun"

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
