import { esClaveJuego, type ClaveJuego } from "./juegos"

export type Reciente = { juego: ClaveJuego; href: string; nombre: string; icono: string }
export const CLAVE_RECIENTES = "kc:recientes"

export function anotar(lista: Reciente[], r: Reciente): Reciente[] {
  const porJuego = new Map<ClaveJuego, number>()
  return [r, ...lista.filter(({ href }) => href !== r.href)].filter(({ juego }) => {
    const cantidad = porJuego.get(juego) ?? 0
    if (cantidad >= 5) return false
    porJuego.set(juego, cantidad + 1)
    return true
  })
}

export function delJuego(lista: Reciente[], k: ClaveJuego): Reciente[] {
  return lista.filter(({ juego }) => juego === k)
}

function esReciente(x: unknown): x is Reciente {
  if (typeof x !== "object" || x === null) return false
  const { juego, href, nombre, icono } = x as Partial<Record<keyof Reciente, unknown>>
  return typeof juego === "string" && esClaveJuego(juego)
    && typeof href === "string" && typeof nombre === "string" && typeof icono === "string"
}

export function leerRecientes(s: Pick<Storage, "getItem">): Reciente[] {
  try {
    const lista: unknown = JSON.parse(s.getItem(CLAVE_RECIENTES) ?? "[]")
    return Array.isArray(lista) ? lista.filter(esReciente) : []
  } catch {
    return []
  }
}
