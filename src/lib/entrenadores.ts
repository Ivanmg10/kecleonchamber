import { BASE_SHOWDOWN, SPRITES_ENTRENADORES } from "../../data/sprites-entrenadores"
import { juego, type ClaveJuego } from "./juegos"

function variantesPreferidas(k: ClaveJuego): string[] {
  const { gen } = juego(k)
  if (k === "rubi" || k === "zafiro") return ["gen3rs", "gen3"]
  if (gen === 3) return ["gen3", "gen3rs"]
  if (k === "diamante" || k === "perla") return ["gen4dp", "gen4"]
  if (gen === 4) return ["gen4", "gen4dp"]
  return [""]
}

export function spriteEntrenador(clase: string, k: ClaveJuego): { src: string; respaldo?: string } | null {
  if (!Object.hasOwn(SPRITES_ENTRENADORES, clase)) return null
  const entrada = SPRITES_ENTRENADORES[clase]
  if (entrada === null) return null
  const { id, variantes } = entrada
  const variante = [...variantesPreferidas(k), "", ...variantes].find((v) => variantes.includes(v))
  if (variante === undefined) return null
  const base = `${BASE_SHOWDOWN}/${id}.png`
  if (!variante) return { src: base }
  const src = `${BASE_SHOWDOWN}/${id}-${variante}.png`
  return variantes.includes("") ? { src, respaldo: base } : { src }
}
