import { enJuego, esMarca } from "@data/enJuego"
import type { Cana, Encuentro, Gen, Lugar, LugarIndice, MetodoEncuentro, MovimientoIndice, Region, Tipo, TipoLugar } from "@data/tipos"
import { fichaLugar, indiceLugares } from "./datos"
import { juego, type ClaveJuego } from "./juegos"
import { GRUPOS_LUGAR, type FilaLugar, type GrupoLugar, type PestanaLugares, type ResumenLugar } from "./listaLugares"
import { TIPOS } from "./nombres"
import { normalizar } from "./texto"

export { claveMarca, enlaceObjeto } from "./lugarCompartido"

export const ORDEN_TIPOS: TipoLugar[] = ["ruta", "ciudad", "pueblo", "bosque", "cueva", "isla", "edificio", "gimnasio", "otro"]
export const FILAS_METODO_LARGO = 24

export function pestanaInicial(orden: string[], conDatos: Record<string, boolean>): string {
  return orden.find(k => conDatos[k] === true) ?? orden[0]
}

type Edificio = Pick<LugarIndice, "slug" | "nombre">
const edificiosPorCiudad = new Map<string, Edificio[]>()

function norm(texto: string) {
  return normalizar(texto).trim().replace(/\s+/g, " ")
}

export function edificiosDe(ciudad: LugarIndice, clave: ClaveJuego): Edificio[] {
  if (ciudad.tipo !== "ciudad" && ciudad.tipo !== "pueblo") return []
  const id = ciudad.slug + ":" + clave
  const guardados = edificiosPorCiudad.get(id)
  if (guardados) return guardados

  const nombres = new Set([ciudad.nombre, ...ciudad.titulo.split("/")].map(norm))
  const sufijos = Array.from(nombres, nombre => "-" + nombre.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))
  const alternativas = Array.from(nombres, nombre => nombre.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")
  const ubicacion = new RegExp("(ubicad[oa]|situad[oa]|se encuentra|localizad[oa])( [^ ]+){0,4} en (la )?(" + alternativas + ")(?![a-z])")
  const sufijo = new RegExp(" (?:(?:de|del|en) (?:la )?(" + alternativas + ")|\\((" + alternativas + ")\\))$")
  const edificios = indiceLugares()
    .filter(l => ["edificio", "gimnasio", "otro"].includes(l.tipo) && l.slug !== ciudad.slug && l.juegos.includes(clave))
    .filter(({ slug }) => sufijos.some(fin => slug.endsWith(fin)) || ubicacion.test(norm(fichaLugar(slug)?.descripcion ?? "")))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .map(({ slug, nombre }) => {
      const limpio = nombre.trim().replace(/\s+/g, " ")
      const corte = norm(limpio).search(sufijo)
      return { slug, nombre: corte > 0 ? limpio.slice(0, corte) : nombre }
    })
  edificiosPorCiudad.set(id, edificios)
  return edificios
}

export const ORDEN_CANAS: Cana[] = ["vieja", "buena", "super"]

export type EncuentroAgrupado = Encuentro & { canas: Cana[] }

export function agruparEncuentros(filas: Encuentro[]): EncuentroAgrupado[] {
  const grupos = new Map<string, EncuentroAgrupado>()
  for (const fila of filas) {
    const { slug, nombre, nivelTexto, porcentaje, porcentajeTexto, momento, condicion, cana } = fila
    const id = JSON.stringify([slug ?? nombre, nivelTexto, porcentaje, porcentajeTexto, momento, condicion])
    const grupo: EncuentroAgrupado = grupos.get(id) ?? { ...fila, canas: [] }
    if (cana) grupo.canas = ORDEN_CANAS.filter(c => c === cana || grupo.canas.includes(c))
    grupos.set(id, grupo)
  }
  return [...grupos.values()]
}

export function numeroRuta(nombre: string): string | null {
  return /^Ruta (\d+)$/.exec(nombre)?.[1] ?? null
}

export function compararLugares(a: { nombre: string }, b: { nombre: string }): number {
  const ruta = /^Ruta (\d+)\b/
  const primero = ruta.exec(a.nombre)
  const segundo = ruta.exec(b.nombre)
  if (primero && segundo) return Number(primero[1]) - Number(segundo[1])
  if (primero) return -1
  if (segundo) return 1
  return a.nombre.localeCompare(b.nombre, "es")
}

export function lugaresDe(indice: LugarIndice[], k: ClaveJuego) {
  const lugares = indice.filter((lugar) => lugar.juegos.includes(k))
  return ORDEN_TIPOS.map((tipo) => ({
    tipo,
    lugares: lugares.filter((lugar) => lugar.tipo === tipo).sort(compararLugares),
  })).filter((grupo) => grupo.lugares.length > 0)
}

