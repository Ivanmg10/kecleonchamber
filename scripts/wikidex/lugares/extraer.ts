import { mkdir, readdir, readFile, stat, unlink } from "node:fs/promises"
import path from "node:path"
import { JUEGOS_PRINCIPALES, esMarca, genDe } from "../../../data/enJuego"
import type { ClaveJuego } from "../../../data/juegos"
import type { Lugar, LugarIndice, MapaLugar, Movimiento, ObjetoEnLugar, PlantaMapa, PokemonIndice, PorJuego, Region, Tienda, TipoLugar } from "../../../data/tipos"
import { crearCliente, normalizarTitulo } from "../client"
import type { Cliente, InfoArchivo, PaginaCache } from "../client"
import { escribirAtomico, json, limpiar, nombres, normalizar, slug } from "../comun"
import type { Resolver } from "../comun"
import { leerListas } from "../listas"
import type { Entidad } from "../listas"
import { renderMuestra } from "../muestra"
import { resolverObjeto } from "../objetos/alias"
import { cargarAliasObjetos } from "../objetos/catalogo"
import { cargarPokeApi, spriteObjeto } from "../pokemon/pokeapi"
import { enlaces, plantillas, plantillasLlamadas, secciones } from "../wikitext"
import { CATEGORIAS_LUGAR, JUEGOS_AURA, REGION_JUEGOS, juegosDeRegiones, juegosDeTitulo, juegosMasAntiguos, regionDeCategoria, tipoDeCategoria } from "./comun"
import type { ContextoLugar } from "./comun"
import { leerEncuentros } from "./encuentros"
import { MOVIMIENTOS_OSCUROS, entrenadoresDeAura, juegoDeGenEntr, leerEntrenadores, oscurosDistintos } from "./entrenadores"
import { descargarImagenes, rutasPublicas } from "./imagenes"
import { INFOBOXES, generacionesDeEncabezados, leerInfobox, tipoDeInfobox, type DatosInfobox } from "./infobox"
import { casarConLugar, inventarioMapas, juegoMasCercano, juegosDeArchivo, nombresDeLugar, ordenarPlantas, plantaDeArchivo, type ArchivoMapa } from "./mapas"
import revisados from "./mapas-revisados.json"
import { leerObjetos, leerTiendas } from "./objetos"
import { completarPescaSafari, TITULO_SAFARI_JOHTO } from "./safari-johto"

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
  aliasObjetos?: Map<string, string>
  spriteObjeto?: (nombre: string) => string | null
}

const REGIONES = Object.keys(REGION_JUEGOS) as Region[]
const CAMPOS = ["encuentros", "objetos", "tiendas", "entrenadores", "imagen"] as const
const CATEGORIA_AURA = "Lugares de Aura"
const CORRECCIONES = new Map(Object.entries(revisados.juegos) as [string, ClaveJuego[]][])
const SIN_MAPA = new Set(revisados.sinMapa)

type DestinoMapa = ClaveJuego | "generico"
type ArchivoPlanta = { archivo: string; planta: string | null }
interface ArchivosLugar {
  infobox: DatosInfobox["imagenes"]
  imagenes: Map<ClaveJuego, string>
  imagenesZona: Map<string, string>
  mapa: string | null
  juegosDelLugar: ClaveJuego[]
  mapas: Map<DestinoMapa, { revisado: boolean; plantas: ArchivoPlanta[] }>
}

interface RevisionLugares {
  sinJuegos: string[]
  sinConfirmar: string[]
  ambiguos: string[]
  sinCasar: number
}

