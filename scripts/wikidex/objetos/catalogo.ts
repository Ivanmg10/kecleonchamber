import type { Gen } from "../../../data/tipos"
import { normalizarTitulo, titulosFinales } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { limpiar, slug } from "../comun"
import { cargarPokeApi, descargarCsv } from "../pokemon/pokeapi"
import { construirAlias, nombresAResolver } from "./alias"
import { CATEGORIAS_GEN, codigoDe, infoboxDe, leerFicha } from "./ficha"

interface OpcionesCatalogo {
  dirCsv?: string
  refrescar?: string[]
  categorias?: Record<string, string[]>
  paginas?: Map<string, PaginaCache>
}

export async function cargarAliasObjetos(cliente: Cliente, nombres: Iterable<string>, op: OpcionesCatalogo = {}) {
  const porCategoria = await Promise.all(CATEGORIAS_GEN.map((categoria) =>
    op.categorias?.[categoria] ?? (op.categorias ? [] : cliente.miembrosCategoria(categoria)),
  ))
  const generaciones = new Map<string, Gen>()
  for (const [i, miembros] of porCategoria.entries()) {
    for (const titulo of miembros) {
      const gen = (i + 1) as Gen
      if (generaciones.has(titulo) && generaciones.get(titulo) !== gen) throw new Error(`Objeto en varias generaciones: ${titulo}`)
      generaciones.set(titulo, gen)
    }
  }
  const titulos = [...generaciones.keys()]
  const refrescar = new Set(op.refrescar?.map(normalizarTitulo))
  const paginas = op.paginas ?? await cliente.obtenerPaginas(titulos, { refrescar })
  const nombresPorResolver = nombresAResolver(nombres, titulos)
  const paginasAlias = await cliente.obtenerPaginas(nombresPorResolver)
  if (!op.dirCsv) await descargarCsv()
  const api = await cargarPokeApi(op.dirCsv)
  const sinInfobox: string[] = []
  const redireccionesDescartadas: string[] = []
  const textos: string[] = []
  const fichas = []
  for (const [titulo, generacion] of generaciones) {
    const pagina = paginas.get(normalizarTitulo(titulo))
    if (!pagina || "falta" in pagina) throw new Error(`Falta la página de la categoría de objetos: ${titulo}`)
    textos.push(pagina.wikitext)
    if (pagina.titulo !== pagina.pedido) {
      redireccionesDescartadas.push(`${pagina.pedido} → ${pagina.titulo}`)
      continue
    }
    const infobox = infoboxDe(pagina.wikitext)
    if (!infobox) {
      sinInfobox.push(titulo)
      continue
    }
    const ficha = leerFicha(pagina.titulo, pagina.wikitext, generacion, api)
    const extra = ["nombre es", "nombre ha"].map((campo) => limpiar(infobox.campos[campo] ?? "")).filter(Boolean)
    fichas.push({ ficha, pagina, infobox, extra })
  }

  const frecuenciaSlug = new Map<string, number>()
  for (const { ficha: { slugBase } } of fichas) frecuenciaSlug.set(slugBase, (frecuenciaSlug.get(slugBase) ?? 0) + 1)
  const slugsRepetidos: string[] = []
  const slugs = new Set<string>()
  const preparadas = fichas.map(({ ficha: { slugBase, ...ficha }, ...datos }) => {
    const repetido = frecuenciaSlug.get(slugBase)! > 1
    const definitivo = repetido ? slug(ficha.titulo) : slugBase
    if (repetido) slugsRepetidos.push(`${slugBase}: ${ficha.titulo} → ${definitivo}`)
    if (slugs.has(definitivo)) throw new Error(`Slug de objeto repetido tras usar el título: ${definitivo}`)
    slugs.add(definitivo)
    return { ...datos, ficha: { ...ficha, slug: definitivo } }
  })

  const { mapa: alias, ambiguas } = construirAlias(preparadas.map(({ ficha, infobox, extra }) => ({
    ...ficha, extra, mt: infobox.tipo === "mt" || infobox.tipo === "mo" ? codigoDe(ficha.titulo) : null,
  })), titulosFinales(paginasAlias, nombresPorResolver))
  return { alias, ambiguas, preparadas, textos, nombresPorResolver, slugs, slugsRepetidos, sinInfobox, redireccionesDescartadas, api }
}
