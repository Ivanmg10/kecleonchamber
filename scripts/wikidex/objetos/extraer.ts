import { mkdir, readdir, readFile, unlink } from "node:fs/promises"
import path from "node:path"
import { enJuego, esMarca, genDe } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import type { Bolsillo, Gen, Lugar, LugarIndice, Marca, MtJson, Objeto, ObjetoIndice, ObtencionObjeto, PorJuego } from "../../../data/tipos"
import { crearCliente, titulosFinales } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { compactarPorJuego, escribirAtomico, json, limpiar, normalizar, sinPlantillas } from "../comun"
import { quitarMarca } from "../ediciones"
import type { Entidad } from "../listas"
import { mapaLugares } from "../lugares/comun"
import { ejecutarLlm } from "../llm"
import type { ResultadoLlm, TareaLlm } from "../llm"
import { renderMuestra } from "../muestra"
import type { PokeApi } from "../pokemon/pokeapi"
import { enlaces } from "../wikitext"
import { resolverObjeto } from "./alias"
import { cargarAliasObjetos } from "./catalogo"
import { cruzarLugares } from "./cruce"
import { leerMt } from "./ficha"
import { bloquesObtencion, edicionesDeVineta, viaPorCodigo } from "./obtencion"
import type { Bloque } from "./obtencion"
import { INSTRUCCIONES_OBTENCION, idDe, validarBloque } from "./respuestas"
import type { EntradaBloque, RespuestaVineta } from "./respuestas"

export interface OpcionesExtraccionObjetos {
  dirCsv?: string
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
    const candidatos = [...new Set(enlaces(sinPlantillas(vineta)).map(({ destino }) => destino))]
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
  return compactarPorJuego<T>(JUEGOS.map(({ clave }) => [
    clave, valores?.get(clave) ?? { estado: genDe(clave) < generacion ? "no_disponible" : "sin_datos_en_origen" },
  ]))
}

const BOLSILLOS: readonly Bolsillo[] = ["objetos", "medicinas", "balls", "mt", "bayas", "cartas", "batalla", "clave"]
const BAYAS_SIN_SPRITE = new Set("antiparabaya antiquembaya baya baya-dorada baya-hielo baya-menta baya-milagro baya-misterio bayamarga bayantidoto drash eggant ginema kuo niniku nutpea pumkin strib topo touga yago".split(" "))
const AROMAS = new Set(["aroma-alegria", "aroma-emocion", "aroma-energia"])

export function clasificarBolsillo({ tablas }: PokeApi) {
  const categorias = new Map(tablas.item_categories.map((c) => [c.id, BOLSILLOS[Number(c.pocket_id) - 1]]))
  const porSprite = new Map(tablas.items.map((f) => [f.identifier, categorias.get(f.category_id)]))
  return ({ mt, categoria, sprite, slug }: Pick<Objeto, "mt" | "categoria" | "sprite" | "slug">): Bolsillo => {
    if (mt || /^(?:MT|MO|MT\/MO)$/i.test(categoria ?? "")) return "mt"
    return porSprite.get(sprite ?? "") ?? (BAYAS_SIN_SPRITE.has(slug) ? "bayas" : AROMAS.has(slug) ? "objetos" : "clave")
  }
}

