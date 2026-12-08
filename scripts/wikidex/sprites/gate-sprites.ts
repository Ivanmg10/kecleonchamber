import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { SPRITES_ENTRENADORES } from "../../../data/sprites-entrenadores"
import type { Condicion, Entrenador, Lugar, Marca, ObjetoIndice, Pokemon, PorGen, PorJuego } from "../../../data/tipos"
import { registrar } from "../gate"
import { leerListado } from "./listado"
import type { Listado } from "./listado"

const FALTA_LISTADO = "Falta el listado de sprites: npm run data:wikidex -- sprites"

type ObjetoConSprite = { nombre: string; sprite?: string | null }
type Bloques<T> = Partial<PorJuego<T[]>>
type LugarConObjetos = {
  slug: string
  objetos: Bloques<ObjetoConSprite>
  tiendas: Bloques<{ articulos: ObjetoConSprite[] }>
}
type PokemonConObjetos = {
  slug: string
  evolucion: { condicion: Partial<PorGen<Pick<Condicion, "objeto">>> | null }[][]
}
type LugarConEntrenadores = { titulo: string; entrenadores: Bloques<Pick<Entrenador, "clase">> }

interface DatosObjetos {
  objetos: ObjetoConSprite[]
  lugares: LugarConObjetos[]
  pokemon: PokemonConObjetos[]
}

export function comprobarSpritesObjetos({ objetos, lugares, pokemon }: DatosObjetos, listado: Listado | null): string[] {
  if (!listado) return [FALTA_LISTADO]
  const sprites = new Set([...listado.pokeapi.gen5, ...listado.pokeapi.items])
  const errores = new Set<string>()
  const comprobar = (archivo: string, { nombre, sprite }: ObjetoConSprite) => {
    if (sprite != null && !sprites.has(sprite)) errores.add(`${archivo}: ${nombre} → ${sprite} no existe en PokeAPI sprites`)
  }
  for (const objeto of objetos) comprobar("objetos.json", objeto)
  for (const lugar of lugares) {
    const archivo = `lugares/${lugar.slug}.json`
    for (const bloque of Object.values(lugar.objetos)) {
      if (Array.isArray(bloque)) for (const fila of bloque) comprobar(archivo, fila)
    }
    for (const bloque of Object.values(lugar.tiendas)) {
      if (!Array.isArray(bloque)) continue
      for (const { articulos } of bloque) {
        for (const fila of articulos) comprobar(archivo, fila)
      }
    }
  }
  for (const ficha of pokemon) {
    const archivo = `pokemon/${ficha.slug}.json`
    for (const { condicion } of ficha.evolucion.flat()) {
      for (const dato of Object.values<Pick<Condicion, "objeto"> | Marca>(condicion ?? {})) {
        if ("objeto" in dato && dato.objeto) comprobar(archivo, dato.objeto)
      }
    }
  }
  return [...errores]
}

export function comprobarSpritesEntrenadores(
  lugares: LugarConEntrenadores[], listado: Listado | null, tabla = SPRITES_ENTRENADORES,
): string[] {
  if (!listado) return [FALTA_LISTADO]
  const sprites = new Set(listado.showdown)
  const errores = new Set<string>()
  for (const lugar of lugares) {
    for (const bloque of Object.values(lugar.entrenadores)) {
      if (!Array.isArray(bloque)) continue
      for (const { clase } of bloque) {
        if (!Object.hasOwn(tabla, clase)) errores.add(`clase sin entrada en la tabla: ${clase} (${lugar.titulo})`)
      }
    }
  }
  for (const [clase, entrada] of Object.entries(tabla)) {
    if (entrada === null) continue
    for (const variante of entrada.variantes) {
      const archivo = variante ? `${entrada.id}-${variante}` : entrada.id
      if (!sprites.has(archivo)) errores.add(`${clase}: ${archivo}.png no existe en Showdown`)
    }
  }
  return [...errores]
}

function leerJson<T>(archivo: string): T {
  return JSON.parse(readFileSync(archivo, "utf8")) as T
}

function leerFichas<T>(dir: string): T[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((archivo) => archivo.isFile() && archivo.name.endsWith(".json"))
    .map(({ name }) => leerJson<T>(path.join(dir, name)))
}

export function registrarSprites(dirData = "data"): void {
  let listado: ReturnType<typeof leerListado> | undefined
  let lugares: Lugar[] | undefined
  const cargarLugares = () => lugares ??= leerFichas<Lugar>(path.join(dirData, "lugares"))
  const con = (comprobar: (listado: Listado) => string[]) => async () => {
    try {
      const datos = await (listado ??= leerListado())
      return datos ? comprobar(datos) : [FALTA_LISTADO]
    } catch (e) {
      return [`no se pueden comprobar los sprites: ${(e as Error).message}`]
    }
  }
  registrar("sprites · objetos", con((listado) => comprobarSpritesObjetos({
    objetos: leerJson<ObjetoIndice[]>(path.join(dirData, "objetos.json")),
    lugares: cargarLugares(),
    pokemon: leerFichas<Pokemon>(path.join(dirData, "pokemon")),
  }, listado)))
  registrar("sprites · entrenadores", con((listado) => comprobarSpritesEntrenadores(cargarLugares(), listado)))
}
