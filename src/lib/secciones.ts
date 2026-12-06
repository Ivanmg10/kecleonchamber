import { grupoMt } from "@data/enJuego"
import { eventos, indiceLugares } from "./datos"
import { juegosDeEvento } from "./eventos"
import { juego, type ClaveJuego } from "./juegos"

export type Seccion = { ruta: string; etiqueta: string; juegos: (k: ClaveJuego) => boolean }

function tieneCria(k: ClaveJuego): boolean {
  const { gen, spinoff } = juego(k)
  return gen >= 2 && gen <= 5 && !spinoff
}

export const SECCIONES: Seccion[] = [
  { ruta: "pokedex", etiqueta: "Pokédex", juegos: () => true },
  { ruta: "lugares", etiqueta: "Lugares", juegos: (k) => indiceLugares().some((l) => l.juegos.includes(k)) },
  { ruta: "mt", etiqueta: "MT y MO", juegos: (k) => grupoMt(k) !== null },
  { ruta: "eventos", etiqueta: "Eventos", juegos: (k) => eventos().some((e) => juegosDeEvento(e).includes(k)) },
  { ruta: "oscuros", etiqueta: "Pokémon oscuros", juegos: (k) => k === "colosseum" || k === "xd" },
  { ruta: "capturas", etiqueta: "Capturas", juegos: () => true },
  { ruta: "cria", etiqueta: "Cría", juegos: tieneCria },
  { ruta: "cria/grupos", etiqueta: "Grupos huevo", juegos: tieneCria },
]
