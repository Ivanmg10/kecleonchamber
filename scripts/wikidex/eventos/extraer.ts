import path from "node:path"
import { JUEGOS } from "../../../data/juegos"
import type { Evento, Fuente, PokemonDeEvento } from "../../../data/tipos"
import { crearCliente, normalizarTitulo } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { escribirAtomico, json, normalizar, slug } from "../comun"
import { EVENTOS, leerListas } from "../listas"
import type { Entidad } from "../listas"
import { ejecutarLlm } from "../llm"
import { cargarResolutores } from "../lugares/extraer"
import { renderMuestra } from "../muestra"
import { enlaces } from "../wikitext"
import { leerFichas, leerLista } from "./leer"
import type { EventoCrudo, FichaCruda } from "./leer"
import { INSTRUCCIONES_EVENTO, tareaDe } from "./respuestas"
import type { EntradaEvento } from "./respuestas"

export interface OpcionesExtraccionEventos {
  cliente?: Cliente
  sinModelos?: boolean
  refrescar?: string[]
  dirData?: string
  dirInforme?: string
  ejecutarModelo?: (modelo: string, prompt: string) => Promise<string>
  listas?: Record<Entidad, string[]>
  paginas?: Map<string, PaginaCache>
}

const GENERACIONES = [3, 4, 5] as const
const ORIGENES = ["ficha", "pagina", "modelo"] as const
type Resolutores = Awaited<ReturnType<typeof cargarResolutores>>

function fuenteDe({ titulo, revid }: Extract<PaginaCache, { wikitext: string }>): Fuente {
  return { titulo, revid }
}

function entradaDe(evento: EventoCrudo, { resolverPokemon, resolverMovimiento }: Resolutores, objetos: Set<string>): EntradaEvento {
  const destinos = [...new Set(enlaces(evento.descripcionCruda).map(({ destino }) => destino))]
  return {
    nombre: evento.nombre,
    descripcion: evento.descripcion,
    candidatos: {
      pokemon: destinos.filter((destino) => resolverPokemon(destino) !== null),
      movimientos: destinos.filter((destino) => resolverMovimiento(destino) !== null),
      objetos: destinos.filter((destino) => objetos.has(normalizar(destino))),
    },
  }
}

function resolverFicha(
  ficha: FichaCruda,
  origen: PokemonDeEvento["origen"],
  evento: EventoCrudo,
  { resolverPokemon, resolverMovimiento }: Resolutores,
  faltanPokemon: Set<string>,
  faltanMovimientos: Set<string>,
): PokemonDeEvento {
  const slugPokemon = resolverPokemon(ficha.nombre)
  if (slugPokemon === null) faltanPokemon.add(`${ficha.nombre} · ${evento.nombre}`)
  const movimientos = ficha.movimientos.map((nombre) => {
    const slug = resolverMovimiento(nombre)
    if (slug === null) faltanMovimientos.add(`${nombre} · ${evento.nombre}`)
    return { slug, nombre }
  })
  return { ...ficha, slug: slugPokemon, movimientos, origen }
}

function seccion(titulo: string, filas: Iterable<string>): string[] {
  const contenido = [...filas]
  return [`## ${titulo} (${contenido.length})`, "", ...(contenido.length ? contenido.map((fila) => `- ${fila}`) : ["Ninguno."]), ""]
}

