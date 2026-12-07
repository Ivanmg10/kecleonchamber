import { enJuego, esMarca } from "@data/enJuego"
import type { Entrenador, Lugar, Pokemon } from "@data/tipos"
import { fichaLugar, fichaPokemon, indiceLugares, indicePokemon, slugDeLugar } from "./datos"
import type { ClaveJuego } from "./juegos"

export const JUEGOS_OSCUROS = ["colosseum", "xd"] as const
export type JuegoOscuros = (typeof JUEGOS_OSCUROS)[number]

export function esJuegoOscuros(k: string): k is JuegoOscuros {
  return k === "colosseum" || k === "xd"
}

export type Aparicion = {
  lugar: string | null
  lugarNombre: string
  entrenador: Entrenador | null
  n: number | null
  nivel: number | null
  revancha: boolean
  movimientos: { slug: string | null; nombre: string }[]
  texto: string | null
}

export type Oscuro = { slug: string; nacional: number; nombre: string; apariciones: Aparicion[] }

export function nombreEntrenador({ clase, nombre }: Entrenador): string {
  return nombre ? `${clase} ${nombre}` : clase
}

/** Las fichas de lugar llegan filtradas por juego y en el orden del índice. */
export function oscurosDe(
  k: JuegoOscuros, fichas: Pokemon[], lugares: Lugar[], resolver: (nombre: string, k: ClaveJuego) => string | null,
): Oscuro[] {
  const porSlug = new Map(fichas.map((p) => [p.slug, p]))
  const porLugar = new Map(lugares.map((lugar, i) => [lugar.slug, { nombre: lugar.nombre, orden: i }]))
  const oscuros = new Map<string, Oscuro>()

  function especie(p: Pokemon) {
    const base = porSlug.get(p.especie) ?? p
    let oscuro = oscuros.get(base.especie)
    if (!oscuro) {
      oscuro = { slug: base.slug, nacional: base.nacional, nombre: base.nombre, apariciones: [] }
      oscuros.set(base.especie, oscuro)
    }
    return oscuro
  }

  for (const lugar of lugares) {
    const entrenadores = enJuego(lugar.entrenadores, k)
    if (!Array.isArray(entrenadores)) continue
    entrenadores.forEach((entrenador, i) => {
      for (const miembro of entrenador.equipo) {
        const p = miembro.oscuro && miembro.slug ? porSlug.get(miembro.slug) : undefined
        if (!p) continue
        especie(p).apariciones.push({
          lugar: lugar.slug, lugarNombre: lugar.nombre, entrenador, n: i + 1,
          nivel: miembro.nivel, revancha: entrenador.revancha, movimientos: miembro.movimientos, texto: null,
        })
      }
    })
  }

  for (const p of fichas) {
    const obtencion = p.obtencion && enJuego(p.obtencion, k)
    if (!obtencion || esMarca(obtencion)) continue
    for (const via of obtencion.vias) {
      if (via.metodo !== "oscuro" || !via.lugares.length) continue
      const { apariciones } = especie(p)
      if (apariciones.some(({ entrenador }) => entrenador !== null)) continue
      const nivel = via.nivel?.trim() ? Number(via.nivel) : NaN
      for (const nombre of via.lugares) {
        const lugar = resolver(nombre, k)
        if (apariciones.some((a) => lugar ? a.lugar === lugar : a.lugar === null && a.lugarNombre === nombre)) continue
        apariciones.push({
          lugar, lugarNombre: (lugar && porLugar.get(lugar)?.nombre) || nombre, entrenador: null, n: null,
          nivel: Number.isFinite(nivel) ? nivel : null, revancha: false, movimientos: [], texto: via.texto,
        })
      }
    }
  }

  const ordenLugar = ({ lugar }: Aparicion) => (lugar ? porLugar.get(lugar)?.orden : undefined) ?? lugares.length
  for (const { apariciones } of oscuros.values()) apariciones.sort((a, b) => ordenLugar(a) - ordenLugar(b))
  return [...oscuros.values()].sort((a, b) => a.nacional - b.nacional)
}

const porJuego = new Map<JuegoOscuros, Oscuro[]>()

export function catalogoOscuros(k: JuegoOscuros): Oscuro[] {
  const guardado = porJuego.get(k)
  if (guardado) return guardado
  const fichas = indicePokemon().map(({ slug }) => fichaPokemon(slug)).filter((ficha) => ficha !== null)
  const lugares = indiceLugares().filter(({ juegos }) => juegos.includes(k))
    .map(({ slug }) => fichaLugar(slug)).filter((ficha) => ficha !== null)
  const oscuros = oscurosDe(k, fichas, lugares, slugDeLugar)
  porJuego.set(k, oscuros)
  return oscuros
}