export function imagenCabecera(ficha: Lugar, k: ClaveJuego): string | null {
  const mapa = ficha.mapas?.[k]
  if (mapa) return mapa.plantas[0].ruta
  const imagen = enJuego(ficha.imagen, k)
  return typeof imagen === "string" ? imagen : null
}

export function regionPrincipal(k: ClaveJuego): Region | null {
  const { region } = juego(k)
  return region ? normalizar(region) as Region : null
}

export function hayTiendas(ficha: Lugar, k: ClaveJuego): boolean {
  const tiendas = enJuego(ficha.tiendas, k)
  return Array.isArray(tiendas) ? tiendas.length > 0 : tiendas?.estado === "sin_estructurar"
}

export function resumenLugar(ficha: Lugar, k: ClaveJuego): ResumenLugar {
  const encuentros = enJuego(ficha.encuentros, k)
  const objetos = enJuego(ficha.objetos, k)
  const entrenadores = enJuego(ficha.entrenadores, k)
  const tiendas = enJuego(ficha.tiendas, k)
  const combates = Array.isArray(entrenadores) ? entrenadores : []
  const lider = ficha.tipo === "gimnasio" && combates.find(e => e.lider)
  if (lider) {
    const tipo = normalizar(lider.especialidad ?? "")
    const tipoLider = tipo !== "desconocido" && Object.hasOwn(TIPOS, tipo) ? tipo as Tipo : null
    return { tipo: "lider", nombre: lider.nombre ?? lider.clase, tipoLider }
  }

  const especies = Array.isArray(encuentros) ? new Set(encuentros.map(e => e.slug ?? e.nombre)).size : 0
  const nObjetos = Array.isArray(objetos) ? objetos.length : 0
  const nEntrenadores = combates.filter(e => !e.revancha).length
  const tienda = Array.isArray(tiendas) && tiendas.length > 0
  if (especies || nObjetos || nEntrenadores || tienda) {
    return { tipo: "datos", especies, objetos: nObjetos, entrenadores: nEntrenadores, tienda }
  }

  const marcas = [encuentros, objetos, entrenadores, tiendas].filter(esMarca)
  if (marcas.some(m => m.estado === "sin_estructurar")) return { tipo: "sin_estructurar" }
  if (marcas.some(m => m.estado === "sin_datos_en_origen")) return { tipo: "sin_datos" }
  return { tipo: "vacio" }
}

export function pestanasLugares(
  indice: LugarIndice[], k: ClaveJuego, ficha: (slug: string) => Lugar | null,
): PestanaLugares[] {
  const principal = regionPrincipal(k)
  const grupos = new Map<GrupoLugar, FilaLugar[]>()
  const lugares = indice.filter(lugar => lugar.juegos.includes(k)).sort(compararLugares)
  for (const { slug, nombre, nombreHispano, regiones, tipo } of lugares) {
    const id = tipo === "pueblo" ? "ciudad" : tipo
    const filas = grupos.get(id) ?? []
    const datos = ficha(slug)
    filas.push({
      slug, nombre, nombreHispano,
      region: principal && regiones.includes(principal) ? principal : regiones[0],
      imagen: datos ? imagenCabecera(datos, k) : null,
      resumen: datos ? resumenLugar(datos, k) : { tipo: "vacio" },
    })
    grupos.set(id, filas)
  }
  return GRUPOS_LUGAR.map(grupo => ({ ...grupo, filas: grupos.get(grupo.id) ?? [] }))
    .filter(grupo => grupo.filas.length > 0)
}

export function bandaMetodo(m: MetodoEncuentro): "m-hierba" | "m-surf" | "m-pesca" | "m-buceo" | null {
  if (m === "hierba" || m === "hierba-oscura" || m === "hierba-movimiento") return "m-hierba"
  if (m.startsWith("surfeando")) return "m-surf"
  if (m.startsWith("pescando")) return "m-pesca"
  if (m === "buceando") return "m-buceo"
  return null
}

export function gruposEncuentro(encuentros: Encuentro[]): { metodo: MetodoEncuentro; filas: EncuentroAgrupado[] }[] {
  const grupos = new Map<MetodoEncuentro, Encuentro[]>()
  for (const encuentro of encuentros) {
    const filas = grupos.get(encuentro.metodo)
    if (filas) filas.push(encuentro)
    else grupos.set(encuentro.metodo, [encuentro])
  }
  return Array.from(grupos, ([metodo, filas]) => ({ metodo, filas: agruparEncuentros(filas) }))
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