interface PaginaAura {
  titulo: string
  juegos: ClaveJuego[]
  sinJuego: boolean
  seccionOscuros: boolean
  equipos: number
  pokemonEp: number
}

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
  const aura = categorias ? categorias[CATEGORIA_AURA] ?? [] : await cliente.miembrosCategoria(CATEGORIA_AURA)
  for (const titulo of aura) lugares.set(normalizarTitulo(titulo), { tipo: "otro", regiones: new Set(["aura"]) })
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
  const nombresPokemon = new Map<string, PokemonIndice>()
  for (const p of pokemon) {
    const clave = normalizar(p.nombre)
    const anterior = nombresPokemon.get(clave)
    if (!anterior || (p.slug === p.especie && anterior.slug !== anterior.especie)) nombresPokemon.set(clave, p)
  }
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
      if (porNombre !== undefined) return porNombre.slug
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
  const niveles = [false, true].map((hispanos) => {
    const indice = new Map<string, string>()
    const compactos = new Map<string, string | null>()
    for (const mov of movimientos) {
      const { nombre, hispano } = nombres(mov.fuente.titulo)
      const valores = hispanos ? [mov.nombreHispano, hispano]
        : [mov.nombre, mov.nombreActual, nombre, ...Object.values(mov.nombrePorGen)]
      const alias = new Set(valores.filter((valor): valor is string => typeof valor === "string").map(normalizar).filter(Boolean))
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
    return { indice, compactos }
  })
  const [principal, hispano] = niveles
  const exacto = (indice: Map<string, string>) => resolverConTituloDoble((texto) => indice.get(normalizar(texto)) ?? null)
  const compacto = (compactos: Map<string, string | null>, previos?: Map<string, string | null>) => resolverConTituloDoble((texto) => {
    const clave = compactarNombre(normalizar(texto))
    return previos?.has(clave) ? null : compactos.get(clave) ?? null
  })
  const resolverPrincipal = exacto(principal.indice)
  const resolverPrincipalCompacto = compacto(principal.compactos)
  const resolverHispano = exacto(hispano.indice)
  const resolverHispanoCompacto = compacto(hispano.compactos, principal.compactos)
  return {
    resolverPokemon,
    resolverMovimiento: (texto: string) => resolverPrincipal(texto) ?? resolverPrincipalCompacto(texto)
      ?? resolverHispano(texto) ?? resolverHispanoCompacto(texto),
  }
}

