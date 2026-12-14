import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import type { ClaveJuego } from "../../../data/juegos"
import type { Tipo } from "../../../data/tipos"
import { DIR_CACHE, USER_AGENT } from "../client"
import { descargarTexto, normalizar } from "../comun"

export const ARCHIVOS = [
  "version_groups", "pokemon", "pokemon_forms", "pokemon_form_names", "pokemon_species", "pokemon_stats",
  "pokemon_types", "pokemon_types_past", "moves", "move_names", "move_changelog", "pokemon_moves", "items", "item_names",
  "pokemon_dex_numbers", "item_categories",
] as const
export type Archivo = (typeof ARCHIVOS)[number]

const URL_BASE = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv"
const MS_ENTRE_DESCARGAS = 2000
const DIR_POKEAPI = path.join(DIR_CACHE, "pokeapi")

export async function descargarCsv(
  op: { dir?: string; fetch?: typeof fetch; dormir?: (ms: number) => Promise<void>; archivos?: readonly string[] } = {},
): Promise<number> {
  const dir = op.dir ?? DIR_POKEAPI
  const peticion = op.fetch ?? fetch
  const dormir = op.dormir ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  await mkdir(dir, { recursive: true })
  let bajados = 0
  for (const nombre of op.archivos ?? ARCHIVOS) {
    const destino = path.join(dir, `${nombre}.csv`)
    if (await existe(destino)) continue
    if (bajados > 0) await dormir(MS_ENTRE_DESCARGAS)
    const texto = await descargarTexto(`${URL_BASE}/${nombre}.csv`, USER_AGENT, peticion, dormir)
      .catch((e: Error) => { throw new Error(`No se pudo bajar ${nombre}.csv: ${e.message}`) })
    await writeFile(destino + ".tmp", texto, "utf8")
    await rename(destino + ".tmp", destino)
    bajados++
  }
  return bajados
}

async function existe(archivo: string): Promise<boolean> {
  try {
    await access(archivo)
    return true
  } catch {
    return false
  }
}

export type Fila = Record<string, string>

/** CSV según RFC 4180 mínimo: comillas, "" escapadas y saltos de línea dentro de comillas. */
export function leerCsv(texto: string): Fila[] {
  const filas: string[][] = []
  let fila: string[] = []
  let campo = ""
  let entrecomillado = false
  const s = texto.replace(/^﻿/, "")
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (entrecomillado) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          campo += '"'
          i++
        } else {
          entrecomillado = false
        }
      } else {
        campo += c
      }
    } else if (c === '"') {
      entrecomillado = true
    } else if (c === ",") {
      fila.push(campo)
      campo = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++
      fila.push(campo)
      filas.push(fila)
      fila = []
      campo = ""
    } else {
      campo += c
    }
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo)
    filas.push(fila)
  }
  const [cabecera, ...datos] = filas
  if (!cabecera) return []
  return datos
    .filter((f) => !(f.length === 1 && f[0] === ""))
    .map((f) => Object.fromEntries(cabecera.map((h, i) => [h, f[i] ?? ""])))
}

export interface PokeApi {
  tablas: Record<Archivo, Fila[]>
  versionGroups: Map<number, { generacion: number; orden: number }>
  pokemonPorId: Map<number, Fila>
  pokemonPorIdentificador: Map<string, Fila>
  formaPorIdentificador: Map<string, Fila>
  /** pokemon_form_names: id de forma → idioma → form_name. */
  nombresForma: Map<number, Map<number, string>>
  /** Nombres de item_names en idioma 7, normalizados → items.identifier. */
  objetoPorNombre: Map<string, string>
  /** Nombres de item_names en idioma 9, normalizados → items.identifier. */
  objetoPorNombreIngles: Map<string, string>
  /** pokemon_dex_numbers: "especie:pokedex" → número. */
  numerosRegionales: Map<string, number>
}

const ALIAS_OBJETOS_WIKIDEX = new Map([
  ["revestimiento metalico", "metal-coat"],
  ["squirgadera", "squirt-bottle"],
  ["gran griseosfera", "griseous-orb"],
])

function nombresDeObjetos(nombres: Fila[], identificadores: Map<string, string>, idioma: string): Map<string, string> {
  const ids = new Map<string, number>()
  const sprites = new Map<string, string>()
  for (const fila of nombres) {
    if (fila.local_language_id !== idioma) continue
    const sprite = identificadores.get(fila.item_id)
    if (!sprite) continue
    const nombre = normalizar(fila.name)
    const id = Number(fila.item_id)
    if (id >= (ids.get(nombre) ?? Infinity)) continue
    ids.set(nombre, id)
    sprites.set(nombre, sprite)
  }
  return sprites
}

