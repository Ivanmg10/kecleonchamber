import { enJuego, esMarca, genDe, grupoMt } from "@data/enJuego"
import type { Bolsillo, ClaveGen, LugarIndice, Marca, MtJson, Objeto, ObjetoIndice, Pokemon, PokemonIndice, ViaObjeto } from "@data/tipos"
import { indiceMovimientos, tablaMt } from "./datos"
import type { ClaveJuego } from "./juegos"
import type { LugarFila, PrecioFila, ResumenObjeto } from "./listaObjetos"
import { precio } from "./nombres"
import { evolucionEn, existeEn, type VistaEvo } from "./pokemon"
import { iconoMt, iconoObjeto, respaldoObjeto } from "./sprites"

export const esCodigoMaquina = (slug: string) => /^m[to]\d+$/.test(slug)

export const BOLSILLOS = [
  ["objetos", "Objetos"], ["medicinas", "Medicinas"], ["balls", "Poké Balls"], ["mt", "MT y MO"],
  ["bayas", "Bayas"], ["cartas", "Cartas"], ["batalla", "Batalla"], ["clave", "Clave"],
] as const

type ObjetoAgrupable = Pick<ObjetoIndice, "nombre" | "bolsillo"> & { juegos: readonly ClaveJuego[] }

export function objetosPorBolsillo<T extends ObjetoAgrupable>(indice: readonly T[], k: ClaveJuego): Map<Bolsillo, T[]> {
  const bolsillos = new Map<Bolsillo, T[]>()
  const objetos = indice.filter(({ juegos }) => juegos.includes(k)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
  for (const objeto of objetos) {
    const { bolsillo } = objeto
    const grupo = bolsillos.get(bolsillo)
    if (grupo) grupo.push(objeto)
    else bolsillos.set(bolsillo, [objeto])
  }
  return bolsillos
}

export function viasDeObjeto(objeto: Objeto, k: ClaveJuego): ViaObjeto[] | Marca {
  const obtencion = enJuego(objeto.obtencion, k)
  if (!esMarca(obtencion)) return obtencion.vias
  if (obtencion.estado !== "sin_datos_en_origen") return obtencion

  const lugares = enJuego(objeto.enLugares, k)
  if (!Array.isArray(lugares) || lugares.length === 0) return obtencion

  return lugares.map(({ lugar, oculto, cantidad, recurrente, descripcion }) => ({
    metodo: oculto ? "oculto" : "suelo",
    lugares: [lugar],
    precio: null,
    moneda: null,
    condicion: null,
    texto: descripcion
      + (cantidad != null && cantidad > 1 ? ` · ×${cantidad}` : "")
      + (recurrente ? " · Recurrente" : ""),
  }))
}

export function precioCabecera(objeto: Objeto, k: ClaveJuego): string | null {
  const tiendas = enJuego(objeto.tiendas, k)
  if (!Array.isArray(tiendas)) return null
  for (const moneda of ["pm", "pb", "pv", "fichas"] as const) {
    const importes = tiendas.flatMap(t => t.moneda === moneda && t.precio !== null ? [t.precio] : [])
    if (importes.length) return precio(Math.min(...importes), moneda)
  }
  return null
}

export function precioEnJuego(objeto: Objeto, k: ClaveJuego): PrecioFila | null {
  const obtencion = viasDeObjeto(objeto, k)
  const t = enJuego(objeto.tiendas, k)
  const vias = esMarca(obtencion) ? [] : obtencion
  const tiendas = esMarca(t) ? [] : t

  let precioPm: PrecioFila | null = null
  let precioCanje: PrecioFila | null = null
  for (const { precio, moneda } of [...vias, ...tiendas]) {
    if (precio == null) continue
    if (moneda === "pm" && (precioPm === null || precio < precioPm.cantidad)) {
      precioPm = { cantidad: precio, moneda }
    } else if ((moneda === "pb" || moneda === "fichas") && (precioCanje === null || precio < precioCanje.cantidad)) {
      precioCanje = { cantidad: precio, moneda }
    }
  }
  return precioPm ?? precioCanje
}

export function resumenObjeto(objeto: Objeto, k: ClaveJuego, lugares: ReadonlyMap<string, LugarIndice>): ResumenObjeto {
  const t = enJuego(objeto.tiendas, k)
  const tiendas = esMarca(t) ? [] : t
  const obtencion = viasDeObjeto(objeto, k)
  if (esMarca(obtencion) && tiendas.length === 0) {
    return { tipo: obtencion.estado === "sin_estructurar" ? "sin_estructurar" : "sin_datos" }
  }

  const vias = esMarca(obtencion) ? [] : obtencion
  const metodos = new Set(vias.map(({ metodo }) => metodo))
  if (tiendas.length > 0) metodos.add("tienda")

  const slugs = new Set([...vias.flatMap((via) => via.lugares), ...tiendas.map(({ lugar }) => lugar)])
  const filas: LugarFila[] = []
  for (const slug of slugs) {
    const lugar = lugares.get(slug)
    if (!lugar) continue
    const href = lugar.juegos.includes(k) ? `/${k}/lugares/${slug}` : null
    const imagen = href ? enJuego(lugar.imagen, k) : null
    filas.push({ nombre: lugar.nombre, href, imagen: typeof imagen === "string" && imagen.length > 0 ? imagen : null })
  }

  return { tipo: "vias", metodos: [...metodos], lugares: filas, precio: precioEnJuego(objeto, k) }
}

export function precioYMedallaMt(objeto: Objeto | null, k: ClaveJuego): { precio: PrecioFila | null; medalla: string | null } {
  const precioEdicion = objeto ? precioEnJuego(objeto, k) : null
  const compra = objeto?.mt?.precio[String(genDe(k)) as ClaveGen]?.compra
  return {
    precio: precioEdicion ?? (compra != null ? { cantidad: compra, moneda: "pm" } : null),
    medalla: objeto?.mt?.medalla[k] ?? null,
  }
}

export function maquinasDe(k: ClaveJuego, mt: MtJson): { tecnicas: [string, string][]; ocultas: [string, string][] } | null {
  const grupo = grupoMt(k)
  if (!grupo) return null
  const pares = mt[grupo]
  return {
    tecnicas: pares.filter(([codigo]) => codigo.startsWith("MT")),
    ocultas: pares.filter(([codigo]) => codigo.startsWith("MO")),
  }
}

export function codigoEnJuego(slug: string, k: ClaveJuego, mt: MtJson): { codigo: string; movimiento: string } | null {
  const grupo = grupoMt(k)
  const par = grupo && mt[grupo].find(([codigo]) => codigo.toLowerCase() === slug)
  return par ? { codigo: par[0], movimiento: par[1] } : null
}

export function imagenObjeto(
  o: { sprite: string | null; mt?: string | null } | null | undefined, k: ClaveJuego,
): { src: string; respaldo: string } | null {
  if (o?.mt) {
    const maquina = codigoEnJuego(o.mt.toLowerCase(), k, tablaMt())
    const datos = maquina && indiceMovimientos().get(maquina.movimiento)?.porGen[genDe(k)]
    if (datos && !esMarca(datos)) {
      const icono = iconoMt(datos.tipo)
      return { src: icono, respaldo: icono }
    }
  }
  return o?.sprite ? { src: iconoObjeto(o.sprite), respaldo: respaldoObjeto(o.sprite) } : null
}

export function slugObjetoPorSprite(sprite: string, k: ClaveJuego, indice: ObjetoIndice[]): string | null {
  let elegido: ObjetoIndice | undefined
  for (const objeto of indice) {
    if (objeto.sprite === sprite && objeto.juegos.includes(k) && (!elegido || objeto.generacion < elegido.generacion)) {
      elegido = objeto
    }
  }
  return elegido?.slug ?? null
}

export function evolucionaCon(sprite: string, k: ClaveJuego, fichas: Pokemon[], porSlug: Map<string, PokemonIndice>): VistaEvo[] {
  const gen = genDe(k)
  const especies = new Map(fichas.filter(({ slug, especie }) => slug === especie).map((ficha) => [ficha.slug, ficha]))
  const parejas = new Map<string, VistaEvo>()
  for (const ficha of especies.values()) {
    for (let i = 1; i < ficha.evolucion.length; i++) {
      for (const destino of ficha.evolucion[i]) {
        const condicion = destino.condicion?.[gen]
        if (!condicion || esMarca(condicion) || condicion.objeto?.sprite !== sprite) continue
        const especieDestino = especies.get(porSlug.get(destino.slug)?.especie ?? destino.slug)
        if (!especieDestino || !existeEn(especieDestino.generacion, k)) continue
        for (const origen of ficha.evolucion[i - 1]) {
          const pareja = `${origen.slug}>${destino.slug}`
          const especieOrigen = especies.get(porSlug.get(origen.slug)?.especie ?? origen.slug)
          if (parejas.has(pareja) || !especieOrigen || !existeEn(especieOrigen.generacion, k)) continue
          const vista = evolucionEn([[origen], [destino]], k, porSlug)
          if (vista) parejas.set(pareja, vista)
        }
      }
    }
  }
  return [...parejas.values()].sort((a, b) => a.etapas[1][0].nacional - b.etapas[1][0].nacional)
}

let fichasPokemon: Pokemon[] | undefined
const evolucionesPorObjeto = new Map<string, VistaEvo[]>()

export function evolucionesDeObjeto(
  sprite: string, k: ClaveJuego, leerFichas: () => (Pokemon | null)[], porSlug: Map<string, PokemonIndice>,
): VistaEvo[] {
  const clave = `${k}:${sprite}`
  const guardadas = evolucionesPorObjeto.get(clave)
  if (guardadas) return guardadas
  fichasPokemon ??= leerFichas().filter((ficha) => ficha !== null)
  const vistas = evolucionaCon(sprite, k, fichasPokemon, porSlug)
  evolucionesPorObjeto.set(clave, vistas)
  return vistas
}
