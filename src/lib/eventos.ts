import type { Evento, FechaEvento, RegionEvento } from "@data/tipos"
import { indicePorSlug } from "./datos"
import type { ClaveJuego } from "./juegos"

export function juegosDeEvento(e: Evento): ClaveJuego[] {
  return Array.isArray(e.juegos) ? e.juegos : ["negro", "blanco", "negro2", "blanco2"]
}

export const REGIONES: { clave: RegionEvento; corta: "EU" | "JP" | "AM"; nombre: string; faceta: string }[] = [
  { clave: "europa", corta: "EU", nombre: "Europa", faceta: "Repartidos en Europa" },
  { clave: "japon", corta: "JP", nombre: "Japón", faceta: "En Japón" },
  { clave: "america", corta: "AM", nombre: "América", faceta: "En América" },
]

export function eventosDe(k: ClaveJuego, todos: Evento[]): { conJuego: Evento[]; sinJuego: Evento[] } {
  const conJuego: Evento[] = []
  const sinJuego: Evento[] = []
  for (const evento of todos) {
    if (existeEn(evento, k)) {
      (Array.isArray(evento.juegos) ? conJuego : sinJuego).push(evento)
    }
  }
  return { conJuego, sinJuego }
}

export function existeEn(e: Evento, k: ClaveJuego): boolean {
  return juegosDeEvento(e).includes(k)
}

export function textoFecha(f: FechaEvento): string {
  if ("texto" in f) return f.texto
  return f.estado === "no_realizado" ? "No se repartió" : "Sin datos"
}

export function esTextoDeNoReparto(texto: string): boolean {
  return /^No se realiz/i.test(texto)
}

export function repartidoEn(e: Evento, r: RegionEvento): boolean {
  const fecha = e.fechas[r]
  return "texto" in fecha && Boolean(fecha.texto) && !esTextoDeNoReparto(fecha.texto)
}

export function nivelUnico(e: Evento): number | null {
  if (!Array.isArray(e.pokemon)) return null
  const niveles = new Set(e.pokemon.map(({ nivel }) => nivel).filter((nivel) => nivel !== null))
  return niveles.size === 1 ? niveles.values().next().value ?? null : null
}

export function iconosDe(e: Evento): { slug: string; nacional: number; nombre: string }[] {
  if (!Array.isArray(e.pokemon)) return []
  const indice = indicePorSlug()
  const especies = new Set<string>()
  const iconos = []
  for (const { slug } of e.pokemon) {
    const pokemon = slug ? indice.get(slug) : undefined
    if (!pokemon || especies.has(pokemon.especie)) continue
    especies.add(pokemon.especie)
    iconos.push({ slug: pokemon.slug, nacional: pokemon.nacional, nombre: pokemon.nombre })
  }
  return iconos
}