function indiceDe(objeto: Objeto, bolsillo: Bolsillo): ObjetoIndice {
  const { slug, nombre, categoria, sprite, generacion, mt, obtencion, enLugares, tiendas } = objeto
  const juegos = JUEGOS.map(({ clave }) => clave).filter((juego) => {
    const valor = enJuego(obtencion, juego)
    return !esMarca(valor) || valor.estado === "sin_estructurar"
      || !esMarca(enJuego(enLugares, juego)) || !esMarca(enJuego(tiendas, juego))
  })
  return { slug, nombre, categoria, sprite, generacion, mt: mt?.codigo ?? null, bolsillo, juegos }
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
  const [mtJson, indiceLugares] = await Promise.all([
    leerJson<MtJson>(path.join(dirData, "mt.json")),
    leerJson<LugarIndice[]>(path.join(dirData, "lugares.json")),
  ])
  const lugares = await Promise.all(indiceLugares.map(({ slug }) => leerJson<Lugar>(path.join(dirData, "lugares", slug + ".json"))))
  const nombresLugares = nombresDeFilas(lugares)
  const {
    alias, ambiguas, preparadas, textos, nombresPorResolver, slugs, slugsRepetidos, sinInfobox, redireccionesDescartadas, api,
  } = await cargarAliasObjetos(cliente, nombresLugares, op)
  const obtencionPorTexto = new Map(textos.map((texto) => [texto, bloquesObtencion(texto)]))
  const directos = mapaLugares(lugares, new Map()).mapa
  const enlacesPorResolver = [...new Set([...obtencionPorTexto.values()].flatMap(({ bloques }) =>
    bloques.flatMap(({ vinetas }) => vinetas.flatMap((vineta) => enlaces(sinPlantillas(vineta)).map(({ destino }) => destino))),
  ))].filter((destino) => destino && !directos.has(normalizar(destino)))
  const paginasEnlaces = await cliente.obtenerPaginas(enlacesPorResolver)
  const { mapa: mapaDeLugares, ambiguas: lugaresAmbiguos } = mapaLugares(lugares, titulosFinales(paginasEnlaces, enlacesPorResolver))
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
  const preparacion = preparadas.map(({ ficha, pagina, infobox }) => {
    const obtencion = obtencionPorTexto.get(pagina.wikitext)!
    const fuente = { titulo: pagina.titulo, revid: pagina.revid }
    const mt = infobox.tipo === "mt" || infobox.tipo === "mo" ? leerMt(pagina.titulo, infobox.campos, mtJson) : null
    desconocidas.push(...obtencion.desconocidas.map((linea) => `${ficha.titulo}: ${linea}`))
    const bloques = obtencion.bloques.map((bloque) => prepararBloque(ficha.titulo, bloque, mapaDeLugares))
    for (const { id, entrada } of bloques) {
      if (id !== null) tareas.push({ id, entrada: { id, ...entrada }, validar: validarBloque(entrada) })
    }
    return { ficha, fuente, mt, bloques, notas: obtencion.sinJuego.map(limpiar) }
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
        edicionesDeVineta(vineta, bloque.juegos, (restriccion) => {
          desconocidas.push(`${ficha.titulo}: «${limpiar(vineta)}» · se ignora «${restriccion}» porque no coincide con los juegos del bloque`)
        }),
      )
      for (const juego of bloque.juegos) {
        let valorDelJuego = valor
        if (!sinEstructurar) {
          const vias = valor.vias.flatMap((via, i) => {
            if (!ediciones[i].ediciones.includes(juego)) return []
            const { marca } = ediciones[i]
            if (marca === null) return [via]
            return [{
              ...via,
              texto: quitarMarca(via.texto, marca),
              condicion: via.condicion === null ? null : quitarMarca(via.condicion, marca),
            }]
          })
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
  const bolsilloDe = clasificarBolsillo(api)
  await escribirAtomico(path.join(dirData, "objetos.json"), json(objetos.map((objeto) => indiceDe(objeto, bolsilloDe(objeto)))))
  for (const archivo of await readdir(dirObjetos, { withFileTypes: true })) {
    if (archivo.isFile() && archivo.name.endsWith(".json") && !slugs.has(archivo.name.slice(0, -5))) {
      await unlink(path.join(dirObjetos, archivo.name))
    }
  }
  const hechas = tareas.filter(({ id }) => respuestas.get(id)?.ok).length
  const seccionesInforme: [string, string[]][] = [
    ["Recuentos por infobox", recuentosPor(preparadas.map(({ infobox }) => infobox.tipo))],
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
