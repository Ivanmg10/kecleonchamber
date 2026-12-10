import { JUEGOS_PRINCIPALES, genDe } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import type { Cana, MetodoEncuentro, Momento, Moneda, Region, TipoLugar } from "../../../data/tipos"
import { ORDINALES, limpiar, normalizar, numero } from "../comun"
import type { Resolver } from "../comun"
import { enlaces, textoLimpio } from "../wikitext"

const TIPOS_CATEGORIA: readonly (readonly [string, TipoLugar])[] = [
  ["Gimnasios", "gimnasio"],
  ["Ciudades", "ciudad"],
  ["Pueblos", "pueblo"],
  ["Rutas", "ruta"],
  ["Cuevas y montañas", "cueva"],
  ["Bosques", "bosque"],
  ["Edificios", "edificio"],
  ["Islas", "isla"],
  ["Otros lugares", "otro"],
]

const REGIONES_CATEGORIA: readonly (readonly [string, Region])[] = [
  ["Kanto", "kanto"],
  ["Johto", "johto"],
  ["Hoenn", "hoenn"],
  ["Sinnoh", "sinnoh"],
  ["Teselia", "teselia"],
]

const CATEGORIAS = new Map(TIPOS_CATEGORIA.flatMap(([prefijo, tipo]) =>
  REGIONES_CATEGORIA.map(([nombre, region]) => [prefijo + " de " + nombre, { tipo, region }] as const),
))

export const CATEGORIAS_LUGAR: readonly string[] = [...CATEGORIAS.keys()]

export function tipoDeCategoria(cat: string): TipoLugar | null {
  return CATEGORIAS.get(cat)?.tipo ?? null
}

export function regionDeCategoria(cat: string): Region | null {
  return CATEGORIAS.get(cat)?.region ?? null
}

export const JUEGOS_AURA = ["colosseum", "xd"] as const

export const REGION_JUEGOS: Readonly<Record<Region, readonly ClaveJuego[]>> = {
  kanto: ["rojo", "azul", "amarillo", "oro", "plata", "cristal", "rojofuego", "verdehoja", "heartgold", "soulsilver"],
  johto: ["oro", "plata", "cristal", "heartgold", "soulsilver"],
  hoenn: ["rubi", "zafiro", "esmeralda"],
  sinnoh: ["diamante", "perla", "platino"],
  teselia: ["negro", "blanco", "negro2", "blanco2"],
  aura: JUEGOS_AURA,
}

export function juegosDeRegiones(regiones: readonly Region[]): ClaveJuego[] {
  const juegos = new Set(regiones.flatMap((region) => REGION_JUEGOS[region]))
  return [...JUEGOS_PRINCIPALES, ...JUEGOS_AURA].filter((juego) => juegos.has(juego))
}

export const GRUPOS: readonly (readonly ClaveJuego[])[] = [
  ["rojo", "azul"], ["amarillo"], ["oro", "plata"], ["cristal"], ["rubi", "zafiro"], ["esmeralda"],
  ["rojofuego", "verdehoja"], ["diamante", "perla"], ["platino"], ["heartgold", "soulsilver"],
  ["negro", "blanco"], ["negro2", "blanco2"],
]

export function juegosMasAntiguos(juegos: readonly ClaveJuego[]): ClaveJuego[] {
  const grupo = GRUPOS.find((grupo) => grupo.some((juego) => juegos.includes(juego)))
  return grupo?.filter((juego) => juegos.includes(juego)) ?? []
}

export const JUEGOS_FUERA: readonly string[] = [
  "rubi omega", "zafiro alfa", "diamante brillante", "perla reluciente", "lets go", "stadium",
]
const NOMBRES_FUERA = new RegExp("\\b(?:" + JUEGOS_FUERA.join("|") + ")\\b", "g")

const NOMBRES_JUEGO = JUEGOS.filter((juego) => !juego.spinoff)
  .map(({ clave, nombre }) => ({ clave, nombre: normalizar(nombre) }))
  .sort((a, b) => b.nombre.length - a.nombre.length)
  .map(({ clave, nombre }) => ({ clave, patron: new RegExp("\\b" + nombre + "\\b", "g") }))
