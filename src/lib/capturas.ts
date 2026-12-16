import type { PokemonIndice } from "@data/tipos"
import type { ClaveJuego } from "./juegos"
import { pokedexDe } from "./pokemon"
import { normalizar } from "./texto"

export type FilaCaptura = { nacional: number; numero: number; nombre: string; sprite: string }

export function listaNacional(indice: PokemonIndice[], k: ClaveJuego): FilaCaptura[] {
  const sprites = new Map(indice.map(({ slug, sprite }) => [slug, sprite]))
  return pokedexDe(indice, k).map(({ slug, nacional, nombre }) => ({
    nacional, numero: nacional, nombre, sprite: sprites.get(slug) ?? String(nacional),
  }))
}

export function listaRegional(indice: PokemonIndice[], k: ClaveJuego): FilaCaptura[] | null {
  const filas = indice.flatMap(({ slug, especie, nacional, nombre, sprite, regional }) => {
    const numero = regional[k]
    return slug === especie && numero != null ? [{ nacional, numero, nombre, sprite }] : []
  })
  return filas.length ? filas.sort((a, b) => a.numero - b.numero) : null
}

export function filtrar<T extends { numero: number; nombre: string }>(filas: T[], q: string): T[] {
  const consulta = normalizar(q.trim())
  if (!consulta) return filas
  const numero = /^#?\d+$/.test(consulta) ? Number(consulta.replace(/^#/, "")) : null
  return filas.filter((fila) => fila.numero === numero || normalizar(fila.nombre).includes(consulta))
}
