import { grupoMt } from "@data/enJuego"
import type { ClaveJuego } from "./juegos"

export const claveMarca = (slug: string, n: number): string => `${slug}-${n}`

export function enlaceObjeto(slug: string | null, k: ClaveJuego): string | null {
  if (!slug) return null
  const seccion = /^m[to]\d+$/.test(slug) && grupoMt(k) ? "mt" : "objetos"
  return `/${k}/${seccion}/${slug}`
}
