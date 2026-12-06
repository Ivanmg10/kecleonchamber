import type { Evento } from "@data/tipos"
import type { ClaveJuego } from "./juegos"

export function juegosDeEvento(e: Evento): ClaveJuego[] {
  return Array.isArray(e.juegos) ? e.juegos : ["negro", "blanco", "negro2", "blanco2"]
}
