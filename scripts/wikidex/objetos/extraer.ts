import { mkdir, readdir, readFile, unlink } from "node:fs/promises"
import path from "node:path"
import { enJuego, esMarca, genDe } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import type { Gen, Lugar, LugarIndice, Marca, MtJson, Objeto, ObjetoIndice, ObtencionObjeto, PorJuego } from "../../../data/tipos"
import { crearCliente, normalizarTitulo } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { escribirAtomico, json, limpiar, normalizar, slug } from "../comun"
import type { Entidad } from "../listas"
import { ejecutarLlm } from "../llm"
import type { ResultadoLlm, TareaLlm } from "../llm"
import { renderMuestra } from "../muestra"
import { cargarPokeApi } from "../pokemon/pokeapi"
import { enlaces } from "../wikitext"
import { construirAlias, nombresAResolver, resolverObjeto } from "./alias"
import { cruzarLugares } from "./cruce"
import { CATEGORIAS_GEN, infoboxDe, leerFicha, leerMt } from "./ficha"
import { bloquesObtencion, juegosDeVineta, viaPorCodigo } from "./obtencion"
import type { Bloque } from "./obtencion"
import { INSTRUCCIONES_OBTENCION, idDe, validarBloque } from "./respuestas"
import type { EntradaBloque, RespuestaVineta } from "./respuestas"

export interface OpcionesExtraccionObjetos {
  cliente?: Cliente
  sinModelos?: boolean
  refrescar?: string[]
  dirData?: string
  dirInforme?: string
  ejecutarModelo?: (modelo: string, prompt: string) => Promise<string>
  listas?: Record<Entidad, string[]>
  categorias?: Record<string, string[]>
  paginas?: Map<string, PaginaCache>
}

type Obtencion = ObtencionObjeto | Extract<Marca, { estado: "sin_estructurar" }>

async function leerJson<T>(archivo: string): Promise<T> {
  return JSON.parse(await readFile(archivo, "utf8")) as T
}

export function mapaLugares(
  lugares: readonly Pick<Lugar, "titulo" | "slug">[], redirecciones: ReadonlyMap<string, string>,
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

function destinos(paginas: ReadonlyMap<string, PaginaCache>, pedidos: string[]): Map<string, string> {
  const redirecciones = new Map<string, string>()
  for (const pedido of pedidos) {
    const pagina = paginas.get(normalizarTitulo(pedido))
    if (pagina && !("falta" in pagina)) redirecciones.set(pedido, pagina.titulo)
  }
  return redirecciones
}

function nombresDeFilas(lugares: Lugar[]): Set<string> {
  const nombres = new Set<string>()
  for (const lugar of lugares) {
    for (const { clave } of JUEGOS) {
      const objetos = enJuego(lugar.objetos, clave)
      if (Array.isArray(objetos)) for (const { nombre } of objetos) nombres.add(nombre)
      const tiendas = enJuego(lugar.tiendas, clave)
      if (Array.isArray(tiendas)) {
        for (const { articulos } of tiendas) for (const { nombre } of articulos) nombres.add(nombre)
      }
    }
  }
  return nombres
}

function prepararBloque(objeto: string, bloque: Bloque, lugares: Map<string, string>) {
  const vias = bloque.vinetas.map((vineta) => viaPorCodigo(vineta, lugares))
  const textos = bloque.vinetas.map(limpiar)
  const entrada: EntradaBloque = { objeto, juegos: bloque.juegos.join(", "), vinetas: [] }
  for (const [i, vineta] of bloque.vinetas.entries()) {
    if (vias[i]) continue
    const candidatos = [...new Set(enlaces(vineta).map(({ destino }) => destino))]
      .filter((destino) => lugares.has(normalizar(destino)))
    entrada.vinetas.push({ i, texto: textos[i], candidatos })
  }
  const id = entrada.vinetas.length ? idDe(entrada) : null
  return { ...bloque, vias, textos, entrada, id }
}

function resolverBloque(
  bloque: ReturnType<typeof prepararBloque>, respuestas: ReadonlyMap<string, ResultadoLlm<RespuestaVineta[]>>,
  lugares: Map<string, string>,
): Obtencion {
  const texto = bloque.textos.join("\n")
  const respuesta = bloque.id === null ? undefined : respuestas.get(bloque.id)
  if (bloque.id !== null && !respuesta?.ok) return { estado: "sin_estructurar", texto }
  const delModelo = new Map(respuesta?.ok ? respuesta.valor.map(({ i, lugares: titulos, ...via }) => [i, {
    ...via, lugares: [...new Set(titulos.map((titulo) => lugares.get(normalizar(titulo))!))], texto: bloque.textos[i],
  }]) : [])
  return { texto, vias: bloque.vias.map((via, i) => via ?? delModelo.get(i)!) }
}

function porJuego<T>(valores: ReadonlyMap<ClaveJuego, T | Marca> | undefined, generacion: Gen): PorJuego<T> {
  const vistos = new Map<string, ClaveJuego>()
  return Object.fromEntries(JUEGOS.map(({ clave }) => {
    const valor = valores?.get(clave) ?? { estado: genDe(clave) < generacion ? "no_disponible" : "sin_datos_en_origen" }
    const firma = JSON.stringify(valor)
    const anterior = vistos.get(firma)
    if (anterior) return [clave, { igualQue: anterior }]
    vistos.set(firma, clave)
    return [clave, valor]
  })) as PorJuego<T>
}

function indiceDe(objeto: Objeto): ObjetoIndice {
  const { slug, nombre, categoria, sprite, generacion, mt, obtencion, enLugares, tiendas } = objeto
  const juegos = JUEGOS.map(({ clave }) => clave).filter((juego) => {
    const valor = enJuego(obtencion, juego)
    return !esMarca(valor) || valor.estado === "sin_estructurar"
      || !esMarca(enJuego(enLugares, juego)) || !esMarca(enJuego(tiendas, juego))
  })
  return { slug, nombre, categoria, sprite, generacion, mt: mt?.codigo ?? null, juegos }
}

function tablaObtencion(objetos: Objeto[]): string[] {
  return [
    "| Juego | ok | igualQue | no_disponible | sin_datos_en_origen | sin_estructurar |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...JUEGOS.map(({ clave }) => {
      const cuenta = { ok: 0, igualQue: 0, no_disponible: 0, sin_datos_en_origen: 0, sin_estructurar: 0 }
      for (const objeto of objetos) {
        const dato = objeto.obtencion[clave]
        cuenta["igualQue" in dato ? "igualQue" : esMarca(dato) ? dato.estado : "ok"]++
      }
      return `| ${clave} | ${Object.values(cuenta).join(" | ")} |`
    }),
  ]
}

