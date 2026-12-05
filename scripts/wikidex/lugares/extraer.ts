import { mkdir, readdir, readFile, stat, unlink } from "node:fs/promises"
import path from "node:path"
import { JUEGOS_PRINCIPALES, esMarca, genDe } from "../../../data/enJuego"
import type { ClaveJuego } from "../../../data/juegos"
import type { Lugar, LugarIndice, Movimiento, PokemonIndice, PorJuego, Region, TipoLugar } from "../../../data/tipos"
import { crearCliente, normalizarTitulo } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { escribirAtomico, json, limpiar, nombres, normalizar, slug } from "../comun"
import type { Resolver } from "../comun"
import { leerListas } from "../listas"
import type { Entidad } from "../listas"
import { renderMuestra } from "../muestra"
import { plantillas, secciones } from "../wikitext"
import { CATEGORIAS_LUGAR, REGION_JUEGOS, juegosDeRegiones, juegosDeTitulo, juegosMasAntiguos, regionDeCategoria, tipoDeCategoria } from "./comun"
import type { ContextoLugar } from "./comun"
import { leerEncuentros } from "./encuentros"
import { leerEntrenadores } from "./entrenadores"
import { descargarImagenes, rutaPublica } from "./imagenes"
import { INFOBOXES, leerInfobox } from "./infobox"
import { leerObjetos, leerTiendas } from "./objetos"

export interface OpcionesExtraccionLugares {
  cliente?: Cliente
  sinImagenes?: boolean
  refrescar?: string[]
  dirData?: string
  dirInforme?: string
  dirPublic?: string
  listas?: Record<Entidad, string[]>
  categorias?: Record<string, string[]>
  paginas?: Map<string, PaginaCache>
}

const REGIONES = Object.keys(REGION_JUEGOS) as Region[]
const CAMPOS = ["encuentros", "objetos", "tiendas", "entrenadores", "imagen"] as const

async function leerJson<T>(archivo: string): Promise<T> {
  return JSON.parse(await readFile(archivo, "utf8")) as T
}

async function leerCategorias(cliente: Cliente, categorias?: Record<string, string[]>) {
  const lugares = new Map<string, { tipo: TipoLugar; regiones: Set<Region> }>()
  for (const categoria of CATEGORIAS_LUGAR) {
    const tipo = tipoDeCategoria(categoria)
    const region = regionDeCategoria(categoria)
    if (!tipo || !region) continue
    const titulos = categorias ? categorias[categoria] ?? [] : await cliente.miembrosCategoria(categoria)
    for (const titulo of titulos) {
      const clave = normalizarTitulo(titulo)
      const lugar = lugares.get(clave)
      if (lugar) lugar.regiones.add(region)
      else lugares.set(clave, { tipo, regiones: new Set([region]) })
    }
  }
  return lugares
}

function resolverConTituloDoble(buscar: Resolver, descartar?: (texto: string) => boolean): Resolver {
  const resolver = (texto: string) => descartar?.(texto) ? null : buscar(texto)
  return (texto) => {
    if (descartar?.(texto)) return null
    const directo = buscar(texto)
    if (directo !== null) return directo
    const { nombre, hispano } = nombres(texto)
    return hispano === null ? null : resolver(nombre) ?? resolver(hispano)
  }
}

function compactarNombre(normalizado: string): string {
  return normalizado.replace(/[ .-]/g, "")
}

