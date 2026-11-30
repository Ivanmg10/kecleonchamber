import { JUEGOS, juego } from "./juegos"
import type { ClaveJuego } from "./juegos"
import type { Gen, GrupoMt, IgualQue, Marca, PorJuego } from "./tipos"

export const JUEGOS_PRINCIPALES: readonly ClaveJuego[] = JUEGOS.filter((j) => !j.spinoff).map((j) => j.clave)

export function esMarca(x: unknown): x is Marca {
  return typeof x === "object" && x !== null && "estado" in x
}

function esIgualQue(x: unknown): x is IgualQue {
  return typeof x === "object" && x !== null && "igualQue" in x
}

/** Valor de un juego, siguiendo `igualQue` un solo salto. */
export function enJuego<T>(v: PorJuego<T>, j: ClaveJuego): T | Marca {
  const x = v[j]
  if (!esIgualQue(x)) return x
  const destino = v[x.igualQue]
  if (esIgualQue(destino)) throw new Error(`igualQue encadenado: ${j} → ${x.igualQue} → ${destino.igualQue}`)
  return destino
}

export function genDe(j: ClaveJuego): Gen {
  return juego(j).gen
}

const GRUPOS_MT: Partial<Record<ClaveJuego, GrupoMt>> = {
  rojo: "1", azul: "1", amarillo: "1",
  oro: "2", plata: "2", cristal: "2",
  rubi: "3-rze", zafiro: "3-rze", esmeralda: "3-rze",
  rojofuego: "3-rfvh", verdehoja: "3-rfvh",
  diamante: "4-dppt", perla: "4-dppt", platino: "4-dppt",
  heartgold: "4-hgss", soulsilver: "4-hgss",
  negro: "5", blanco: "5", negro2: "5", blanco2: "5",
}

export function grupoMt(j: ClaveJuego): GrupoMt | null {
  return GRUPOS_MT[j] ?? null
}
