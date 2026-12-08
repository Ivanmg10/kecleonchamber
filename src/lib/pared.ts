import type { Gen } from "@data/tipos"

/** Versión de las láminas: súbela (v2, v3…) si se regeneran con otro contenido, para no servir la vieja desde la caché. */
export const VERSION_LAMINAS = "v1"
export const COLUMNAS_LAMINA = 32
export const LADO_ICONO = 32

/** Ruta pública de la lámina de iconos de la pared para una generación. */
export const laminaPared = (gen: Gen): string => `/pared/${VERSION_LAMINAS}/gen-${gen}.png`

/** Columna y fila del icono `n` (número nacional, desde 1) en la lámina. */
export const celdaEnLamina = (n: number): { c: number; f: number } => ({
  c: (n - 1) % COLUMNAS_LAMINA,
  f: Math.floor((n - 1) / COLUMNAS_LAMINA),
})
