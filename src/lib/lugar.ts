import { enJuego, grupoMt } from "@data/enJuego"
import type { Encuentro, Gen, LugarIndice, MetodoEncuentro, MovimientoIndice, TipoLugar } from "@data/tipos"
import type { ClaveJuego } from "./juegos"

export const ORDEN_TIPOS: TipoLugar[] = ["ruta", "ciudad", "pueblo", "bosque", "cueva", "isla", "edificio", "gimnasio", "otro"]
export const FILAS_METODO_LARGO = 24

export function numeroRuta(nombre: string): string | null {
  return /^Ruta (\d+)$/.exec(nombre)?.[1] ?? null
}

export function lugaresDe(indice: LugarIndice[], k: ClaveJuego) {
  const lugares = indice.filter((lugar) => lugar.juegos.includes(k))
  return ORDEN_TIPOS.map((tipo) => ({
    tipo,
    lugares: lugares.filter((lugar) => lugar.tipo === tipo).sort((a, b) => {
      if (tipo === "ruta") {
        const primero = numeroRuta(a.nombre)
        const segundo = numeroRuta(b.nombre)
        if (primero !== null && segundo !== null) return Number(primero) - Number(segundo)
        if (primero !== null) return -1
        if (segundo !== null) return 1
      }
      return a.nombre.localeCompare(b.nombre, "es")
    }),
  })).filter((grupo) => grupo.lugares.length > 0)
}

export const claveMarca = (slug: string, n: number): string => `${slug}-${n}`

export function bandaMetodo(m: MetodoEncuentro): "m-hierba" | "m-surf" | "m-pesca" | "m-buceo" | null {
  if (m === "hierba" || m === "hierba-oscura" || m === "hierba-movimiento") return "m-hierba"
  if (m.startsWith("surfeando")) return "m-surf"
  if (m.startsWith("pescando")) return "m-pesca"
  if (m === "buceando") return "m-buceo"
  return null
}

export function gruposEncuentro(encuentros: Encuentro[]): { metodo: MetodoEncuentro; filas: Encuentro[] }[] {
  const grupos = new Map<MetodoEncuentro, Encuentro[]>()
  for (const encuentro of encuentros) {
    const filas = grupos.get(encuentro.metodo)
    if (filas) filas.push(encuentro)
    else grupos.set(encuentro.metodo, [encuentro])
  }
  return Array.from(grupos, ([metodo, filas]) => ({ metodo, filas }))
}

export function tramos<T>(items: readonly T[], esAncho: (item: T) => boolean): { ancho: boolean; items: T[] }[] {
  const resultado: { ancho: boolean; items: T[] }[] = []
  for (const item of items) {
    const ancho = esAncho(item)
    const ultimo = resultado.at(-1)
    if (ultimo?.ancho === ancho) ultimo.items.push(item)
    else resultado.push({ ancho, items: [item] })
  }
  return resultado
}

export function zonasEncuentro(
  encuentros: Encuentro[], nombreLugar: string, encuentrosDelLugar: readonly Encuentro[] = encuentros,
): {
  zona: string; clave: string | null; filas: Encuentro[]; ancha: boolean
}[] | null {
  const grupos = new Map<string, Encuentro[]>()
  const sinZona: Encuentro[] = []
  for (const encuentro of encuentros) {
    if (!encuentro.zona) {
      sinZona.push(encuentro)
      continue
    }
    const filas = grupos.get(encuentro.zona)
    if (filas) filas.push(encuentro)
    else grupos.set(encuentro.zona, [encuentro])
  }
  if (grupos.size === 0) return null

  const separador = " · "
  const zonasAnidadas = new Set<string>()
  const prefijos = new Set<string>()
  for (const { zona } of encuentrosDelLugar) {
    if (!zona) continue
    const corte = zona.indexOf(separador)
    if (corte === -1) continue
    zonasAnidadas.add(zona)
    prefijos.add(zona.slice(0, corte + separador.length))
  }
  const [prefijoComun] = zonasAnidadas.size >= 2 && prefijos.size === 1 ? prefijos : []

  const umbralZonaAncha = Math.max(FILAS_METODO_LARGO, encuentros.length / 2)
  const resultado: { zona: string; clave: string | null; filas: Encuentro[]; ancha: boolean }[] = Array.from(grupos, ([zona, filas]) => ({
    clave: zona,
    zona: prefijoComun && zona.startsWith(prefijoComun) ? zona.slice(prefijoComun.length) : zona,
    filas,
    ancha: filas.length > umbralZonaAncha,
  }))
  if (sinZona.length) {
    resultado.unshift({ zona: nombreLugar, clave: null, filas: sinZona, ancha: sinZona.length > umbralZonaAncha })
  }
  return resultado
}

export function enlaceObjeto(slug: string | null, k: ClaveJuego): string | null {
  if (!slug) return null
  const seccion = /^m[to]\d+$/.test(slug) && grupoMt(k) ? "mt" : "objetos"
  return `/${k}/${seccion}/${slug}`
}

export function lugarDeObtencion(
  nombre: string, k: ClaveJuego,
  slugDeLugar: (nombre: string, k: ClaveJuego) => string | null,
  lugares: ReadonlyMap<string, LugarIndice>,
): { href: string | null; nombre: string; imagen: string | null } {
  const slug = slugDeLugar(nombre, k)
  const lugar = slug && lugares.get(slug)
  if (!lugar) return { href: null, nombre, imagen: null }

  const imagen = enJuego(lugar.imagen, k)
  return {
    href: `/${k}/lugares/${slug}`,
    nombre: lugar.nombre,
    imagen: typeof imagen === "string" && imagen ? imagen : null,
  }
}

export function nombreMovimientoLugar(nombre: string, gen: Gen, indice: ReadonlyMap<string, MovimientoIndice>): string {
  const movimiento = indice.get(nombre) ?? Array.from(indice.values())
    .find((movimiento) => movimiento.nombre === nombre || Object.values(movimiento.nombrePorGen).includes(nombre))
  const nombreEnGen = movimiento?.nombrePorGen[gen]
  return typeof nombreEnGen === "string" ? nombreEnGen : nombre
}
