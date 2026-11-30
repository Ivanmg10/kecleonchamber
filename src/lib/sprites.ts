import { juego, type ClaveJuego } from "./juegos"

const SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites"

/** Generación del icono de menú: IV para los juegos de gen 4 (Battle Revolution incluido), V para los de gen 5 y III para el resto. */
function generacionIcono(k: ClaveJuego): "iii" | "iv" | "v" {
  const { gen } = juego(k)
  return gen === 4 ? "iv" : gen === 5 ? "v" : "iii"
}

export const iconoMenu = (n: number, k: ClaveJuego): string =>
  `${SPR}/pokemon/versions/generation-${generacionIcono(k)}/icons/${n}.png`

/** Icono del panel de juegos (se pinta a 40×30). */
export const iconoPanel = (n: number): string => `${SPR}/pokemon/versions/generation-vii/icons/${n}.png`
