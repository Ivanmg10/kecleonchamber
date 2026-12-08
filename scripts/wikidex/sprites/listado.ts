import { readFile } from "node:fs/promises"
import path from "node:path"
import { BASE_SHOWDOWN } from "../../../data/sprites-entrenadores"
import { DIR_CACHE } from "../client"
import { descargarTexto, escribirAtomico, json } from "../comun"

const API_ARBOLES = "https://api.github.com/repos/PokeAPI/sprites/git/trees"
const RUTA_LISTADO = path.join(DIR_CACHE, "sprites", "listado.json")
const AGENTE = "kecleonchamber-datos"

export interface Listado {
  generado: string
  pokeapi: { items: string[]; gen5: string[] }
  showdown: string[]
}

interface EntradaArbol {
  path: string
  type: string
  sha: string
}

async function leerArbol(sha: string): Promise<EntradaArbol[]> {
  const texto = await descargarTexto(`${API_ARBOLES}/${sha}`, AGENTE)
  const { tree, truncated } = JSON.parse(texto) as { tree?: EntradaArbol[]; truncated?: boolean }
  if (!Array.isArray(tree) || truncated) throw new Error(`Árbol de PokeAPI incompleto: ${sha}`)
  return tree
}

function shaDeCarpeta(arbol: EntradaArbol[], carpeta: string): string {
  const entrada = arbol.find((e) => e.type === "tree" && e.path === carpeta)
  if (!entrada) throw new Error(`No se encontró la carpeta ${carpeta} en el árbol de PokeAPI`)
  return entrada.sha
}

function nombresPng(arbol: EntradaArbol[]): string[] {
  return arbol.filter((e) => e.type === "blob" && e.path.endsWith(".png")).map((e) => e.path.slice(0, -4))
}

export function leerIndiceShowdown(html: string): string[] {
  return [...new Set(Array.from(html.matchAll(/href="([^"/]+)\.png"/g), ([, nombre]) => decodeURIComponent(nombre)))]
}

export async function descargarListado(): Promise<Listado> {
  const raiz = await leerArbol("master")
  const sprites = await leerArbol(shaDeCarpeta(raiz, "sprites"))
  const items = await leerArbol(shaDeCarpeta(sprites, "items"))
  const gen5 = await leerArbol(shaDeCarpeta(items, "gen5"))
  const showdown = leerIndiceShowdown(await descargarTexto(`${BASE_SHOWDOWN}/`, AGENTE))
  const listado = {
    generado: new Date().toISOString(),
    pokeapi: { items: nombresPng(items), gen5: nombresPng(gen5) },
    showdown,
  }
  await escribirAtomico(RUTA_LISTADO, json(listado))
  return listado
}

export async function leerListado(): Promise<Listado | null> {
  try {
    return JSON.parse(await readFile(RUTA_LISTADO, "utf8")) as Listado
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null
    throw e
  }
}