function descripcionDe(wikitexto: string): string {
  // Conserva la misma lectura de la apertura de tablas que leerInfobox.
  const texto = wikitexto.replace(/^([ \t]*)\{\{\{!\}\}/gm, "$1{ {{!}}")
  const inicio = texto.slice(0, secciones(texto)[0]?.inicio)
  const infobox = plantillas(inicio).find((p) => INFOBOXES.some((tipo) => tipo === normalizar(p.nombre)))
  if (!infobox) return ""
  for (const parrafo of inicio.slice(infobox.fin).split(/\r?\n(?:[ \t]*\r?\n)+/)) {
    const limpio = limpiar(parrafo)
    if (limpio) return limpio
  }
  return ""
}

function porJuego<T>(bloques: ReadonlyMap<ClaveJuego, T>, juegosDelLugar: readonly ClaveJuego[], aura: boolean, compactar: boolean): PorJuego<T> {
  const vistos = new Map<string, ClaveJuego>()
  const claves = aura ? [...JUEGOS_PRINCIPALES, ...JUEGOS_AURA] : JUEGOS_PRINCIPALES
  return Object.fromEntries(claves.map((juego) => {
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

function leerPaginaAura(titulo: string, wikitext: string): PaginaAura {
  const apartados = secciones(wikitext)
  const encontrados = new Set(apartados.flatMap((seccion) => juegosDeTitulo(seccion.titulo, JUEGOS_AURA) ?? []))
  const introduccion = wikitext.slice(0, apartados.find(({ nivel }) => nivel === 2)?.inicio)
  for (const { destino } of enlaces(introduccion)) {
    for (const juego of juegosDeTitulo(destino, JUEGOS_AURA) ?? []) encontrados.add(juego)
  }
  for (const { nombrados } of plantillasLlamadas(wikitext, "TE/Entrenador")) {
    const juego = juegoDeGenEntr(nombrados.GenEntr ?? "")
    if (juego) encontrados.add(juego)
  }
  const juegos = JUEGOS_AURA.filter((juego) => encontrados.has(juego))
  return {
    titulo, juegos: juegos.length ? juegos : [...JUEGOS_AURA], sinJuego: juegos.length === 0,
    seccionOscuros: apartados.some((seccion) => normalizar(limpiar(seccion.titulo)) === "pokemon oscuros"),
    equipos: plantillasLlamadas(wikitext, "Equipo").length,
    pokemonEp: plantillasLlamadas(wikitext, "Pokémon EP").length,
  }
}

const EXTERIORES = new Set<TipoLugar>(["ciudad", "pueblo", "ruta"])
const PRIORIDAD = { nombre: 4, capturas: 3, "region-gen": 2, region: 1 }

function admiteMapas(lugar: Lugar) {
  return lugar.tipo !== "edificio" && !SIN_MAPA.has(lugar.slug) && !lugar.regiones.includes("aura")
}

function elegirPlantas(lugar: Lugar, datos: ArchivosLugar, candidatos: ArchivoMapa[]) {
  const nombres = nombresDeLugar(lugar.titulo)
  type Candidato = ArchivoPlanta & { prioridad: number; area: number }
  const mejores = new Map<DestinoMapa, Map<string | null, Candidato>>()
  const revisadosDelLugar = new Set(revisados.mapas.filter(m => m.slug === lugar.slug).flatMap(m => m.archivos.map(a => a.archivo)))
  for (const { archivo, categorias, ancho, alto } of candidatos) {
    if (revisadosDelLugar.has(archivo)) continue
    // La ficha de una ciudad también enseña su gimnasio, pero ese mapa es del gimnasio.
    if (lugar.tipo !== "gimnasio" && categorias.some(c => c.startsWith("Mapas de gimnasios"))) continue
    const pista = juegosDeArchivo(archivo, categorias)
    if (!pista) continue
    const leida = plantaDeArchivo(archivo, nombres)
    // En un exterior, «Ciudad Loza 2» es otra versión del mapa, no una planta.
    const planta = leida && /^\d+$/.test(leida) && EXTERIORES.has(lugar.tipo) ? null : leida
    const prioridad = PRIORIDAD[pista.senal]
    const area = ancho * alto
    const destinos: DestinoMapa[] = pista.senal === "region" ? ["generico"] : pista.juegos
    for (const destino of destinos) {
      if (destino !== "generico" && !datos.juegosDelLugar.includes(destino)) continue
      const plantas = mejores.get(destino) ?? new Map<string | null, Candidato>()
      const actual = plantas.get(planta)
      if (!actual || prioridad > actual.prioridad || (prioridad === actual.prioridad && area > actual.area)) {
        plantas.set(planta, { archivo, planta, prioridad, area })
      }
      mejores.set(destino, plantas)
    }
  }
  for (const [destino, plantas] of mejores) {
    datos.mapas.set(destino, { revisado: false, plantas: [...plantas.values()] })
  }
  for (const entrada of revisados.mapas) {
    if (entrada.slug !== lugar.slug) continue
    const plantas = entrada.archivos.map(({ archivo, planta }: { archivo: string; planta?: string | null }) => ({
      archivo, planta: planta === undefined ? plantaDeArchivo(archivo, nombres) : planta,
    }))
    const destinos = entrada.juegos ? datos.juegosDelLugar.filter(j => entrada.juegos.includes(j)) : ["generico" as const]
    for (const destino of destinos) datos.mapas.set(destino, { revisado: true, plantas })
  }
}

async function prepararImagenes(cliente: Cliente, porLugar: Map<Lugar, ArchivosLugar>, archivos: Set<string>, revision: RevisionLugares) {
  const lugares = [...porLugar.keys()]
  const info = new Map<string, InfoArchivo>()
  const porSlug = new Map<string, ArchivoMapa[]>()
  if (lugares.some(l => !l.regiones.includes("aura"))) {
    if (!cliente.archivosDeCategoria || !cliente.infoArchivos) throw new Error("El cliente no admite consultas de archivos")
    for (const mapa of await inventarioMapas(cliente)) {
      info.set(mapa.archivo, mapa)
      const destino = casarConLugar(mapa.archivo, mapa, lugares)
      if (destino === "ambiguo") revision.ambiguos.push(mapa.archivo)
      else if (!destino) revision.sinCasar++
      else {
        const mapas = porSlug.get(destino.slug) ?? []
        mapas.push(mapa)
        porSlug.set(destino.slug, mapas)
      }
    }
    const manuales = new Set(revisados.mapas.flatMap(m => m.archivos.map(a => a.archivo)))
    const pendientes = new Set(manuales)
    for (const { infobox } of porLugar.values()) {
      for (const { archivo, juegos } of infobox) if (!juegos) pendientes.add(archivo)
    }
    for (const archivo of info.keys()) pendientes.delete(archivo)
    for (const [archivo, datos] of await cliente.infoArchivos([...pendientes])) info.set(archivo, datos)
    for (const archivo of manuales) {
      if (!info.has(archivo)) throw new Error(`mapas-revisados.json: no existe en WikiDex: ${archivo}`)
    }
  }

  for (const [lugar, datos] of porLugar) {
    const { imagenes, juegosDelLugar } = datos
    for (const { archivo, juegos } of datos.infobox) {
      const ediciones = juegos ?? juegosDeArchivo(archivo, info.get(archivo)?.categorias ?? [])?.juegos
        ?? juegosMasAntiguos(juegosDelLugar)
      for (const juego of ediciones) {
        if (!juegosDelLugar.includes(juego)) continue
        if (juegos !== null || !imagenes.has(juego)) imagenes.set(juego, archivo)
      }
    }
    for (const archivo of imagenes.values()) archivos.add(archivo)
    if (!admiteMapas(lugar)) continue
    elegirPlantas(lugar, datos, porSlug.get(lugar.slug) ?? [])
    for (const { plantas } of datos.mapas.values()) {
      for (const { archivo } of plantas) archivos.add(archivo)
    }
  }
}

function aplicarMapas(lugar: Lugar, juegos: ClaveJuego[], datos: ArchivosLugar, rutas: Map<string, string>,
  imagenesEnDisco: Map<ClaveJuego, string>) {
  const disponibles = new Map<DestinoMapa, PlantaMapa[]>()
  for (const [destino, opcion] of datos.mapas) {
    const plantas = opcion.plantas.flatMap(({ archivo, planta }) => {
      const ruta = rutas.get(archivo)
      return ruta ? [{ ruta, planta }] : []
    })
    if (plantas.length) disponibles.set(destino, opcion.revisado ? plantas : ordenarPlantas(plantas))
  }
  // Solo cuentan los juegos ya presentes. Un respaldo nunca es fuente de otro.
  const conMapa = juegos.filter(j => disponibles.has(j))
  const conImagen = juegos.filter(j => imagenesEnDisco.has(j))
  const generico = disponibles.get("generico")
  for (const juego of juegos) {
    const propio = disponibles.get(juego)
    let mapa: MapaLugar | undefined
    if (propio) mapa = { origen: "juego", juego, plantas: propio }
    else if (generico) mapa = { origen: "generico", juego, plantas: generico }
    else {
      const otro = juegoMasCercano(juego, conMapa)
      if (otro) mapa = { origen: "otro_juego", juego: otro, plantas: disponibles.get(otro)! }
    }
    if (mapa) {
      lugar.mapas ??= {}
      lugar.mapas[juego] = mapa
      lugar.imagen[juego] = mapa.plantas[0].ruta
    } else if (esMarca(lugar.imagen[juego])) {
      const otro = juegoMasCercano(juego, conImagen)
      if (otro) lugar.imagen[juego] = imagenesEnDisco.get(otro)!
    }
  }
}

async function imagenesLocales(archivos: readonly string[], dirPublic: string) {
  const rutas = new Map<string, string>()
  const fallos: string[] = []
  const publicas = rutasPublicas(archivos)
  for (const archivo of archivos) {
    const ruta = publicas.get(archivo)!
    const entrada = await stat(path.join(dirPublic, ruta)).catch((e: NodeJS.ErrnoException) => {
      if (e.code !== "ENOENT" && e.code !== "ENOTDIR") throw e
    })
    if (entrada?.isFile()) rutas.set(archivo, ruta)
    else fallos.push(`${archivo} (no está en disco)`)
  }
  return { rutas, fallos }
}

function informeMapas(lugares: Lugar[], indice: LugarIndice[], revision: RevisionLugares): string[] {
  const lineas = ["", "## Mapas", ""]
  const cuenta = () => ({ juego: 0, generico: 0, otro_juego: 0, imagen: 0, nada: 0 })
  const porJuego = new Map(JUEGOS_PRINCIPALES.map(j => [j, cuenta()]))
  const porTipo = new Map<TipoLugar, ReturnType<typeof cuenta>>()
  const sinMapa = new Map<ClaveJuego, string[]>()
  for (const [i, { tipo, titulo, slug, juegos }] of indice.entries()) {
    if (tipo === "edificio") continue
    for (const juego of juegos) {
      const total = porJuego.get(juego)
      if (!total) continue
      const lugar = lugares[i]
      const mapa = lugar.mapas?.[juego]
      const clave = mapa?.origen ?? (typeof lugar.imagen[juego] === "string" ? "imagen" : "nada")
      total[clave]++
      const delTipo = porTipo.get(tipo) ?? cuenta()
      delTipo[clave]++
      porTipo.set(tipo, delTipo)
      if (!mapa && !SIN_MAPA.has(slug)) {
        const filas = sinMapa.get(juego) ?? []
        filas.push(`${titulo} (${slug})`)
        sinMapa.set(juego, filas)
      }
    }
  }
  function tabla(nombre: string, filas: Map<string, ReturnType<typeof cuenta>>) {
    lineas.push(`### Por ${nombre.toLowerCase()}`, "",
      `| ${nombre} | juego | genérico | otro juego | imagen que no es mapa | nada |`, "| --- | ---: | ---: | ---: | ---: | ---: |")
    for (const [fila, n] of filas) lineas.push(`| ${fila} | ${n.juego} | ${n.generico} | ${n.otro_juego} | ${n.imagen} | ${n.nada} |`)
    lineas.push("")
  }
  tabla("Juego", porJuego)
  tabla("Tipo", porTipo)
  lineas.push("### Sin mapa", "")
  for (const juego of JUEGOS_PRINCIPALES) {
    const filas = sinMapa.get(juego)
    if (filas) lineas.push(`#### ${juego} (${filas.length})`, "", ...filas.map(f => "- " + f), "")
  }
  lineas.push(`### Mapas ambiguos (${revision.ambiguos.length})`, "", ...revision.ambiguos.map(a => "- " + a),
    "", `Archivos de mapa sin casar: ${revision.sinCasar}`)
  return lineas
}

function informe(lugares: Lugar[], avisos: string[], movimientosSinResolver: Set<string>, imagenesFallidas: string[],
  paginasQueFaltan: string[], multirregionales: string[], juegosFuera: string[], sinPresencia: string[],
  aura: PaginaAura[], objetosResueltos: number, objetosSinResolver: ReadonlyMap<string, number>,
  indice: LugarIndice[], revision: RevisionLugares): string {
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

  lineas.push(...informeMapas(lugares, indice, revision))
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
  const totalSinResolver = [...objetosSinResolver.values()].reduce((total, n) => total + n, 0)
  lineas.push("", "## Slugs de objetos y artículos de tienda", "",
    `- Resueltos: ${objetosResueltos}`, `- Sin resolver: ${totalSinResolver}`)
  listar("Nombres de objetos sin resolver más frecuentes", [...objetosSinResolver]
    .sort(([a, na], [b, nb]) => nb - na || a.localeCompare(b, "es"))
    .slice(0, 20).map(([nombre, n]) => `${nombre}: ${n}`))
  listarAvisos("Bloques asignados a los juegos del lugar por no tener sección que lo diga", /asignad[oa]s? a los juegos del lugar/)
  listarAvisos("Secciones cuyo título no se pudo repartir", /encuentros sin juegos|sin sección que diga el juego/)
  listarAvisos("Cabeceras y abreviaturas desconocidas", /(?:cabecera|abreviatura).*desconocida|campo de imagen descartado/)
  listarAvisos("Filas con columnas descuadradas", /columnas Sí\/No, se esperaban/)
  listar("Juegos explícitos fuera de los juegos del lugar", juegosFuera)
  listar("Juegos sin confirmar", revision.sinConfirmar)
  listar("Lugar sin juegos", revision.sinJuegos)
  listar("Lugares sin presencia en Gen I–V según su campo generaciones", sinPresencia)
  listar("Imágenes que fallaron", imagenesFallidas)
  listar("Páginas que faltan", paginasQueFaltan)
  listar("Lugares de varias regiones con imagen sin juego", multirregionales)
  listar("Otros avisos", [...pendientes])
  if (aura.length) {
    listar("Lugares de Aura y sus juegos", aura.map(({ titulo, juegos }) => `${titulo}: ${juegos.join(", ")}`))
    listar("Lugares de Aura sin juego explícito asignados a los dos", aura.filter(({ sinJuego }) => sinJuego).map(({ titulo }) => titulo))
    lineas.push("", "## Entrenadores y Pokémon oscuros de Aura", "",
      "| Juego | Entrenadores | Pokémon oscuros distintos |", "| --- | ---: | ---: |")
    for (const juego of JUEGOS_AURA) {
      const entrenadores = entrenadoresDeAura(lugares, juego)
      lineas.push(`| ${juego} | ${entrenadores.length} | ${oscurosDistintos(entrenadores)} |`)
    }
    lineas.push("", "Los juegos tienen 48 Pokémon oscuros en Colosseum y 83 en XD.")
    listar("Páginas de Aura con sección «Pokémon oscuros» sin leer", aura.filter(({ seccionOscuros }) => seccionOscuros).map(({ titulo }) => titulo))
    for (const [plantilla, campo] of [["Equipo", "equipos"], ["Pokémon EP", "pokemonEp"]] as const) {
      const paginas = aura.filter((pagina) => pagina[campo])
      const total = paginas.reduce((suma, pagina) => suma + pagina[campo], 0)
      listar(`Plantillas ${plantilla} sin leer (${total} apariciones), páginas`, paginas.map((pagina) => `${pagina.titulo}: ${pagina[campo]}`))
    }
    const titulosAura = new Set(aura.map(({ titulo }) => titulo))
    const movimientosOscuros = new Set(MOVIMIENTOS_OSCUROS.map(normalizar))
    const fallosAura = fallosMovimiento.flatMap((aviso) => {
      const [titulo, movimiento] = aviso.split(": movimiento sin resolver «")
      const nombre = movimiento?.slice(0, -1)
      return titulosAura.has(titulo) && nombre && !movimientosOscuros.has(normalizar(nombre)) ? [nombre] : []
    })
    listar(`Movimientos sin resolver en Aura (${fallosAura.length} apariciones), nombres distintos`, [...new Set(fallosAura)].sort())
  }
  return lineas.join("\n") + "\n"
}

export async function extraerLugares(op: OpcionesExtraccionLugares = {}): Promise<void> {
  const cliente = op.cliente ?? crearCliente()
  const dirData = op.dirData ?? "data"
  const dirInforme = op.dirInforme ?? "data-report"
  const dirPublic = op.dirPublic ?? "public"
  const listas = op.listas ?? await leerListas()
  const categorias = await leerCategorias(cliente, op.categorias)
  const titulosAura = [...categorias].filter(([, { regiones }]) => regiones.has("aura")).map(([titulo]) => titulo)
  const titulos = [...new Set([...listas.lugares.map(normalizarTitulo), ...titulosAura])].filter((titulo) => categorias.has(titulo))
  const paginas = op.paginas ?? await cliente.obtenerPaginas(titulos, { refrescar: new Set(op.refrescar) })
  const avisos: string[] = []
  const resolutores = await cargarResolutores(dirData, avisos)
  const faltan: string[] = []
  const paginasAura: PaginaAura[] = []
  const multirregionales: string[] = []
  const juegosFuera: string[] = []
  const sinPresencia: string[] = []
  const movimientosSinResolver = new Set<string>()
  const archivos = new Set<string>()
  const lugares: Lugar[] = []
  const indice: LugarIndice[] = []
  const archivosPorLugar = new Map<Lugar, ArchivosLugar>()
  const revision: RevisionLugares = { sinJuegos: [], sinConfirmar: [], ambiguos: [], sinCasar: 0 }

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
    const aura = miembros.has("aura") ? leerPaginaAura(titulo, wikitext) : null
    const datos = leerInfobox(titulo, wikitext, aura?.juegos ?? juegosRegion)
    const clave = slug(titulo)
    const correccion = CORRECCIONES.get(clave)
    const generaciones = datos.generaciones ?? generacionesDeEncabezados(wikitext)
    let juegosDelLugar = aura?.juegos ?? juegosRegion
    if (aura) {
      paginasAura.push(aura)
      if (aura.sinJuego) avisos.push(`${titulo}: Aura sin juego explícito. Se usan Colosseum y XD`)
    } else if (correccion) {
      juegosDelLugar = correccion
    } else if (generaciones !== null) {
      const recorte = juegosRegion.filter((juego) => generaciones.includes(genDe(juego)))
      if (!generaciones.some((gen) => gen <= 5)) {
        juegosDelLugar = []
        sinPresencia.push(titulo)
      } else if (recorte.length) juegosDelLugar = recorte
      else {
        const origen = datos.generaciones ? "del infobox" : "de los encabezados"
        avisos.push(`${titulo}: las generaciones ${origen} (${generaciones.join(", ")}) no coinciden con la región. Se usan los juegos de la región`)
      }
    } else if (miembros.has("kanto") || miembros.has("johto")) {
      revision.sinConfirmar.push(titulo)
    }
    if (!aura && !correccion && datos.generaciones === null && generaciones !== null) {
      // Los encabezados por generación no suelen cubrir todas las secciones: los juegos con sección propia se quedan.
      const explicitos = new Set(secciones(wikitext).flatMap((s) => juegosDeTitulo(s.titulo, []) ?? []))
      juegosDelLugar = juegosRegion.filter((juego) => juegosDelLugar.includes(juego) || explicitos.has(juego))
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
    const imagenesZona = new Map<string, string>()
    const encuentros = leerEncuentros(textoBloques, ctx, imagenesZona)
    if (titulo === TITULO_SAFARI_JOHTO) await completarPescaSafari(encuentros, ctx.avisos)
    const objetos = new Map<ClaveJuego, ObjetoEnLugar[]>([...leerObjetos(textoBloques, ctx)].map(([juego, filas]) =>
      [juego, filas.map((fila) => ({ ...fila, sprite: null }))]))
    const tiendas = new Map<ClaveJuego, Tienda[]>([...leerTiendas(textoBloques, ctx)].map(([juego, filas]) =>
      [juego, filas.map((tienda) => ({
        ...tienda, articulos: tienda.articulos.map((fila) => ({ ...fila, sprite: null })),
      }))]))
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

    for (const { archivo, juegos } of datos.imagenes) {
      if (juegos === null && regiones.length > 1) multirregionales.push(`${titulo}: ${archivo}`)
    }
    for (const archivo of imagenesZona.values()) archivos.add(archivo)
    if (datos.mapa) archivos.add(datos.mapa)

    const lugar: Lugar = {
      slug: clave, titulo, nombre: datos.nombre, nombreHispano: datos.nombreHispano,
      tipo: aura ? tipoDeInfobox(plantillas(wikitext).find((p) => INFOBOXES.some((t) => t === normalizar(p.nombre)))?.nombre ?? "") : tipo,
      regiones,
      descripcion: descripcionDe(wikitext), conexiones: datos.conexiones, mapa: null,
      imagen: porJuego(new Map(), juegosDelLugar, aura !== null, false),
      encuentros: porJuego(encuentros, juegosDelLugar, aura !== null, true), objetos: porJuego(objetos, juegosDelLugar, aura !== null, true),
      tiendas: porJuego(tiendas, juegosDelLugar, aura !== null, true), entrenadores: porJuego(entrenadores, juegosDelLugar, aura !== null, true),
      fuente: { titulo: pagina.titulo, revid: pagina.revid },
    }
    lugares.push(lugar)
    archivosPorLugar.set(lugar, {
      infobox: datos.imagenes, imagenes: new Map(), mapas: new Map(), imagenesZona, mapa: datos.mapa, juegosDelLugar,
    })
  }

  let objetosResueltos = 0
  const objetosSinResolver = new Map<string, number>()
  const escribirInforme = (fallos: string[]) => escribirAtomico(
    path.join(dirInforme, "lugares.md"),
    informe(lugares, avisos, movimientosSinResolver, fallos, faltan, multirregionales, juegosFuera, sinPresencia, paginasAura,
      objetosResueltos, objetosSinResolver, indice, revision),
  )
  if (faltan.length) {
    await escribirInforme([])
    throw new Error(`Faltan ${faltan.length} páginas de lugares: ${faltan.slice(0, 10).join(", ")}`)
  }

  await prepararImagenes(cliente, archivosPorLugar, archivos, revision)
  const filasObjeto = lugares.flatMap(({ objetos, tiendas }) => [
    ...Object.values(objetos).flatMap((bloque) => Array.isArray(bloque) ? bloque : []),
    ...Object.values(tiendas).flatMap((bloque) => Array.isArray(bloque) ? bloque.flatMap(({ articulos }) => articulos) : []),
  ])
  const alias = op.aliasObjetos ?? (await cargarAliasObjetos(cliente, filasObjeto.map(({ nombre }) => nombre))).alias
  let buscarSprite = op.spriteObjeto
  for (const fila of new Set(filasObjeto)) {
    fila.slug = resolverObjeto(alias, fila)
    if (fila.slug !== null) continue
    if (buscarSprite === undefined) {
      const api = await cargarPokeApi()
      buscarSprite = (nombre) => spriteObjeto(api, nombre)
    }
    fila.sprite = buscarSprite(fila.nombre)
  }
  for (const fila of filasObjeto) {
    if (fila.slug !== null) objetosResueltos++
    else objetosSinResolver.set(fila.nombre, (objetosSinResolver.get(fila.nombre) ?? 0) + 1)
  }

  const { rutas, fallos } = op.sinImagenes
    ? await imagenesLocales([...archivos], dirPublic)
    : await descargarImagenes(cliente, [...archivos], { dirPublic })
  for (const lugar of lugares) {
    const datos = archivosPorLugar.get(lugar)!
    const { imagenes, imagenesZona, mapa, juegosDelLugar } = datos
    const imagenesEnDisco = new Map<ClaveJuego, string>()
    for (const [juego, archivo] of imagenes) {
      const ruta = rutas.get(archivo)
      if (ruta) imagenesEnDisco.set(juego, ruta)
    }
    lugar.imagen = porJuego(imagenesEnDisco, juegosDelLugar, lugar.regiones.includes("aura"), false)
    lugar.mapa = mapa ? rutas.get(mapa) ?? null : null
    const fotosZona = new Map<string, string>()
    for (const [zona, archivo] of imagenesZona) {
      const ruta = rutas.get(archivo)
      if (ruta) fotosZona.set(zona, ruta)
    }
    if (fotosZona.size) lugar.imagenesZona = Object.fromEntries(fotosZona)
    // La corrección a mano es definitiva, aunque algún juego no tenga datos.
    let juegos = CORRECCIONES.has(lugar.slug) ? juegosDelLugar
      : juegosDelLugar.filter((juego) => CAMPOS.some((campo) => !esMarca(lugar[campo][juego])))
    if (!juegos.length && !CORRECCIONES.has(lugar.slug)) {
      revision.sinJuegos.push(lugar.titulo)
      juegos = juegosDelLugar
    }
    for (const juego of juegosDelLugar) {
      if (juegos.includes(juego)) continue
      for (const campo of CAMPOS) lugar[campo][juego] = { estado: "no_disponible" }
    }
    if (admiteMapas(lugar)) aplicarMapas(lugar, juegos, datos, rutas, imagenesEnDisco)
    indice.push({
      slug: lugar.slug, nombre: lugar.nombre, titulo: lugar.titulo, nombreHispano: lugar.nombreHispano,
      tipo: lugar.tipo, regiones: lugar.regiones,
      juegos, imagen: lugar.imagen,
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
