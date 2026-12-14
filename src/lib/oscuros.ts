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

export type FilaOscuroLugar = Pick<Oscuro, "slug" | "nombre" | "nacional"> & { aparicion: Aparicion }

export type BloqueOscuros = {
  entrenador: string | null
  donde: string | null
  filas: (FilaOscuroLugar & { combates: number })[]
}

export function nombreEntrenador({ clase, nombre }: Entrenador): string {
  return nombre ? `${clase} ${nombre}` : clase
}

export function oscurosPorEntrenador(filas: FilaOscuroLugar[], nombreLugar: string): BloqueOscuros[] {
  const grupos = new Map<string, {
    bloque: BloqueOscuros
    porCombate: Map<string, BloqueOscuros["filas"][number]>
  }>()
  for (const fila of filas) {
    const { entrenador, lugarNombre, nivel, movimientos } = fila.aparicion
    const nombre = entrenador ? nombreEntrenador(entrenador) : null
    const clave = JSON.stringify([nombre, lugarNombre])
    let grupo = grupos.get(clave)
    if (!grupo) {
      grupo = {
        bloque: { entrenador: nombre, donde: lugarNombre === nombreLugar ? null : lugarNombre, filas: [] },
        porCombate: new Map(),
      }
      grupos.set(clave, grupo)
    }

    const nombresMovimientos = [...new Set(movimientos.map(({ nombre }) => nombre))].sort()
    const combate = JSON.stringify([fila.slug, nivel, nombresMovimientos])
    const anterior = grupo.porCombate.get(combate)
    if (anterior) {
      anterior.combates++
    } else {
      const visible = { ...fila, combates: 1 }
      grupo.porCombate.set(combate, visible)
      grupo.bloque.filas.push(visible)
    }
  }
  const bloques = Array.from(grupos.values(), ({ bloque }) => bloque)
  return bloques.sort((a, b) => Number(a.entrenador === null) - Number(b.entrenador === null))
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
