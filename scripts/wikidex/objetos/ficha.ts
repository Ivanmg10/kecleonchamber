import { JUEGOS_PRINCIPALES, genDe } from "../../../data/enJuego"
import type { ClaveGen, Gen, GrupoMt, MtJson, MtObjeto, Objeto } from "../../../data/tipos"
import { juegosDeMarca, limpiar, nombres, numero, slug } from "../comun"
import { spriteObjeto, spriteObjetoIngles } from "../pokemon/pokeapi"
import type { PokeApi } from "../pokemon/pokeapi"
import { enlaces, normalizarNombrePlantilla, plantillas, secciones } from "../wikitext"

export type Infobox = "objeto" | "objeto clave" | "baya" | "mt" | "mo"

export const CATEGORIAS_GEN: readonly string[] = ["primera", "segunda", "tercera", "cuarta", "quinta"]
  .map((ordinal) => `Objetos introducidos en la ${ordinal} generación`)

const INFOBOXES: readonly Infobox[] = ["objeto", "objeto clave", "baya", "mt", "mo"]
const CLAVES_GEN: readonly ClaveGen[] = ["1", "2", "3", "4", "5"]

function plantillaDe(wikitexto: string) {
  for (const plantilla of plantillas(wikitexto)) {
    const nombre = normalizarNombrePlantilla(plantilla.nombre.replace(/[\u200b-\u200f\ufeff]/g, "")).toLowerCase()
    const tipo = INFOBOXES.find((infobox) => infobox === nombre)
    if (tipo) return { tipo, campos: plantilla.nombrados, fin: plantilla.fin }
  }
  return null
}

export function infoboxDe(wikitexto: string): { tipo: Infobox; campos: Record<string, string> } | null {
  const infobox = plantillaDe(wikitexto)
  return infobox && { tipo: infobox.tipo, campos: infobox.campos }
}

export function codigoDe(titulo: string): string | null {
  const codigo = /^(MT|MO)0*(\d+)$/.exec(titulo)
  return codigo ? codigo[1] + codigo[2].padStart(2, "0") : null
}

export function slugObjeto(titulo: string, nombre: string): string {
  return codigoDe(titulo)?.toLowerCase() ?? slug(nombre)
}

export function leerFicha(
  titulo: string, wikitexto: string, generacion: Gen, api: PokeApi,
): Omit<Objeto, "slug" | "alias" | "mt" | "obtencion" | "enLugares" | "tiendas" | "notas" | "fuente"> & { slugBase: string } {
  const infobox = plantillaDe(wikitexto)
  if (!infobox) throw new Error(`Objeto sin infobox: ${titulo}`)
  const { tipo, campos, fin } = infobox
  const sufijoObjeto = / \(objeto\)$/
  const tituloSinSufijo = titulo.replace(sufijoObjeto, "")
  const codigo = tipo === "mt" || tipo === "mo" ? codigoDe(tituloSinSufijo) : null
  const nombreEs = limpiar(campos["nombre es"] ?? "")
  const nombresFicha = codigo ? { nombre: codigo, hispano: null }
    : titulo.includes("/") ? nombres(titulo)
      : {
          nombre: nombreEs || limpiar(campos.nombre ?? "") || tituloSinSufijo,
          hispano: nombreEs ? limpiar(campos["nombre ha"] ?? "") || null : null,
        }
  const nombre = nombresFicha.nombre.replace(sufijoObjeto, "")
  const hispano = nombresFicha.hispano?.replace(sufijoObjeto, "") ?? null
  const nombreIngles = limpiar(campos["nombreinglés"] ?? "") || null
  const introduccion = wikitexto.slice(fin, secciones(wikitexto).find((seccion) => seccion.nivel >= 2)?.inicio)
  const descripcion = introduccion
    .split(/\r?\n(?:[ \t]*\r?\n)+/).map(limpiar).find(Boolean) ?? ""
  return {
    titulo, nombre, nombreHispano: hispano, generacion, descripcion,
    slugBase: slugObjeto(titulo, nombre),
    nombreIngles,
    categoria: codigo ? tipo.toUpperCase() : limpiar(campos.grupo ?? "") || limpiar(campos.grupoA ?? "") || null,
    sprite: spriteObjeto(api, nombre)
      ?? (hispano ? spriteObjeto(api, hispano) : null)
      ?? (nombreIngles ? spriteObjetoIngles(api, nombreIngles) : null),
  }
}

function medallaDe(texto: string): string | undefined {
  return enlaces(texto).findLast(({ destino }) => destino.startsWith("Medalla"))?.texto
}

export function leerMt(titulo: string, campos: Record<string, string>, mtJson: MtJson): MtObjeto | null {
  const codigo = codigoDe(titulo)
  if (!codigo) return null
  const mt: MtObjeto = { codigo, movimiento: {}, precio: {}, medalla: {} }
  for (const grupo of Object.keys(mtJson) as GrupoMt[]) {
    const par = mtJson[grupo].find(([clave]) => clave === codigo)
    if (par) mt.movimiento[grupo] = par[1]
  }
  for (const gen of CLAVES_GEN) {
    const compra = numero(campos[`compra${gen}`] ?? "")
    const venta = numero(campos[`venta${gen}`] ?? "")
    if (compra !== null || venta !== null) mt.precio[gen] = { compra, venta }
  }
  if (codigo.startsWith("MO")) {
    for (const juego of JUEGOS_PRINCIPALES) {
      const medalla = medallaDe(campos[`med${genDe(juego)}`] ?? "")
      if (medalla) mt.medalla[juego] = medalla
    }
    for (const [campo, valor] of Object.entries(campos)) {
      const excepcion = /^med[1-5]\s+(.+)$/.exec(campo)
      if (!excepcion) continue
      const medalla = medallaDe(valor)
      if (!medalla) continue
      for (const juego of juegosDeMarca(excepcion[1]) ?? []) mt.medalla[juego] = medalla
    }
  }
  return mt
}
