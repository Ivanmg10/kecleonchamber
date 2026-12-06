// Solo servidor: lee los JSON locales mediante el runtime de Node.js.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import type { Movimiento, MovimientoIndice, MtJson, Pokemon, PokemonIndice } from "@data/tipos"

const archivos = new Map<string, unknown>()
let pokemonPorSlug: Map<string, PokemonIndice> | undefined
let movimientosPorSlug: Map<string, MovimientoIndice> | undefined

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

export function fichaMovimiento(slug: string): Movimiento | null {
  if (!indiceMovimientos().has(slug)) return null
  return leerJson<Movimiento>("movimientos", `${slug}.json`)
}

export function tablaMt(): MtJson {
  return leerJson<MtJson>("mt.json")
}
