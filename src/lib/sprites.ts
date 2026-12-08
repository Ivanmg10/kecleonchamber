import type { Gen, Tipo } from "@data/tipos"
import { juego, type ClaveJuego } from "./juegos"

const SPR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites"

/** Juego de iconos de menú: IV para la gen 4, V para la gen 5 y III para las gen 1 a 3. */
function generacionIcono(gen: Gen): "iii" | "iv" | "v" {
  return gen === 4 ? "iv" : gen === 5 ? "v" : "iii"
}

/** Icono de menú del Pokémon `n` con los iconos de la generación `gen`. */
export const iconoDeGen = (n: number, gen: Gen): string =>
  `${SPR}/pokemon/versions/generation-${generacionIcono(gen)}/icons/${n}.png`

export const iconoMenu = (n: number, k: ClaveJuego): string =>
  iconoDeGen(n, juego(k).gen)

/** Icono del panel de juegos (se pinta a 40×30). */
export const iconoPanel = (n: number): string => `${SPR}/pokemon/versions/generation-vii/icons/${n}.png`

const CARPETA: Record<ClaveJuego, string> = {
  rojo: "generation-i/red-blue/transparent",
  azul: "generation-i/red-blue/transparent",
  amarillo: "generation-i/yellow/transparent",
  oro: "generation-ii/gold/transparent",
  plata: "generation-ii/silver/transparent",
  cristal: "generation-ii/crystal/transparent",
  rubi: "generation-iii/ruby-sapphire",
  zafiro: "generation-iii/ruby-sapphire",
  esmeralda: "generation-iii/emerald",
  colosseum: "generation-iii/emerald",
  xd: "generation-iii/emerald",
  rojofuego: "generation-iii/firered-leafgreen",
  verdehoja: "generation-iii/firered-leafgreen",
  diamante: "generation-iv/diamond-pearl",
  perla: "generation-iv/diamond-pearl",
  platino: "generation-iv/platinum",
  "battle-revolution": "generation-iv/platinum",
  heartgold: "generation-iv/heartgold-soulsilver",
  soulsilver: "generation-iv/heartgold-soulsilver",
  negro: "generation-v/black-white",
  blanco: "generation-v/black-white",
  negro2: "generation-v/black-white",
  blanco2: "generation-v/black-white",
}

const TIPOS_MT: Record<Tipo, string> = {
  normal: "normal", desconocido: "normal", fuego: "fire", agua: "water", planta: "grass",
  electrico: "electric", hielo: "ice", lucha: "fighting", veneno: "poison", tierra: "ground",
  volador: "flying", psiquico: "psychic", bicho: "bug", roca: "rock", fantasma: "ghost",
  dragon: "dragon", siniestro: "dark", acero: "steel",
}

export const spriteJuego = (sprite: string, k: ClaveJuego): string =>
  `${SPR}/pokemon/versions/${CARPETA[k]}/${sprite}.png`

export const spriteGenerico = (sprite: string): string => `${SPR}/pokemon/${sprite}.png`

export const iconoObjeto = (sprite: string): string => `${SPR}/items/gen5/${sprite}.png`
export const respaldoObjeto = (sprite: string): string => `${SPR}/items/${sprite}.png`

export const iconoMt = (tipo: Tipo): string => iconoObjeto(`tm-${TIPOS_MT[tipo]}`)