const NOMBRES_AURA = /\b(?:pokemon )?(colosseum|xd)(?:\s*:\s*tempestad oscura)?\b/g

const ORDINAL = "(?:" + [...new Set(Object.keys(ORDINALES).map(normalizar))].join("|") + ")"
const GENERACIONES = new RegExp("\\b(" + ORDINAL + "(?:(?:, ?| y )(?:la )?" + ORDINAL + ")*) generacion\\b", "g")
const ORDINALES_EN_TITULO = new RegExp(ORDINAL, "g")

export function juegosDeTitulo(titulo: string, juegosDelLugar: readonly ClaveJuego[]): ClaveJuego[] | null {
  const tituloLimpio = normalizar(limpiar(titulo)).replace(/['’]/g, "")
  let texto = tituloLimpio.replace(NOMBRES_FUERA, " ")
  const hayJuegosFuera = texto !== tituloLimpio
  const aura = new Set<ClaveJuego>()
  texto = texto.replace(NOMBRES_AURA, (_, juego: typeof JUEGOS_AURA[number]) => {
    aura.add(juego)
    return " "
  })
  const juegos = new Set<ClaveJuego>()
  for (const { clave, patron } of NOMBRES_JUEGO) {
    texto = texto.replace(patron, () => {
      juegos.add(clave)
      return " "
    })
  }
  if (juegos.size || aura.size) return [
    ...JUEGOS_PRINCIPALES.filter((juego) => juegos.has(juego)),
    ...JUEGOS_AURA.filter((juego) => aura.has(juego) && juegosDelLugar.includes(juego)),
  ]
  if (hayJuegosFuera) return []

  const generaciones = new Set<number>()
  for (const [, ordinales] of texto.matchAll(GENERACIONES)) {
    for (const ordinal of ordinales.match(ORDINALES_EN_TITULO) ?? []) {
      generaciones.add(ORDINALES[ordinal])
    }
  }
  return generaciones.size ? juegosDelLugar.filter((juego) => generaciones.has(genDe(juego))) : null
}

export const METODOS: Readonly<Record<string, MetodoEncuentro>> = {
  "en la hierba": "hierba",
  "en la hierba oscura": "hierba-oscura",
  "cuando la hierba se mueve": "hierba-movimiento",
  "caminando": "caminando",
  "surfeando": "surfeando",
  "surfeando en sombra del agua": "surfeando-sombra",
  "pescando": "pescando",
  "pescando en sombra del agua": "pescando-sombra",
  "buceando": "buceando",
  "en nube de polvo": "nube-polvo",
  "en los charcos": "charcos",
  "por el aire": "aire",
  "claro oculto": "claro-oculto",
  "utilizando golpe cabeza": "golpe-cabeza",
  "utilizando golpe roca": "golpe-roca",
  "pokeradar": "pokeradar",
  "manada": "manada",
  "pokemon especiales": "especial",
  "regalados": "regalo",
  "intercambiando": "intercambio",
  "reviviendo un fosil": "fosil",
  "pokemon de n": "pokemon-de-n",
  "en el interior del gimnasio": "interior-gimnasio",
}

export const CABECERAS_TIENDA: readonly string[] = [
  "tienda", "medicinas", "mt", "poke balls", "otros objetos", "vitaminas", "objetos decorativos", "objetos de batalla",
]
export const CABECERAS_OBJETO: readonly string[] = ["objeto", "objetos"]
export const CABECERAS_CONDICION: readonly string[] = ["despues de conseguir la pokedex nacional"]
export const CABECERAS_FUERA: readonly string[] = [
  "dexnav", "encuentro de horda", "area lpa", "salvaje lpa", "salvaje lpa/interior", "interior lpa",
]

const MOMENTOS = new Map<string, Momento>([
  ["por la manana", "manana"], ["por el dia", "dia"], ["por la noche", "noche"],
])

export function momentoDe(s: string): Momento | null {
  return MOMENTOS.get(normalizar(limpiar(s))) ?? null
}

const CANAS = new Map<string, Cana>([
  ["cana vieja", "vieja"], ["cana buena", "buena"], ["supercana", "super"],
])

export function canaDe(s: string): Cana | null {
  return CANAS.get(normalizar(limpiar(s))) ?? null
}

export function nivelDe(s: string): { nivel: { min: number; max: number } | null; texto: string } {
  const texto = limpiar(s)
  const nivel = /^(\d+)(?:\s*[-–—]\s*(\d+))?$/.exec(texto)
  if (!nivel) return { nivel: null, texto }
  return { nivel: { min: Number(nivel[1]), max: Number(nivel[2] ?? nivel[1]) }, texto }
}

export function porcentajeDe(s: string): { porcentaje: number | null; texto: string } {
  const texto = limpiar(s)
  const valor = /^(\d+(?:[.,]\d+)?)\s*%$/.exec(texto)
  return { porcentaje: valor ? Number(valor[1].replace(",", ".")) : null, texto }
}

export function precioDe(s: string): { precio: number | null; moneda: Moneda | null; texto: string } {
  const texto = limpiar(s)
  const pokévales = /^(\d+(?:\.\d{3})*)\s*pokévales$/i.exec(texto)
  if (pokévales) return { precio: numero(pokévales[1]), moneda: "pv", texto }
  // textoLimpio conserva la plantilla PM y el texto del enlace PB.
  const valor = /^(\d+(?:\.\d{3})*)\s*(\{\{\s*pm\s*(?:\|[^{}]*)?\}\}|pb)$/i.exec(textoLimpio(s))
  if (!valor) return { precio: null, moneda: null, texto }
  const pm = valor[2].startsWith("{")
  return { precio: numero(valor[1]), moneda: pm ? "pm" : "pb", texto: pm ? valor[1] : texto }
}

export function sexoDe(s: string): "macho" | "hembra" | null {
  const texto = limpiar(s)
  if (texto === "♂") return "macho"
  if (texto === "♀") return "hembra"
  return null
}

export function nombreYEnlace(s: string): { nombre: string; enlace: string } {
  const separador = s.indexOf("{{!}}")
  if (separador >= 0) {
    return { nombre: limpiar(s.slice(separador + 5)), enlace: limpiar(s.slice(0, separador)) }
  }
  const nombre = limpiar(s)
  const crudo = s.trim()
  const [enlace] = crudo.startsWith("[[") && crudo.endsWith("]]") ? enlaces(crudo) : []
  return { nombre, enlace: enlace?.destino ?? nombre }
}

export interface ContextoLugar {
  titulo: string
  juegosDelLugar: readonly ClaveJuego[]
  resolverPokemon: Resolver
  resolverMovimiento: Resolver
  avisos: string[]
}

export function mapaLugares(
  lugares: readonly { titulo: string; slug: string }[], redirecciones: ReadonlyMap<string, string>,
): { mapa: Map<string, string>; ambiguas: string[] } {
  const mapa = new Map<string, string>()
  const ambiguas = new Set<string>()
  for (const { titulo, slug } of lugares) {
    for (const clave of new Set([titulo, ...titulo.split("/")].map(normalizar))) {
      if (ambiguas.has(clave)) continue
      const anterior = mapa.get(clave)
      if (anterior !== undefined && anterior !== slug) {
        mapa.delete(clave)
        ambiguas.add(clave)
      } else {
        mapa.set(clave, slug)
      }
    }
  }
  const directas = new Map(mapa)
  for (const [pedido, titulo] of redirecciones) {
    const clave = normalizar(pedido)
    const destino = directas.get(normalizar(titulo))
    if (destino !== undefined && !mapa.has(clave) && !ambiguas.has(clave)) mapa.set(clave, destino)
  }
  return { mapa, ambiguas: [...ambiguas].sort() }
}
