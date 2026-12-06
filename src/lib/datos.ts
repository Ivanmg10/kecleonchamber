// Solo servidor: lee los JSON locales mediante el runtime de Node.js.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import type {
  Evento, Lugar, LugarIndice, Movimiento, MovimientoIndice, MtJson, Objeto, ObjetoIndice, Pokemon, PokemonIndice,
} from "@data/tipos"
import type { ClaveJuego } from "./juegos"
import { resolutorLugares } from "./lugares"
import { formaDelJuego, pokedexDe, type FilaDex } from "./pokemon"

const archivos = new Map<string, unknown>()
const pokedexPorJuego = new Map<ClaveJuego, FilaDex[]>()
let pokemonPorSlug: Map<string, PokemonIndice> | undefined
let movimientosPorSlug: Map<string, MovimientoIndice> | undefined
let mapaLugares: Map<string, LugarIndice> | undefined
let mapaObjetos: Map<string, ObjetoIndice> | undefined
let mapaEventos: Map<string, Evento> | undefined
let resolverLugar: ReturnType<typeof resolutorLugares> | undefined

function leerJson<T>(...ruta: string[]): T {
  const archivo = join(process.cwd(), "data", ...ruta)
  if (!archivos.has(archivo)) {
    archivos.set(archivo, JSON.parse(readFileSync(archivo, "utf8")))
  }
  return archivos.get(archivo) as T
}

export function indicePokemon(): PokemonIndice[] {
  return leerJson<PokemonIndice[]>("pokemon.json")
}

export function indicePorSlug(): Map<string, PokemonIndice> {
  return pokemonPorSlug ??= new Map(indicePokemon().map((p) => [p.slug, p]))
}

export function indiceMovimientos(): Map<string, MovimientoIndice> {
  return movimientosPorSlug ??= new Map(
    leerJson<MovimientoIndice[]>("movimientos.json").map((m) => [m.slug, m]),
  )
}

export function fichaPokemon(slug: string): Pokemon | null {
  if (!indicePorSlug().has(slug)) return null
  return leerJson<Pokemon>("pokemon", `${slug}.json`)
}

export function pokedexConFormas(k: ClaveJuego): FilaDex[] {
  const guardada = pokedexPorJuego.get(k)
  if (guardada) return guardada

  const filas = pokedexDe(indicePokemon(), k).map((fila) => {
    const base = fichaPokemon(fila.slug)
    if (!base || base.formas.length <= 1) return fila

    const formas = base.formas.filter(({ slug }) => slug !== base.slug)
      .map(({ slug }) => fichaPokemon(slug)).filter((forma) => forma !== null)
    return { ...fila, slug: formaDelJuego(base, formas, k) }
  })
  pokedexPorJuego.set(k, filas)
  return filas
}

export function fichaMovimiento(slug: string): Movimiento | null {
  if (!indiceMovimientos().has(slug)) return null
  return leerJson<Movimiento>("movimientos", `${slug}.json`)
}

export function tablaMt(): MtJson {
  return leerJson<MtJson>("mt.json")
}

export function indiceLugares(): LugarIndice[] {
  return leerJson<LugarIndice[]>("lugares.json")
}

export function lugaresPorSlug(): Map<string, LugarIndice> {
  return mapaLugares ??= new Map(indiceLugares().map((lugar) => [lugar.slug, lugar]))
}

export function fichaLugar(slug: string): Lugar | null {
  if (!lugaresPorSlug().has(slug)) return null
  return leerJson<Lugar>("lugares", `${slug}.json`)
}

export function indiceObjetos(): ObjetoIndice[] {
  return leerJson<ObjetoIndice[]>("objetos.json")
}

export function objetosPorSlug(): Map<string, ObjetoIndice> {
  return mapaObjetos ??= new Map(indiceObjetos().map((objeto) => [objeto.slug, objeto]))
}

export function fichaObjeto(slug: string): Objeto | null {
  if (!objetosPorSlug().has(slug)) return null
  return leerJson<Objeto>("objetos", `${slug}.json`)
}

export function eventos(): Evento[] {
  return leerJson<Evento[]>("eventos.json")
}

export function eventoPorId(id: string): Evento | null {
  mapaEventos ??= new Map(eventos().map((evento) => [evento.id, evento]))
  return mapaEventos.get(id) ?? null
}

export function slugDeLugar(nombre: string, k: ClaveJuego): string | null {
  resolverLugar ??= resolutorLugares(indiceLugares())
  return resolverLugar(nombre, k)
}