function recuentosPor(valores: readonly (string | number)[]): string[] {
  const cuentas = new Map<string, number>()
  for (const valor of valores) {
    const clave = String(valor)
    cuentas.set(clave, (cuentas.get(clave) ?? 0) + 1)
  }
  return [...cuentas].sort(([a], [b]) => a.localeCompare(b)).map(([clave, total]) => `${clave}: ${total}`)
}

export async function extraerObjetos(op: OpcionesExtraccionObjetos = {}): Promise<void> {
  const { dirData = "data", dirInforme = "data-report" } = op
  const cliente = op.cliente ?? crearCliente()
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
  const paginas = op.paginas ?? await cliente.obtenerPaginas(titulos, { refrescar: new Set(op.refrescar?.map(normalizarTitulo)) })
  const sinInfobox: string[] = []
  const redireccionesDescartadas: string[] = []
  const lecturas = []
  const bloquesDePaginas: Bloque[] = []
  for (const [titulo, generacion] of generaciones) {
    const pagina = paginas.get(normalizarTitulo(titulo))
    if (!pagina || "falta" in pagina) throw new Error(`Falta la página de la categoría de objetos: ${titulo}`)
    const obtencion = bloquesObtencion(pagina.wikitext)
    bloquesDePaginas.push(...obtencion.bloques)
    if (pagina.titulo !== pagina.pedido) {
      redireccionesDescartadas.push(`${pagina.pedido} → ${pagina.titulo}`)
      continue
    }
    const infobox = infoboxDe(pagina.wikitext)
    if (!infobox) {
      sinInfobox.push(titulo)
      continue
    }
    lecturas.push({ pagina, generacion, infobox, obtencion })
  }
  const [mtJson, indiceLugares, api] = await Promise.all([
    leerJson<MtJson>(path.join(dirData, "mt.json")),
    leerJson<LugarIndice[]>(path.join(dirData, "lugares.json")),
    cargarPokeApi(),
  ])
  const lugares = await Promise.all(indiceLugares.map(({ slug }) => leerJson<Lugar>(path.join(dirData, "lugares", `${slug}.json`))))
  const directos = mapaLugares(lugares, new Map()).mapa
  const enlacesPorResolver = [...new Set(bloquesDePaginas.flatMap(({ vinetas }) =>
    vinetas.flatMap((vineta) => enlaces(vineta).map(({ destino }) => destino)),
  ))].filter((destino) => destino && !directos.has(normalizar(destino)))
  const nombresLugares = nombresDeFilas(lugares)
  const nombresPorResolver = nombresAResolver(nombresLugares, titulos)
  const paginasAlias = await cliente.obtenerPaginas(nombresPorResolver)
  const paginasEnlaces = await cliente.obtenerPaginas(enlacesPorResolver)
  const { mapa: mapaDeLugares, ambiguas: lugaresAmbiguos } = mapaLugares(lugares, destinos(paginasEnlaces, enlacesPorResolver))
  const fichas = lecturas.map(({ pagina, generacion, infobox, obtencion }) => {
    const ficha = leerFicha(pagina.titulo, pagina.wikitext, generacion, api)
    const mt = infobox.tipo === "mt" || infobox.tipo === "mo" ? leerMt(pagina.titulo, infobox.campos, mtJson) : null
    const extra = ["nombre es", "nombre ha"].map((campo) => limpiar(infobox.campos[campo] ?? "")).filter(Boolean)
    const fuente = { titulo: pagina.titulo, revid: pagina.revid }
    return { ficha, fuente, tipo: infobox.tipo, mt, extra, obtencion }
  })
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

  const { mapa: alias, ambiguas } = construirAlias(preparadas.map(({ ficha, mt, extra }) =>
    ({ ...ficha, mt: mt?.codigo ?? null, extra }),
  ), destinos(paginasAlias, nombresPorResolver))
  const resolver = (fila: { nombre: string; slug: string | null }) => resolverObjeto(alias, fila)
  const nombresPorObjeto = new Map<string, string[]>()
  for (const nombre of [...nombresLugares].sort((a, b) => a.localeCompare(b, "es"))) {
    const objeto = resolver({ nombre, slug: null })
    if (!objeto) continue
    const nombres = nombresPorObjeto.get(objeto) ?? []
    nombres.push(nombre)
    nombresPorObjeto.set(objeto, nombres)
  }

  const tareas: TareaLlm<RespuestaVineta[]>[] = []
  const desconocidas: string[] = []
  const preparacion = preparadas.map(({ obtencion, ...objeto }) => {
    desconocidas.push(...obtencion.desconocidas.map((linea) => `${objeto.ficha.titulo}: ${linea}`))
    const bloques = obtencion.bloques.map((bloque) => prepararBloque(objeto.ficha.titulo, bloque, mapaDeLugares))
    for (const { id, entrada } of bloques) {
      if (id !== null) tareas.push({ id, entrada: { id, ...entrada }, validar: validarBloque(entrada) })
    }
    return { ...objeto, bloques, notas: obtencion.sinJuego.map(limpiar) }
  })
  const respuestas = op.sinModelos ? new Map<string, ResultadoLlm<RespuestaVineta[]>>()
    : await ejecutarLlm(INSTRUCCIONES_OBTENCION, tareas, {
      ejecutar: op.ejecutarModelo, dirCache: op.ejecutarModelo ? dirInforme : undefined,
    })

  const cruce = cruzarLugares(lugares, resolver)
  const solapamientos: string[] = []
  const vinetas = { código: 0, modelo: 0, sin_estructurar: 0 }
  const objetos: Objeto[] = preparacion.map(({ ficha, fuente, mt, bloques, notas }) => {
    const porJuegoBloques = new Map<ClaveJuego, { linea: string; valor: Obtencion }[]>()
    for (const bloque of bloques) {
      const valor = resolverBloque(bloque, respuestas, mapaDeLugares)
      const sinEstructurar = esMarca(valor)
      vinetas.código += bloque.vias.length - bloque.entrada.vinetas.length
      vinetas[sinEstructurar ? "sin_estructurar" : "modelo"] += bloque.entrada.vinetas.length
      const ediciones = sinEstructurar ? [] : bloque.vinetas.map((vineta) =>
        juegosDeVineta(vineta, bloque.juegos, (restriccion) => {
          desconocidas.push(`${ficha.titulo}: «${limpiar(vineta)}» · se ignora «${restriccion}» porque no coincide con los juegos del bloque`)
        }),
      )
      for (const juego of bloque.juegos) {
        let valorDelJuego = valor
        if (!sinEstructurar) {
          const vias = valor.vias.filter((_, i) => ediciones[i].includes(juego))
          if (!vias.length) continue
          valorDelJuego = { vias, texto: vias.map(({ texto }) => texto).join("\n") }
        }
        const coincidentes = porJuegoBloques.get(juego) ?? []
        coincidentes.push({ linea: bloque.linea, valor: valorDelJuego })
        porJuegoBloques.set(juego, coincidentes)
      }
    }
    const obtencion = new Map<ClaveJuego, ObtencionObjeto | Marca>()
    for (const [juego, bloques] of porJuegoBloques) {
      if (bloques.length > 1) solapamientos.push(`${ficha.titulo} · ${juego} · ${bloques.map(({ linea }) => linea).join(" / ")}`)
      const valores = bloques.map(({ valor }) => valor)
      const texto = valores.map((valor) => valor.texto).join("\n")
      const vias = valores.flatMap((valor) => esMarca(valor) ? [] : valor.vias)
      obtencion.set(juego, valores.some(esMarca) ? { estado: "sin_estructurar", texto } : { vias, texto })
    }
    return {
      ...ficha, fuente, mt, notas,
      alias: (nombresPorObjeto.get(ficha.slug) ?? []).filter((nombre) => nombre !== ficha.nombre),
      obtencion: porJuego<ObtencionObjeto>(obtencion, ficha.generacion),
      enLugares: porJuego(cruce.enLugares.get(ficha.slug), ficha.generacion),
      tiendas: porJuego(cruce.tiendas.get(ficha.slug), ficha.generacion),
    }
  })
  objetos.sort((a, b) => a.slug.localeCompare(b.slug))
  const dirObjetos = path.join(dirData, "objetos")
  await mkdir(dirObjetos, { recursive: true })
  for (const objeto of objetos) await escribirAtomico(path.join(dirObjetos, `${objeto.slug}.json`), json(objeto))
  await escribirAtomico(path.join(dirData, "objetos.json"), json(objetos.map(indiceDe)))
  for (const archivo of await readdir(dirObjetos, { withFileTypes: true })) {
    if (archivo.isFile() && archivo.name.endsWith(".json") && !slugs.has(archivo.name.slice(0, -5))) {
      await unlink(path.join(dirObjetos, archivo.name))
    }
  }
  const hechas = tareas.filter(({ id }) => respuestas.get(id)?.ok).length
  const seccionesInforme: [string, string[]][] = [
    ["Recuentos por infobox", recuentosPor(preparadas.map(({ tipo }) => tipo))],
    ["Recuentos por generación", recuentosPor(objetos.map(({ generacion }) => generacion))],
    ["Viñetas", Object.entries(vinetas).map(([tipo, n]) => `${tipo}: ${n}`)],
    ["Páginas sin infobox", sinInfobox],
    ["Redirecciones descartadas", redireccionesDescartadas],
    ["Slugs repetidos", slugsRepetidos],
    ["Claves de alias ambiguas", ambiguas.sort()],
    ["Claves de lugar ambiguas", lugaresAmbiguos],
    ["Líneas desconocidas", desconocidas],
    ["Bloques solapados por juego", solapamientos],
    ["Nombres de lugares sin resolver como objeto", [...cruce.sinResolver]
      .sort(([a, na], [b, nb]) => nb - na || a.localeCompare(b, "es")).map(([nombre, n]) => `${nombre}: ${n}`)],
  ]
  const informe = [
    "# Extracción de objetos", "", `Objetos: ${objetos.length}`,
    `Peticiones a WikiDex: ${cliente.peticiones()}`, `Nombres de objetos pedidos: ${nombresPorResolver.length}`,
    `Tareas de modelo: ${hechas}/${tareas.length}`, "",
    "## Obtención por juego", "", ...tablaObtencion(objetos), "",
    ...seccionesInforme.flatMap(([titulo, lineas]) =>
      [`## ${titulo}`, "", ...(lineas.length ? lineas.map((linea) => `- ${linea}`) : ["Ninguna entrada."]), ""],
    ),
  ].join("\n")
  await escribirAtomico(path.join(dirInforme, "objetos.md"), informe)
  await escribirAtomico(path.join(dirInforme, "muestra-objetos.html"), renderMuestra("objetos",
    objetos.map((objeto) => ({ titulo: objeto.fuente.titulo, datos: objeto })),
  ))
  console.log(`Escrito data/ (${objetos.length} objetos)`)
  console.log(`peticiones a WikiDex: ${cliente.peticiones()}`)
  console.log(`tareas de modelo: ${hechas}/${tareas.length}`)
}