export async function cargarResolutores(dirData: string, avisos: string[]) {
  const pokemon = await leerJson<PokemonIndice[]>(path.join(dirData, "pokemon.json"))
  const nombresPokemon = new Map(pokemon.map((p) => [normalizar(p.nombre), p.slug]))
  const slugsPokemon = new Set(pokemon.map((p) => p.slug))
  const archivosPokemon = await readdir(path.join(dirData, "pokemon"), { withFileTypes: true })
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return []
      throw error
    })
  for (const archivo of archivosPokemon) {
    if (archivo.isFile() && archivo.name.endsWith(".json")) slugsPokemon.add(archivo.name.slice(0, -5))
  }
  const resolverPokemon = resolverConTituloDoble((texto) => {
    let clave = normalizar(texto)
    while (clave) {
      const porNombre = nombresPokemon.get(clave)
      if (porNombre !== undefined) return porNombre
      const candidato = slug(clave)
      if (slugsPokemon.has(candidato)) return candidato
      // Si falla el título completo, cada mitad conserva su turno de búsqueda.
      const corte = clave.lastIndexOf(" ")
      if (corte <= clave.lastIndexOf("/") || clave[corte - 1] === "/") break
      clave = clave.slice(0, corte)
    }
    return null
  }, (texto) => /\b(?:alola|galar|hisui|paldea|gigamax)\b|^mega[ -]/.test(normalizar(texto)))

  const dirMovimientos = path.join(dirData, "movimientos")
  const archivos = (await readdir(dirMovimientos, { withFileTypes: true }))
    .filter((archivo) => archivo.isFile() && archivo.name.endsWith(".json"))
  const movimientos: Movimiento[] = []
  for (const archivo of archivos) movimientos.push(await leerJson<Movimiento>(path.join(dirMovimientos, archivo.name)))
  movimientos.sort((a, b) => a.slug.localeCompare(b.slug))
  const indice = new Map<string, string>()
  const compactos = new Map<string, string | null>()
  for (const mov of movimientos) {
    const { nombre, hispano } = nombres(mov.fuente.titulo)
    const alias = new Set([mov.nombre, mov.nombreActual, mov.nombreHispano, nombre, hispano, ...Object.values(mov.nombrePorGen)]
      .filter((valor): valor is string => typeof valor === "string")
      .map(normalizar)
      .filter(Boolean))
    for (const clave of alias) {
      const anterior = indice.get(clave)
      if (anterior === undefined) indice.set(clave, mov.slug)
      else if (anterior !== mov.slug) avisos.push(`Movimiento «${clave}» ambiguo entre ${anterior} y ${mov.slug}. Se usa ${anterior}`)
      const compacta = compactarNombre(clave)
      if (!compacta) continue
      const previo = compactos.get(compacta)
      if (previo === undefined) compactos.set(compacta, mov.slug)
      else if (previo !== null && previo !== mov.slug) {
        compactos.set(compacta, null)
        avisos.push(`Clave compacta de movimiento «${compacta}» ambigua entre ${previo} y ${mov.slug}. Se omite`)
      }
    }
  }
  const resolverExacto = resolverConTituloDoble((texto) => indice.get(normalizar(texto)) ?? null)
  const resolverCompacto = resolverConTituloDoble((texto) => compactos.get(compactarNombre(normalizar(texto))) ?? null)
  return {
    resolverPokemon,
    resolverMovimiento: (texto: string) => resolverExacto(texto) ?? resolverCompacto(texto),
  }
}

