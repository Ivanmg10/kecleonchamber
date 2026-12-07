import { JUEGOS, juego, type ClaveJuego } from "@data/juegos"

export { JUEGOS, juego, type ClaveJuego }

/** Número nacional del Pokémon de portada de cada juego. */
export const PORTADA: Record<ClaveJuego, number> = {
  rojo: 6, azul: 9, amarillo: 25, oro: 250, plata: 249, cristal: 245,
  rubi: 383, zafiro: 382, esmeralda: 384, rojofuego: 6, verdehoja: 3, diamante: 483, perla: 484, platino: 487,
  heartgold: 250, soulsilver: 249, negro: 643, blanco: 644, negro2: 646, blanco2: 646, colosseum: 196, xd: 249,
  "battle-revolution": 395,
}

export const NOMBRE_CORTO: Partial<Record<ClaveJuego, string>> = {
  colosseum: "Colosseum",
  xd: "XD",
  "battle-revolution": "Battle Revolution",
}

export const nombreJuego = (k: ClaveJuego) => NOMBRE_CORTO[k] ?? juego(k).nombre

/** Último número nacional de cada generación. */
export const MAX_NACIONAL = { 1: 151, 2: 251, 3: 386, 4: 493, 5: 649 } as const

export const esClaveJuego = (s: string): s is ClaveJuego => JUEGOS.some((j) => j.clave === s)

export const JUEGO_POR_DEFECTO: ClaveJuego = "esmeralda"

const NUMERALES = ["I", "II", "III", "IV", "V"] as const

/** Grupos del panel: I–V por `gen` (sin spin-offs) y «Orre» con los spin-offs, en el orden del catálogo. */
export function gruposPanel(): { etiqueta: "I" | "II" | "III" | "IV" | "V" | "Orre"; juegos: ClaveJuego[] }[] {
  const grupos: { etiqueta: (typeof NUMERALES)[number] | "Orre"; juegos: ClaveJuego[] }[] = NUMERALES.map((etiqueta, i) => ({
    etiqueta,
    juegos: JUEGOS.filter((j) => !j.spinoff && j.gen === i + 1).map((j) => j.clave),
  }))
  grupos.push({ etiqueta: "Orre", juegos: JUEGOS.filter((j) => j.spinoff).map((j) => j.clave) })
  return grupos
}
