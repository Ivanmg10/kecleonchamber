import { enJuego, esMarca, genDe } from "@data/enJuego"
import type { Gen, Movimiento, MovimientoIndice, MtJson, Pokemon, PokemonIndice } from "@data/tipos"
import { JUEGOS, juego, MAX_NACIONAL, type ClaveJuego } from "./juegos"
import { aprendenEn, numeroMt } from "./movimiento"
import { nombreGrupoHuevo } from "./nombres"
import { aprendizajeEn, pokedexDe } from "./pokemon"

export const JUEGOS_CRIA = (k: ClaveJuego): boolean => {
  const { gen, spinoff } = juego(k)
  return gen >= 2 && gen <= 5 && !spinoff
}

export const clavesCria = JUEGOS.map(({ clave }) => clave).filter(JUEGOS_CRIA)

export function gruposHuevo(p: Pokemon | PokemonIndice, gen: Gen): string[] {
  const datos = p.porGen[gen]
  return !datos || esMarca(datos) ? [] : datos.gruposHuevo ?? []
}

export type Restriccion = "no-hereda" | "solo-macho" | null

type FichaDe = (slug: string) => Pokemon | null

function especieMadre(objetivo: Pokemon, gen: Gen, fichaDe: FichaDe): Pokemon {
  if (objetivo.slug === "volbeat") return fichaDe("illumise") ?? objetivo
  if (objetivo.slug === "nidoran-macho") return fichaDe("nidoran-hembra") ?? objetivo
  if (!gruposHuevo(objetivo, gen).includes("desconocido")) return objetivo

  const etapa = objetivo.evolucion.findIndex((ramas) => ramas.some(({ slug }) => slug === objetivo.especie))
  const siguiente = etapa < 0 ? undefined : objetivo.evolucion[etapa + 1]
  for (const { slug } of siguiente ?? []) {
    const madre = fichaDe(slug)
    if (madre && !gruposHuevo(madre, gen).includes("desconocido")) return madre
  }
  return objetivo
}

export function restriccion(objetivo: Pokemon, gen: Gen, fichaDe: FichaDe): Restriccion {
  const p = especieMadre(objetivo, gen, fichaDe)
  if (!p.sexo || p.slug === "ditto" || gruposHuevo(p, gen).includes("desconocido")) return "no-hereda"
  if (p.sexo.hembra === 0) return p.sexo.macho > 0 ? "solo-macho" : "no-hereda"
  return null
}

export type ViaPadre = { tipo: "nivel"; nivel: number } | { tipo: "mt"; codigo: string } | { tipo: "tutor" } | { tipo: "huevo" }
export type Padre = {
  slug: string; nacional: number; nombre: string; sprite: string; compartidos: string[]; otros: string[]; via: ViaPadre
}

export function puedeCriarAntes(padre: string, actual: string, cadena: string[]): boolean {
  return padre !== actual && !cadena.includes(padre)
}

export function padresPosibles(
  objetivo: Pokemon, mov: Movimiento, k: ClaveJuego, porSlug: Map<string, PokemonIndice>,
  fichaDe: FichaDe, mt: MtJson,
): Padre[] {
  const candidatos = aprendenEn(mov, k, porSlug)
  if (esMarca(candidatos)) return []

  const gen = genDe(k)
  const grupos = gruposHuevo(especieMadre(objetivo, gen, fichaDe), gen)
  const padres: Padre[] = []
  const vistos = new Set<string>()
  const codigo = numeroMt(mov.slug, k, mt)

  function sumar(slug: string, via: ViaPadre) {
    if (vistos.has(slug) || slug === "ditto") return
    vistos.add(slug)
    const p = porSlug.get(slug)
    if (!p) return
    const gruposPadre = gruposHuevo(p, gen)
    const compartidos = gruposPadre.filter((grupo) => grupos.includes(grupo))
    if (!compartidos.length || gruposPadre.includes("desconocido") || (fichaDe(slug)?.sexo?.macho ?? 0) <= 0) return
    const { nacional, nombre, sprite } = p
    padres.push({ slug, nacional, nombre, sprite, compartidos, otros: gruposPadre.filter((g) => !grupos.includes(g)), via })
  }

  for (const { slug, nivel } of candidatos.nivel) {
    if (nivel !== undefined) sumar(slug, { tipo: "nivel", nivel })
  }
  if (codigo) for (const { slug } of candidatos.mt) sumar(slug, { tipo: "mt", codigo })
  for (const { slug } of candidatos.tutor) sumar(slug, { tipo: "tutor" })
  for (const { slug } of candidatos.huevo) sumar(slug, { tipo: "huevo" })
  return padres
}

export function tieneMovimientoHuevo(p: Pokemon, k: ClaveJuego, movimiento: string): boolean {
  const datos = enJuego(p.movimientos, k)
  return !esMarca(datos) && Array.isArray(datos.huevo) && datos.huevo.includes(movimiento)
}

export function elegiblesCria(
  indice: PokemonIndice[], k: ClaveJuego, fichaDe: (slug: string) => Pokemon | null,
  movs: Map<string, MovimientoIndice>,
): { slug: string; nombre: string }[] {
  return pokedexDe(indice, k).flatMap(({ slug, nombre }) => {
    const ficha = fichaDe(slug)
    if (!ficha) return []
    const aprendizaje = aprendizajeEn(ficha, k, movs)
    return !esMarca(aprendizaje) && Array.isArray(aprendizaje.huevo) && aprendizaje.huevo.length
      ? [{ slug, nombre }]
      : []
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
}

export function gruposDeGen(indice: PokemonIndice[], gen: Gen): Map<string, PokemonIndice[]> {
  const grupos = new Map<string, PokemonIndice[]>()
  const especies = indice.filter((p) => p.slug === p.especie && p.nacional <= MAX_NACIONAL[gen])
    .sort((a, b) => a.nacional - b.nacional)
  for (const p of especies) {
    for (const grupo of gruposHuevo(p, gen)) {
      const lista = grupos.get(grupo)
      if (lista) lista.push(p)
      else grupos.set(grupo, [p])
    }
  }
  return new Map([...grupos].sort(([a], [b]) => {
    if (a === "desconocido") return 1
    if (b === "desconocido") return -1
    return nombreGrupoHuevo(a).localeCompare(nombreGrupoHuevo(b), "es", { numeric: true })
  }))
}