export async function extraerEventos(op: OpcionesExtraccionEventos = {}): Promise<void> {
  const dirData = op.dirData ?? "data"
  const dirInforme = op.dirInforme ?? "data-report"
  const cliente = op.cliente ?? crearCliente()
  const refrescar = new Set(op.refrescar)
  const avisos: string[] = []
  const faltanPaginas: string[] = []
  const paginasSinFichas: string[] = []
  const faltanPokemon = new Set<string>()
  const faltanMovimientos = new Set<string>()

  const paginasListas = op.paginas ?? await cliente.obtenerPaginas([...EVENTOS], { refrescar })
  const filas = EVENTOS.flatMap((titulo, i) => {
    const pagina = paginasListas.get(normalizarTitulo(titulo))
    if (!pagina || "falta" in pagina) throw new Error(`Falta la lista de eventos «${titulo}»`)
    return leerLista(pagina.wikitext, GENERACIONES[i], avisos).map((evento) => ({ evento, fuente: fuenteDe(pagina) }))
  })

  const titulosDedicados = [...new Set(filas.flatMap(({ evento }) => evento.paginaDedicada ? [evento.paginaDedicada] : []))]
  const paginas = op.paginas ?? await cliente.obtenerPaginas(titulosDedicados, { refrescar })
  const dedicadas = new Map<string, { pagina: Extract<PaginaCache, { wikitext: string }>; tieneFichas: boolean }>()
  for (const titulo of titulosDedicados) {
    const pagina = paginas.get(normalizarTitulo(titulo))
    if (!pagina || "falta" in pagina) {
      faltanPaginas.push(titulo)
      continue
    }
    // leerFichas elimina las referencias antes del parseo.
    const tieneFichas = leerFichas(pagina.wikitext, "").length > 0
    if (!tieneFichas) paginasSinFichas.push(titulo)
    dedicadas.set(titulo, { pagina, tieneFichas })
  }

  const resolutores = await cargarResolutores(dirData, avisos)
  const listas = op.listas ?? await leerListas()
  const objetos = new Set(listas.objetos.flatMap((titulo) => [titulo, ...titulo.split("/")]).map(normalizar))
  const tareas = new Map<string, ReturnType<typeof tareaDe>>()
  const primera = filas.map(({ evento, fuente }) => {
    const dedicada = evento.paginaDedicada === null ? undefined : dedicadas.get(evento.paginaDedicada)
    const fuentePagina = dedicada ? fuenteDe(dedicada.pagina) : null
    const fichas = evento.fichas.length > 0 ? evento.fichas
      : dedicada?.tieneFichas ? leerFichas(dedicada.pagina.wikitext, evento.nombre) : []
    if (fichas.length > 0) {
      return { evento, fuente, fuentePagina, fichas, origen: evento.fichas.length ? "ficha" : "pagina" } as const
    }
    const tarea = tareaDe(entradaDe(evento, resolutores, objetos))
    tareas.set(tarea.id, tarea)
    return { evento, fuente, fuentePagina, tarea: tarea.id } as const
  })
  const respuestas = op.sinModelos ? undefined : await ejecutarLlm(INSTRUCCIONES_EVENTO, [...tareas.values()], {
    ejecutar: op.ejecutarModelo,
    // Las respuestas simuladas solo se guardan en el directorio de prueba.
    dirCache: op.ejecutarModelo ? dirInforme : undefined,
  })

  const usados = new Map<string, number>()
  const eventos: Evento[] = primera.map((fila) => {
    const { evento, fuente, fuentePagina } = fila
    const { gen, nombre, año, juegos, fechas, descripcion, paginaDedicada } = evento
    const baseId = `${slug(nombre)}-g${gen}`
    const repeticion = (usados.get(baseId) ?? 0) + 1
    usados.set(baseId, repeticion)
    const id = repeticion === 1 ? baseId : `${baseId}-${repeticion}`
    const resolver = (ficha: FichaCruda, origen: PokemonDeEvento["origen"]) =>
      resolverFicha(ficha, origen, evento, resolutores, faltanPokemon, faltanMovimientos)
    let pokemon: Evento["pokemon"]
    if ("fichas" in fila && fila.fichas) {
      pokemon = fila.fichas.map((ficha) => resolver(ficha, fila.origen))
    } else {
      const respuesta = respuestas?.get(fila.tarea)
      pokemon = respuesta?.ok
        ? respuesta.valor.map((p) => resolver({ ...p, regiones: [], nivelTexto: String(p.nivel ?? "") }, "modelo"))
        : { estado: "sin_estructurar", texto: descripcion }
    }
    return {
      id, gen, nombre, año, juegos: juegos ?? { estado: "sin_datos_en_origen" }, fechas, descripcion,
      pokemon, paginaDedicada, fuente, fuentePagina,
    }
  })

  const fichas = eventos.flatMap(({ pokemon }) => Array.isArray(pokemon) ? pokemon : [])
  const esJuegoOmitido = (aviso: string) => /: (?:Channel|Box) =/i.test(aviso)
  const fueraDeCatalogo = [
    ...avisos.filter(esJuegoOmitido),
    ...eventos.flatMap(({ nombre, juegos }) => Array.isArray(juegos)
      ? juegos.filter((juego) => !JUEGOS.some(({ clave }) => clave === juego)).map((juego) => `${juego} · ${nombre}`)
      : []),
  ]
  const informe = [
    "# Eventos",
    "",
    `- Eventos: ${eventos.length}`,
    ...GENERACIONES.map((gen) => `- Gen ${gen}: ${eventos.filter((evento) => evento.gen === gen).length} eventos`),
    ...ORIGENES.map((origen) => `- Fichas con origen ${origen}: ${fichas.filter((ficha) => ficha.origen === origen).length}`),
    `- Eventos sin_estructurar: ${eventos.filter(({ pokemon }) => !Array.isArray(pokemon)).length}`,
    "",
    ...seccion("Eventos sin juego", eventos.filter(({ juegos }) => !Array.isArray(juegos)).map(({ nombre, id }) => `${nombre} · ${id}`)),
    ...seccion("Juegos fuera del catálogo", fueraDeCatalogo),
    ...seccion("Parámetros raros y otros avisos", avisos.filter((aviso) => !esJuegoOmitido(aviso))),
    ...seccion("Páginas dedicadas sin fichas", paginasSinFichas),
    ...seccion("Páginas dedicadas que faltan", faltanPaginas),
    ...seccion("Pokémon sin resolver", faltanPokemon),
    ...seccion("Movimientos sin resolver", faltanMovimientos),
  ].join("\n")

  await escribirAtomico(path.join(dirInforme, "eventos.md"), informe)
  await escribirAtomico(path.join(dirInforme, "muestra-eventos.html"),
    renderMuestra("eventos", eventos.map((evento) => ({ titulo: evento.fuente.titulo, datos: evento }))))
  await escribirAtomico(path.join(dirData, "eventos.json"), json(eventos))
  const hechas = [...(respuestas?.values() ?? [])].filter(({ ok }) => ok).length
  console.log(`Escrito data/ (${eventos.length} eventos)`)
  console.log(`peticiones a WikiDex: ${cliente.peticiones()}`)
  console.log(`tareas de modelo: ${hechas}/${tareas.size}`)
}