function descripcionDe(wikitexto: string): string {
  // Conserva la misma lectura de la apertura de tablas que leerInfobox.
  const texto = wikitexto.replace(/^([ \t]*)\{\{\{!\}\}/gm, "$1{ {{!}}")
  const inicio = texto.slice(0, secciones(texto)[0]?.inicio)
  const infobox = plantillas(inicio).find((p) => INFOBOXES.includes(normalizar(p.nombre)))
  if (!infobox) return ""
  for (const parrafo of inicio.slice(infobox.fin).split(/\r?\n(?:[ \t]*\r?\n)+/)) {
    const limpio = limpiar(parrafo)
    if (limpio) return limpio
  }
  return ""
}

function porJuego<T>(bloques: ReadonlyMap<ClaveJuego, T>, juegosDelLugar: readonly ClaveJuego[], compactar: boolean): PorJuego<T> {
  const vistos = new Map<string, ClaveJuego>()
  return Object.fromEntries(JUEGOS_PRINCIPALES.map((juego) => {
    if (!juegosDelLugar.includes(juego)) return [juego, { estado: "no_disponible" }]
    const bloque = bloques.get(juego)
    if (bloque === undefined) return [juego, { estado: "sin_datos_en_origen" }]
    if (!compactar) return [juego, bloque]
    const clave = JSON.stringify(bloque)
    const anterior = vistos.get(clave)
    if (anterior) return [juego, { igualQue: anterior }]
    vistos.set(clave, juego)
    return [juego, bloque]
  })) as PorJuego<T>
}

async function imagenesLocales(archivos: readonly string[], dirPublic: string) {
  const rutas = new Map<string, string>()
  const fallos: string[] = []
  for (const archivo of archivos) {
    const ruta = rutaPublica(archivo)
    const entrada = await stat(path.join(dirPublic, ruta)).catch((e: NodeJS.ErrnoException) => {
      if (e.code !== "ENOENT" && e.code !== "ENOTDIR") throw e
    })
    if (entrada?.isFile()) rutas.set(archivo, ruta)
    else fallos.push(`${archivo} (no está en disco)`)
  }
  return { rutas, fallos }
}

function informe(lugares: Lugar[], avisos: string[], movimientosSinResolver: Set<string>, imagenesFallidas: string[],
  paginasQueFaltan: string[], multirregionales: string[], juegosFuera: string[], sinPresencia: string[]): string {
  const porTipo = new Map<TipoLugar, number>()
  for (const lugar of lugares) porTipo.set(lugar.tipo, (porTipo.get(lugar.tipo) ?? 0) + 1)
  const lineas = ["# Localizaciones de WikiDex", "", `Lugares: ${lugares.length}`, "", "## Por tipo", ""]
  for (const [tipo, n] of [...porTipo].sort(([a], [b]) => a.localeCompare(b))) lineas.push(`- ${tipo}: ${n}`)
  lineas.push("", "## Por región", "")
  for (const region of REGIONES) lineas.push(`- ${region}: ${lugares.filter((lugar) => lugar.regiones.includes(region)).length}`)

  for (const campo of CAMPOS) {
    lineas.push("", `## ${campo}`, "", "| Juego | ok | igualQue | no_disponible | sin_datos_en_origen |", "| --- | ---: | ---: | ---: | ---: |")
    for (const juego of JUEGOS_PRINCIPALES) {
      const cuenta = { ok: 0, igualQue: 0, no_disponible: 0, sin_datos_en_origen: 0 }
      for (const lugar of lugares) {
        const valor = lugar[campo][juego]
        if (esMarca(valor)) {
          if (valor.estado !== "sin_estructurar") cuenta[valor.estado]++
        } else if (typeof valor === "object" && "igualQue" in valor) cuenta.igualQue++
        else cuenta.ok++
      }
      lineas.push(`| ${juego} | ${cuenta.ok} | ${cuenta.igualQue} | ${cuenta.no_disponible} | ${cuenta.sin_datos_en_origen} |`)
    }
  }

  const pendientes = new Set(avisos)
  function listar(titulo: string, filas: readonly string[]): void {
    lineas.push("", `## ${titulo} (${filas.length})`, "")
    for (const fila of filas) lineas.push(`- ${fila.replace(/\s*\r?\n\s*/g, " ")}`)
  }
  function listarAvisos(titulo: string, patron: RegExp): void {
    const filas = avisos.filter((aviso) => pendientes.has(aviso) && patron.test(aviso))
    filas.forEach((aviso) => pendientes.delete(aviso))
    listar(titulo, filas)
  }
  listarAvisos("Pokémon sin resolver", /: Pokémon sin resolver /)
  listarAvisos("Entrenadores descartados por Pokémon fuera de Gen I–V", /» descartado por un Pokémon fuera de Gen I–V:/)
  const fallosMovimiento = avisos.filter((aviso) => aviso.includes(": movimiento sin resolver "))
  fallosMovimiento.forEach((aviso) => pendientes.delete(aviso))
  listar(`Movimientos sin resolver (${fallosMovimiento.length} apariciones), nombres distintos`, [...movimientosSinResolver].sort())
  listarAvisos("Bloques asignados a los juegos del lugar por no tener sección que lo diga", /asignad[oa]s? a los juegos del lugar/)
  listarAvisos("Secciones cuyo título no se pudo repartir", /encuentros sin juegos|sin sección que diga el juego/)
  listarAvisos("Cabeceras y abreviaturas desconocidas", /(?:cabecera|abreviatura).*desconocida|campo de imagen descartado/)
  listarAvisos("Filas con columnas descuadradas", /columnas Sí\/No, se esperaban/)
  listar("Juegos explícitos fuera de los juegos del lugar", juegosFuera)
  listar("Lugares sin presencia en Gen I–V según su campo generaciones", sinPresencia)
  listar("Imágenes que fallaron", imagenesFallidas)
  listar("Páginas que faltan", paginasQueFaltan)
  listar("Lugares de varias regiones con imagen sin juego", multirregionales)
  listar("Otros avisos", [...pendientes])
  return lineas.join("\n") + "\n"
}

export async function extraerLugares(op: OpcionesExtraccionLugares = {}): Promise<void> {
  const cliente = op.cliente ?? crearCliente()
  const dirData = op.dirData ?? "data"
  const dirInforme = op.dirInforme ?? "data-report"
  const dirPublic = op.dirPublic ?? "public"
  const listas = op.listas ?? await leerListas()
  const categorias = await leerCategorias(cliente, op.categorias)
  const titulos = [...new Set(listas.lugares.map(normalizarTitulo))].filter((titulo) => categorias.has(titulo))
  const paginas = op.paginas ?? await cliente.obtenerPaginas(titulos, { refrescar: new Set(op.refrescar) })
  const avisos: string[] = []
  const resolutores = await cargarResolutores(dirData, avisos)
  const faltan: string[] = []
  const multirregionales: string[] = []
  const juegosFuera: string[] = []
  const sinPresencia: string[] = []
  const movimientosSinResolver = new Set<string>()
  const archivos = new Set<string>()
  const lugares: Lugar[] = []
  const indice: LugarIndice[] = []
  const archivosPorLugar = new Map<Lugar, { imagenes: Map<ClaveJuego, string>; mapa: string | null; juegosDelLugar: ClaveJuego[] }>()

  for (const titulo of titulos) {
    const pagina = paginas.get(titulo)
    if (!pagina || "falta" in pagina) {
      faltan.push(titulo)
      continue
    }
    const { tipo, regiones: miembros } = categorias.get(titulo)!
    const regiones = REGIONES.filter((region) => miembros.has(region))
    const juegosRegion = juegosDeRegiones(regiones)
    const { wikitext } = pagina
    const datos = leerInfobox(titulo, wikitext, juegosRegion)
    const generaciones = datos.generaciones
    let juegosDelLugar = juegosRegion
    if (generaciones !== null) {
      const recorte = juegosRegion.filter((juego) => generaciones.includes(genDe(juego)))
      if (!generaciones.some((gen) => gen <= 5)) {
        juegosDelLugar = []
        sinPresencia.push(titulo)
      } else if (recorte.length) juegosDelLugar = recorte
      else avisos.push(`${titulo}: las generaciones del infobox (${generaciones.join(", ")}) no coinciden con la región. Se usan los juegos de la región`)
    }
    for (const campo of datos.descartadas) {
      avisos.push(`${titulo}: ${campo === "sin infobox" ? campo : `campo de imagen descartado «${campo}»`}`)
    }
    for (const seccion of secciones(wikitext)) {
      // Con la lista vacía se obtienen claves solo de los nombres explícitos, no de las generaciones.
      const fuera = juegosDeTitulo(seccion.titulo, [])?.filter((juego) => !juegosDelLugar.includes(juego))
      if (fuera?.length) juegosFuera.push(`${titulo}: «${seccion.titulo}» (${fuera.join(", ")})`)
    }

    const ctx: ContextoLugar = { titulo, ...resolutores, juegosDelLugar, avisos }
    const textoBloques = juegosDelLugar.length ? wikitext : ""
    const encuentros = leerEncuentros(textoBloques, ctx)
    const objetos = leerObjetos(textoBloques, ctx)
    const tiendas = leerTiendas(textoBloques, ctx)
    const entrenadores = leerEntrenadores(textoBloques, {
      ...ctx,
      resolverMovimiento: (nombre) => {
        const encontrado = ctx.resolverMovimiento(nombre)
        if (encontrado === null) movimientosSinResolver.add(nombre)
        return encontrado
      },
    })
    for (const bloques of [encuentros, objetos, tiendas, entrenadores]) {
      for (const juego of bloques.keys()) if (!juegosDelLugar.includes(juego)) bloques.delete(juego)
    }

    const imagenes = new Map<ClaveJuego, string>()
    for (const { archivo, juegos } of datos.imagenes) {
      if (juegos === null && regiones.length > 1) multirregionales.push(`${titulo}: ${archivo}`)
      const ediciones = juegos ?? juegosMasAntiguos(juegosDelLugar)
      for (const juego of ediciones) {
        if (!juegosDelLugar.includes(juego)) continue
        if (juegos !== null || !imagenes.has(juego)) imagenes.set(juego, archivo)
      }
    }
    for (const archivo of imagenes.values()) archivos.add(archivo)
    if (datos.mapa) archivos.add(datos.mapa)

    const lugar: Lugar = {
      slug: slug(titulo), titulo, nombre: datos.nombre, nombreHispano: datos.nombreHispano, tipo, regiones,
      descripcion: descripcionDe(wikitext), conexiones: datos.conexiones, mapa: null,
      imagen: porJuego(new Map(), juegosDelLugar, false),
      encuentros: porJuego(encuentros, juegosDelLugar, true), objetos: porJuego(objetos, juegosDelLugar, true),
      tiendas: porJuego(tiendas, juegosDelLugar, true), entrenadores: porJuego(entrenadores, juegosDelLugar, true),
      fuente: { titulo: pagina.titulo, revid: pagina.revid },
    }
    lugares.push(lugar)
    archivosPorLugar.set(lugar, { imagenes, mapa: datos.mapa, juegosDelLugar })
  }

  const escribirInforme = (fallos: string[]) => escribirAtomico(
    path.join(dirInforme, "lugares.md"),
    informe(lugares, avisos, movimientosSinResolver, fallos, faltan, multirregionales, juegosFuera, sinPresencia),
  )
  if (faltan.length) {
    await escribirInforme([])
    throw new Error(`Faltan ${faltan.length} páginas de lugares: ${faltan.slice(0, 10).join(", ")}`)
  }

  const { rutas, fallos } = op.sinImagenes
    ? await imagenesLocales([...archivos], dirPublic)
    : await descargarImagenes(cliente, [...archivos], { dirPublic })
  for (const lugar of lugares) {
    const { imagenes, mapa, juegosDelLugar } = archivosPorLugar.get(lugar)!
    const imagenesEnDisco = new Map<ClaveJuego, string>()
    for (const [juego, archivo] of imagenes) {
      const ruta = rutas.get(archivo)
      if (ruta) imagenesEnDisco.set(juego, ruta)
    }
    lugar.imagen = porJuego(imagenesEnDisco, juegosDelLugar, false)
    lugar.mapa = mapa ? rutas.get(mapa) ?? null : null
    const juegos = juegosDelLugar.filter((juego) => CAMPOS.some((campo) => !esMarca(lugar[campo][juego])))
    indice.push({
      slug: lugar.slug, nombre: lugar.nombre, tipo: lugar.tipo, regiones: lugar.regiones,
      juegos: juegos.length ? juegos : juegosDelLugar, imagen: lugar.imagen,
    })
  }

  const dirLugares = path.join(dirData, "lugares")
  const nombresJson = new Set(lugares.map((lugar) => `${lugar.slug}.json`))
  if (nombresJson.size !== lugares.length) throw new Error("Hay títulos de lugares con el mismo slug")
  await mkdir(dirLugares, { recursive: true })
  for (const lugar of lugares) await escribirAtomico(path.join(dirLugares, `${lugar.slug}.json`), json(lugar))
  await escribirAtomico(path.join(dirData, "lugares.json"), json(indice))
  const sobrantes = await readdir(dirLugares, { withFileTypes: true })
  for (const archivo of sobrantes) {
    if (archivo.isFile() && archivo.name.endsWith(".json") && !nombresJson.has(archivo.name)) {
      await unlink(path.join(dirLugares, archivo.name))
    }
  }
  const filas = lugares.map((lugar) => ({ titulo: lugar.fuente.titulo, datos: lugar }))
  await escribirInforme(fallos)
  await escribirAtomico(path.join(dirInforme, "muestra-lugares.html"), renderMuestra("lugares", filas))
  console.log(`Escrito data/ (${lugares.length} lugares, ${new Set(rutas.values()).size} imágenes)`)
  console.log(`peticiones a WikiDex: ${cliente.peticiones()}`)
}
