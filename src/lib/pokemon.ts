import { enJuego, esMarca, genDe } from "@data/enJuego"
import type { Clase, Condicion, Gen, Marca, MovimientoIndice, Pokemon, PokemonIndice, Rama, Tipo } from "@data/tipos"
import { JUEGOS, juego, MAX_NACIONAL, type ClaveJuego } from "./juegos"

export const existeEn = (generacion: number, k: ClaveJuego) => generacion <= juego(k).gen

export function juegosDe(generacion: number): ClaveJuego[] {
  return JUEGOS.filter(({ gen }) => generacion <= gen).map(({ clave }) => clave)
}

export type FilaDex = { slug: string; especie: string; nacional: number; nombre: string; tipos: Tipo[] }

function tiposEn(p: PokemonIndice, gen: Gen): Tipo[] {
  const datos = p.porGen[gen]
  return !datos || esMarca(datos) ? [] : datos.tipos
}

export function pokedexDe(indice: PokemonIndice[], k: ClaveJuego): FilaDex[] {
  const gen = genDe(k)
  return indice
    .filter((p) => p.slug === p.especie && p.nacional <= MAX_NACIONAL[gen])
    .sort((a, b) => a.nacional - b.nacional)
    .map((p) => ({ slug: p.slug, especie: p.especie, nacional: p.nacional, nombre: p.nombre, tipos: tiposEn(p, gen) }))
}

function noDisponibleEn(p: Pokemon, k: ClaveJuego): boolean {
  const aprendizaje = enJuego(p.movimientos, k)
  return esMarca(aprendizaje) && aprendizaje.estado === "no_disponible"
}

export function formaDelJuego(base: Pokemon, formas: Pokemon[], k: ClaveJuego): string {
  if (!noDisponibleEn(base, k)) return base.slug
  const disponibles = formas.filter((forma) => !noDisponibleEn(forma, k))
  return disponibles.length === 1 ? disponibles[0].slug : base.slug
}

export type TarjetaEvo = {
  slug: string; nacional: number; nombre: string; sprite: string; tipos: Tipo[]; condicion: Condicion | null
}
export type VistaEvo = { modo: "linea" | "ramas" | "estrella"; etapas: TarjetaEvo[][] }

function condicionEn(rama: Rama, gen: Gen): Condicion | null {
  const condicion = rama.condicion?.[gen]
  if (!condicion) return null
  if (!esMarca(condicion)) return condicion
  return condicion.estado === "sin_estructurar" ? { texto: condicion.texto } : null
}

export function evolucionEn(evo: Rama[][], k: ClaveJuego, porSlug: Map<string, PokemonIndice>): VistaEvo | null {
  const gen = genDe(k)
  const etapas: TarjetaEvo[][] = []
  for (const etapa of evo) {
    const tarjetas = etapa.flatMap((rama) => {
      const p = porSlug.get(rama.slug)
      if (!p || p.nacional > MAX_NACIONAL[gen]) return []
      return [{
        slug: p.slug, nacional: p.nacional, nombre: p.nombre, sprite: p.sprite,
        tipos: tiposEn(p, gen), condicion: etapas.length === 0 ? null : condicionEn(rama, gen),
      }]
    })
    if (tarjetas.length > 0) etapas.push(tarjetas)
  }

  if (etapas.length === 0 || (etapas.length === 1 && etapas[0].length === 1)) return null
  const maximo = Math.max(...etapas.map((etapa) => etapa.length))
  const modo = maximo >= 5 ? "estrella" : maximo >= 2 ? "ramas" : "linea"
  return { modo, etapas }
}

export type MovFila = {
  slug: string; nombre: string; tipo: Tipo; clase: Clase; potencia: number | null; precision: number | null; pp: number | null
}
export type VistaMovs =
  | Marca
  | {
    nivel: (MovFila & { nivel: number })[] | Marca
    mt: (MovFila & { codigo: string })[] | Marca
    huevo: MovFila[] | null | Marca
    tutor: MovFila[] | Marca
  }

function filaMovimiento(slug: string, gen: Gen, movs: Map<string, MovimientoIndice>): MovFila | null {
  const mov = movs.get(slug)
  const datos = mov?.porGen[gen]
  if (!mov || !datos || esMarca(datos)) return null
  const nombre = mov.nombrePorGen[gen]
  return { slug, nombre: typeof nombre === "string" ? nombre : mov.nombre, ...datos }
}

export function especialesEn(p: Pokemon, k: ClaveJuego, movs: Map<string, MovimientoIndice>):
  { mov: MovFila | null; nombre: string; texto: string }[] {
  const gen = genDe(k)
  return p.especiales.filter(({ juego }) => juego === k).map(({ movimiento, nombre, texto }) => ({
    mov: movimiento ? filaMovimiento(movimiento, gen, movs) : null,
    nombre,
    texto,
  }))
}

export function aprendizajeEn(p: Pokemon, k: ClaveJuego, movs: Map<string, MovimientoIndice>): VistaMovs {
  const aprendizaje = enJuego(p.movimientos, k)
  if (esMarca(aprendizaje)) return aprendizaje
  const gen = genDe(k)

  function fila<T extends object>(slug: string, extras: T): (MovFila & T)[] {
    const mov = filaMovimiento(slug, gen, movs)
    return mov ? [{ ...mov, ...extras }] : []
  }

  const { nivel, mt, huevo, tutor } = aprendizaje
  return {
    nivel: esMarca(nivel) ? nivel : nivel.flatMap(([nivel, slug]) => fila(slug, { nivel })),
    mt: esMarca(mt) ? mt : mt.flatMap(([codigo, slug]) => fila(slug, { codigo })),
    huevo: Array.isArray(huevo) ? huevo.flatMap((slug) => fila(slug, {})) : huevo,
    tutor: tutor.flatMap((slug) => fila(slug, {})),
  }
}
