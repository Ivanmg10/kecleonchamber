import { esClaveJuego, type ClaveJuego } from "./juegos"

export type TipoMarca = "captura" | "vencido" | "recogido"
export interface Op {
  juego: ClaveJuego
  tipo: TipoMarca
  clave: string
  valor: boolean
}

const TIPOS: readonly string[] = ["captura", "vencido", "recogido"]
const CLAVE = /^[a-z0-9-]{1,120}$/

export function esOp(x: unknown): x is Op {
  if (typeof x !== "object" || x === null) return false
  const o = x as Record<string, unknown>
  return (
    typeof o.juego === "string" && esClaveJuego(o.juego) &&
    typeof o.tipo === "string" && TIPOS.includes(o.tipo) &&
    typeof o.clave === "string" && CLAVE.test(o.clave) &&
    typeof o.valor === "boolean"
  )
}

/** De 1 a 200 operaciones, cada una con juego del catálogo, tipo del enum, clave `[a-z0-9-]{1,120}` y valor booleano. */
export function validarOps(x: unknown): { ok: true; ops: Op[] } | { ok: false; motivo: string } {
  if (!Array.isArray(x) || x.length === 0) return { ok: false, motivo: "hace falta al menos una operación" }
  if (x.length > 200) return { ok: false, motivo: "demasiadas operaciones (máximo 200)" }
  for (const [i, o] of x.entries()) {
    if (!esOp(o)) return { ok: false, motivo: `la operación ${i + 1} no es válida` }
  }
  return { ok: true, ops: x.map(({ juego, tipo, clave, valor }) => ({ juego, tipo, clave, valor })) }
}