export async function cargarPokeApi(dir: string = DIR_POKEAPI): Promise<PokeApi> {
  const tablas = {} as Record<Archivo, Fila[]>
  for (const nombre of ARCHIVOS) tablas[nombre] = leerCsv(await readFile(path.join(dir, `${nombre}.csv`), "utf8"))

  const versionGroups = new Map(tablas.version_groups.map((f) => [Number(f.id), { generacion: Number(f.generation_id), orden: Number(f.order) }]))
  const nombresForma = new Map<number, Map<number, string>>()
  for (const f of tablas.pokemon_form_names) {
    const id = Number(f.pokemon_form_id)
    if (!nombresForma.has(id)) nombresForma.set(id, new Map())
    nombresForma.get(id)!.set(Number(f.local_language_id), f.form_name)
  }
  const identificadorObjeto = new Map(tablas.items.map((f) => [f.id, f.identifier]))
  const numerosRegionales = new Map(tablas.pokemon_dex_numbers.map((f) => [f.species_id + ":" + f.pokedex_id, Number(f.pokedex_number)]))
  return {
    tablas,
    versionGroups,
    pokemonPorId: new Map(tablas.pokemon.map((f) => [Number(f.id), f])),
    pokemonPorIdentificador: new Map(tablas.pokemon.map((f) => [f.identifier, f])),
    formaPorIdentificador: new Map(tablas.pokemon_forms.map((f) => [f.identifier, f])),
    nombresForma,
    objetoPorNombre: nombresDeObjetos(tablas.item_names, identificadorObjeto, "7"),
    objetoPorNombreIngles: nombresDeObjetos(tablas.item_names, identificadorObjeto, "9"),
    numerosRegionales,
  }
}

export function idPokemon(api: PokeApi, identifier: string): number | null {
  const f = api.pokemonPorIdentificador.get(identifier)
  return f ? Number(f.id) : null
}

function grupoDeForma(api: PokeApi, identifier: string): { generacion: number; orden: number } | null {
  const f = api.formaPorIdentificador.get(identifier)
  if (!f || f.introduced_in_version_group_id === "") return null
  return api.versionGroups.get(Number(f.introduced_in_version_group_id)) ?? null
}

export function generacionForma(api: PokeApi, identifier: string): number | null {
  return grupoDeForma(api, identifier)?.generacion ?? null
}

export function ordenVersionForma(api: PokeApi, identifier: string): number | null {
  return grupoDeForma(api, identifier)?.orden ?? null
}

export const ORDEN_JUEGO: Record<ClaveJuego, number> = {
  rojo: 3, azul: 3, amarillo: 4, oro: 5, plata: 5, cristal: 6,
  rubi: 7, zafiro: 7, esmeralda: 8, colosseum: 9, xd: 10, rojofuego: 11, verdehoja: 11,
  diamante: 12, perla: 12, platino: 13, heartgold: 14, soulsilver: 14,
  negro: 15, blanco: 15, negro2: 16, blanco2: 16, "battle-revolution": 13,
}

export const VG_JUEGO: Record<ClaveJuego, number | null> = {
  rojo: 1, azul: 1, amarillo: 2, oro: 3, plata: 3, cristal: 4,
  rubi: 5, zafiro: 5, esmeralda: 6, rojofuego: 7, verdehoja: 7,
  diamante: 8, perla: 8, platino: 9, heartgold: 10, soulsilver: 10,
  negro: 11, blanco: 11, negro2: 14, blanco2: 14,
  colosseum: 12, xd: 13, "battle-revolution": null,
}

/** type_id de PokeAPI. */
export const TIPO_POR_ID: Record<number, Tipo | "hada"> = {
  1: "normal", 2: "lucha", 3: "volador", 4: "veneno", 5: "tierra", 6: "roca", 7: "bicho", 8: "fantasma", 9: "acero",
  10: "fuego", 11: "agua", 12: "planta", 13: "electrico", 14: "psiquico", 15: "hielo", 16: "dragon", 17: "siniestro",
  18: "hada", 10001: "desconocido",
}

export function variantes(api: PokeApi, nacional: number): { nombre: string; sprite: string }[] {
  const out: { nombre: string; sprite: string }[] = []
  for (const f of api.tablas.pokemon_forms) {
    if (Number(f.pokemon_id) !== nacional || f.is_default === "1" || f.form_identifier === "") continue
    if (f.is_battle_only === "1" || f.is_mega === "1") continue
    const gen = grupoDeForma(api, f.identifier)?.generacion
    if (gen === undefined || gen > 5) continue
    const nombres = api.nombresForma.get(Number(f.id))
    const nombre = nombres?.get(7) || nombres?.get(9)
    if (!nombre) continue
    out.push({ nombre, sprite: `${nacional}-${f.form_identifier}` })
  }
  return out
}

export function spriteObjeto(api: PokeApi, nombreEs: string): string | null {
  const nombre = normalizar(nombreEs)
  return ALIAS_OBJETOS_WIKIDEX.get(nombre)
    ?? api.objetoPorNombre.get(nombre)
    ?? api.objetoPorNombre.get(`baya ${nombre}`)
    ?? null
}

export function spriteObjetoIngles(api: PokeApi, nombreIngles: string): string | null {
  return api.objetoPorNombreIngles.get(normalizar(nombreIngles)) ?? null
}

/** pokedex_id de PokeAPI que corresponde a la pokédex regional de cada juego. */
export const POKEDEX_JUEGO: Partial<Record<ClaveJuego, number>> = {
  rojo: 2, azul: 2, amarillo: 2, rojofuego: 2, verdehoja: 2,
  oro: 3, plata: 3, cristal: 3,
  rubi: 4, zafiro: 4, esmeralda: 4,
  diamante: 5, perla: 5, platino: 6,
  heartgold: 7, soulsilver: 7,
  negro: 8, blanco: 8, negro2: 9, blanco2: 9,
}

export function numeroRegional(api: PokeApi, especieId: number, pokedexId: number): number | null {
  return api.numerosRegionales.get(especieId + ":" + pokedexId) ?? null
}
