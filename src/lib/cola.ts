import { esOp, type Op, type TipoMarca } from "./ops"
import type { ClaveJuego } from "./juegos"

export interface OpCola extends Op {
  id: string
}

export const CLAVE_COLA = "kc:cola"

/** Lee la cola guardada. JSON roto, ausente o con entradas mal formadas: lo que no sirva se descarta. */
export function leerCola(s: Pick<Storage, "getItem">): OpCola[] {
  try {
    const x: unknown = JSON.parse(s.getItem(CLAVE_COLA) ?? "[]")
    if (!Array.isArray(x)) return []
    return x.filter((o): o is OpCola => esOp(o) && typeof (o as { id?: unknown }).id === "string")
  } catch {
    return []
  }
}

/** Añade al final. El `id` lo pone `crypto.randomUUID()`. */
export function encolar(cola: OpCola[], op: Op): OpCola[] {
  return [...cola, { ...op, id: crypto.randomUUID() }]
}

/** Quita las operaciones ya enviadas. */
export function confirmar(cola: OpCola[], ids: string[]): OpCola[] {
  const enviadas = new Set(ids)
  return cola.filter((o) => !enviadas.has(o.id))
}

/** Marcas del juego: lo que dice el servidor con las operaciones pendientes encima, en orden. */
export function aplicar(
  base: Record<TipoMarca, string[]>,
  cola: OpCola[],
  juego: ClaveJuego,
): Record<TipoMarca, Set<string>> {
  const marcas: Record<TipoMarca, Set<string>> = {
    captura: new Set(base.captura),
    vencido: new Set(base.vencido),
    recogido: new Set(base.recogido),
  }
  for (const o of cola) {
    if (o.juego !== juego) continue
    if (o.valor) marcas[o.tipo].add(o.clave)
    else marcas[o.tipo].delete(o.clave)
  }
  return marcas
}
