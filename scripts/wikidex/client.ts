import { createHash } from "node:crypto"
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"

export const DIR_CACHE = path.resolve(process.cwd(), ".wikidex-cache")
export const API = "https://www.wikidex.net/api.php"
export const USER_AGENT = "pokewiki-personal/1.0 (proyecto personal no comercial)"
export const MS_ENTRE_PETICIONES = 3000
export const MS_ENTRE_IMAGENES = 2000

const TAMANO_LOTE = 50
const MAX_INTENTOS = 5
const ESPERAS_REINTENTO = [5000, 10000, 20000, 40000, 80000]

export function normalizarTitulo(t: string): string {
  const limpio = t.trim().replace(/_/g, " ").replace(/\s+/g, " ")
  return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

export function claveCache(t: string): string {
  return createHash("sha1").update(normalizarTitulo(t)).digest("hex")
}

export type PaginaCache =
  | { pedido: string; titulo: string; pageid: number; revid: number; timestamp: string; wikitext: string }
  | { pedido: string; titulo: string; falta: true }

export interface OpcionesCliente {
  fetch?: typeof fetch
  ahora?: () => number
  dormir?: (ms: number) => Promise<void>
  dirCache?: string
  alProgresar?: (hechos: number, total: number, lote: number, lotes: number) => void
}

export interface InfoArchivo {
  categorias: string[]
  usadoEn: string[]
  ancho: number
  alto: number
  url: string | null
}

interface ArchivosCategoria { archivos: string[]; subcategorias: string[] }

export interface ConsultasArchivos {
  archivosDeCategoria(categoria: string): Promise<ArchivosCategoria>
  infoArchivos(archivos: string[]): Promise<Map<string, InfoArchivo>>
}

// Los clientes parciales de los extractores antiguos no consultan archivos.
export interface Cliente extends Partial<ConsultasArchivos> {
  obtenerPaginas(titulos: string[], op?: { refrescar?: Set<string> }): Promise<Map<string, PaginaCache>>
  miembrosCategoria(categoria: string, op?: { refrescar?: boolean }): Promise<string[]>
  urlsImagenes(archivos: string[]): Promise<Map<string, string | null>>
  descargarImagen(url: string, destino: string): Promise<"descargada" | "existia">
  peticiones(): number
  deCache(): number
}

export class ErrorAntiBots extends Error {}

// Respuesta cruda de la API de MediaWiki: solo los campos que usamos.
interface RespuestaApi {
  error?: { code: string; info: string }
  continue?: Record<string, string>
  query?: {
    normalized?: { from: string; to: string }[]
    redirects?: { from: string; to: string }[]
    pages?: PaginaApi[]
    categorymembers?: { ns: number; title: string }[]
  }
}

interface PaginaApi {
  title: string
  pageid?: number
  missing?: boolean
  revisions?: { revid: number; timestamp: string; slots: { main: { content: string } } }[]
  categories?: { title: string }[]
  fileusage?: { title: string }[]
  imageinfo?: { width?: number; height?: number; url?: string }[]
}

type Lectura<T> = { valor: T } | { reintentar: string }

function trocear<T>(lista: T[], tamano: number): T[][] {
  const lotes: T[][] = []
  for (let i = 0; i < lista.length; i += tamano) {
    lotes.push(lista.slice(i, i + tamano))
  }
  return lotes
}

async function leerJson<T>(archivo: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(archivo, "utf8")) as T
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      return undefined
    }
    throw e
  }
}

async function escribirAtomico(archivo: string, contenido: string | Uint8Array): Promise<void> {
  await mkdir(path.dirname(archivo), { recursive: true })
  const temporal = `${archivo}.tmp`
  await writeFile(temporal, contenido)
  await rename(temporal, archivo)
}

async function existe(archivo: string): Promise<boolean> {
  try {
    await access(archivo)
    return true
  } catch {
    return false
  }
}

// Sigue `normalized` y luego `redirects` hasta el título final.
function resolverTitulo(pedido: string, query: RespuestaApi["query"]): string {
  const normalizado = query?.normalized?.find((n) => n.from === pedido)?.to ?? pedido
  return query?.redirects?.find((r) => r.from === normalizado)?.to ?? normalizado
}

export function crearCliente(op: OpcionesCliente = {}): Cliente & ConsultasArchivos {
  const fetchFn = op.fetch ?? fetch
  const ahora = op.ahora ?? Date.now
  const dormir = op.dormir ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  const dirCache = op.dirCache ?? DIR_CACHE
  let hechasHttp = 0
  let servidasDeCache = 0

  // Una cola de ritmo: la primera petición no espera, las siguientes esperan lo que falte.
  function crearRitmo(msEntre: number): () => Promise<void> {
    let ultima: number | null = null
    let cadena: Promise<void> = Promise.resolve()
    return () => {
      const turno = cadena.then(async () => {
        if (ultima !== null) {
          const espera = Math.max(0, msEntre - (ahora() - ultima))
          if (espera > 0) {
            await dormir(espera)
          }
        }
        ultima = ahora()
      })
      cadena = turno.catch(() => undefined)
      return turno
    }
  }
  const esperarTurnoApi = crearRitmo(MS_ENTRE_PETICIONES)
  const esperarTurnoImagen = crearRitmo(MS_ENTRE_IMAGENES)

  async function pedir<T>(
    url: string,
    esperarTurno: () => Promise<void>,
    leer: (res: Response) => Promise<Lectura<T>>,
  ): Promise<T> {
    let motivo = ""
    for (let intento = 0; intento < MAX_INTENTOS; intento++) {
      await esperarTurno()
      hechasHttp++
      const res = await fetchFn(url, { headers: { "User-Agent": USER_AGENT } })
      const reintentable = res.status === 429 || res.status >= 500
      const lectura: Lectura<T> = reintentable
        ? { reintentar: `HTTP ${res.status}` }
        : await leer(res)
      if ("valor" in lectura) {
        return lectura.valor
      }
      motivo = lectura.reintentar
      if (intento < MAX_INTENTOS - 1) {
        const retryAfter = Number(res.headers.get("retry-after"))
        const espera = retryAfter > 0 ? retryAfter * 1000 : ESPERAS_REINTENTO[intento]
        await dormir(espera)
      }
    }
    throw new Error(`WikiDex no responde tras ${MAX_INTENTOS} intentos: ${motivo}`)
  }

  async function leerRespuestaApi(res: Response): Promise<Lectura<RespuestaApi>> {
    const texto = await res.text()
    let json: RespuestaApi
    try {
      json = JSON.parse(texto) as RespuestaApi
    } catch {
      throw new ErrorAntiBots("WikiDex devolvió una página de verificación (no JSON). Parado sin reintentar.")
    }
    if (json.error?.code === "maxlag") {
      return { reintentar: "maxlag" }
    }
    if (json.error) {
      throw new Error(`WikiDex devolvió un error: ${json.error.code} — ${json.error.info}`)
    }
    return { valor: json }
  }

  function consulta(params: Record<string, string>): Promise<RespuestaApi> {
    const url = `${API}?${new URLSearchParams(params).toString()}`
    return pedir(url, esperarTurnoApi, leerRespuestaApi)
  }

  async function obtenerPaginas(
    titulos: string[],
    opciones: { refrescar?: Set<string> } = {},
  ): Promise<Map<string, PaginaCache>> {
    const refrescar = new Set([...(opciones.refrescar ?? [])].map(normalizarTitulo))
    const resultado = new Map<string, PaginaCache>()
    const pendientes: string[] = []
    const vistos = new Set<string>()
    for (const pedido of titulos) {
      const clave = normalizarTitulo(pedido)
      if (vistos.has(clave)) {
        continue
      }
      vistos.add(clave)
      const enCache = refrescar.has(clave)
        ? undefined
        : await leerJson<PaginaCache>(path.join(dirCache, "paginas", `${claveCache(pedido)}.json`))
      if (enCache) {
        resultado.set(clave, enCache)
        servidasDeCache++
      } else {
        pendientes.push(pedido)
      }
    }

    const lotes = trocear(pendientes, TAMANO_LOTE)
    let hechos = 0
    for (const [i, lote] of lotes.entries()) {
      const json = await consulta({
        action: "query",
        prop: "revisions",
        rvprop: "content|ids|timestamp",
        rvslots: "main",
        redirects: "1",
        format: "json",
        formatversion: "2",
        maxlag: "5",
        titles: lote.join("|"),
      })
      for (const pedido of lote) {
        const final = resolverTitulo(pedido, json.query)
        const pagina = json.query?.pages?.find((p) => p.title === final)
        const revision = pagina?.revisions?.[0]
        let entrada: PaginaCache
        if (!pagina || pagina.missing || !revision) {
          entrada = { pedido, titulo: final, falta: true }
        } else {
          entrada = {
            pedido,
            titulo: final,
            pageid: pagina.pageid ?? 0,
            revid: revision.revid,
            timestamp: revision.timestamp,
            wikitext: revision.slots.main.content,
          }
        }
        await escribirAtomico(path.join(dirCache, "paginas", `${claveCache(pedido)}.json`), JSON.stringify(entrada))
        resultado.set(normalizarTitulo(pedido), entrada)
      }
      hechos += lote.length
      op.alProgresar?.(hechos, pendientes.length, i + 1, lotes.length)
    }
    return resultado
  }

  async function miembrosCategoria(categoria: string, opciones: { refrescar?: boolean } = {}): Promise<string[]> {
    const archivo = path.join(dirCache, "categorias", `${claveCache(categoria)}.json`)
    if (!opciones.refrescar) {
      const enCache = await leerJson<string[]>(archivo)
      if (enCache) {
        return enCache
      }
    }
    const miembros: string[] = []
    let cmcontinue: string | undefined
    do {
      const params: Record<string, string> = {
        action: "query",
        list: "categorymembers",
        cmtitle: `Categoría:${categoria}`,
        cmnamespace: "0",
        cmtype: "page",
        cmlimit: "500",
        format: "json",
        formatversion: "2",
        maxlag: "5",
      }
      if (cmcontinue) {
        params.cmcontinue = cmcontinue
      }
      const json = await consulta(params)
      for (const m of json.query?.categorymembers ?? []) {
        miembros.push(m.title)
      }
      cmcontinue = json.continue?.cmcontinue
    } while (cmcontinue)
    await escribirAtomico(archivo, JSON.stringify(miembros))
    return miembros
  }

  async function* consultarTodo(params: Record<string, string>) {
    let continuacion: RespuestaApi["continue"]
    do {
      const json = await consulta({
        action: "query", format: "json", formatversion: "2", maxlag: "5", ...params, ...continuacion,
      })
      yield json.query
      continuacion = json.continue
    } while (continuacion)
  }

  async function archivosDeCategoria(categoria: string): Promise<ArchivosCategoria> {
    const nombre = categoria.replace(/^Categoría:/i, "")
    const ruta = path.join(dirCache, "categorias-archivos", `${claveCache(nombre)}.json`)
    const enCache = await leerJson<ArchivosCategoria>(ruta)
    if (enCache) return enCache

    const resultado: ArchivosCategoria = { archivos: [], subcategorias: [] }
    for await (const query of consultarTodo({
      list: "categorymembers", cmtitle: `Categoría:${nombre}`,
      cmtype: "file|subcat", cmnamespace: "6|14", cmlimit: "500",
    })) {
      for (const { ns, title } of query?.categorymembers ?? []) {
        if (ns === 6) resultado.archivos.push(title.replace(/^Archivo:/i, ""))
        if (ns === 14) resultado.subcategorias.push(title.replace(/^Categoría:/i, ""))
      }
    }
    await escribirAtomico(ruta, JSON.stringify(resultado))
    return resultado
  }

  async function infoArchivos(archivos: string[]): Promise<Map<string, InfoArchivo>> {
    const ruta = (a: string) => path.join(dirCache, "archivos", `${claveCache(a)}.json`)
    const resultado = new Map<string, InfoArchivo>()
    const pendientes: string[] = []
    for (const archivo of new Set(archivos.map((a) => a.replace(/^Archivo:/i, "")))) {
      const enCache = await leerJson<InfoArchivo | null>(ruta(archivo))
      if (enCache === undefined) pendientes.push(archivo)
      else if (enCache !== null) resultado.set(archivo, enCache)
    }

    for (const lote of trocear(pendientes, TAMANO_LOTE)) {
      const porTitulo = new Map<string, InfoArchivo>()
      const finales = new Map<string, string>()
      for await (const query of consultarTodo({
        titles: lote.map((a) => `Archivo:${a}`).join("|"), redirects: "1",
        prop: "categories|fileusage|imageinfo", cllimit: "max", fulimit: "max",
        funamespace: "0", iiprop: "size|url",
      })) {
        for (const archivo of lote) {
          const titulo = finales.get(archivo) ?? `Archivo:${archivo}`
          finales.set(archivo, resolverTitulo(titulo, query))
        }
        for (const pagina of query?.pages ?? []) {
          if (pagina.missing) continue
          const info = porTitulo.get(pagina.title) ?? {
            categorias: [], usadoEn: [], ancho: 0, alto: 0, url: null,
          }
          for (const c of pagina.categories ?? []) info.categorias.push(c.title.replace(/^Categoría:/i, ""))
          for (const uso of pagina.fileusage ?? []) info.usadoEn.push(uso.title)
          const imagen = pagina.imageinfo?.[0]
          info.ancho = imagen?.width ?? info.ancho
          info.alto = imagen?.height ?? info.alto
          info.url = imagen?.url ?? info.url
          porTitulo.set(pagina.title, info)
        }
      }
      for (const [archivo, titulo] of finales) {
        const info = porTitulo.get(titulo) ?? null
        await escribirAtomico(ruta(archivo), JSON.stringify(info))
        if (info) resultado.set(archivo, info)
      }
    }
    return resultado
  }

  async function urlsImagenes(archivos: string[]): Promise<Map<string, string | null>> {
    const resultado = new Map<string, string | null>()
    const pendientes: string[] = []
    for (const original of archivos) {
      const archivo = original.replace(/^Archivo:/i, "")
      const enCache = await leerJson<{ url: string | null }>(
        path.join(dirCache, "imagenes", `${claveCache(archivo)}.json`),
      )
      if (enCache) {
        resultado.set(archivo, enCache.url)
      } else if (!pendientes.includes(archivo)) {
        pendientes.push(archivo)
      }
    }
    for (const lote of trocear(pendientes, TAMANO_LOTE)) {
      const json = await consulta({
        action: "query",
        prop: "imageinfo",
        iiprop: "url",
        titles: lote.map((a) => `Archivo:${a}`).join("|"),
        format: "json",
        formatversion: "2",
        maxlag: "5",
        redirects: "1",
      })
      for (const archivo of lote) {
        const final = resolverTitulo(`Archivo:${archivo}`, json.query)
        const url = json.query?.pages?.find((p) => p.title === final)?.imageinfo?.[0]?.url ?? null
        await escribirAtomico(
          path.join(dirCache, "imagenes", `${claveCache(archivo)}.json`),
          JSON.stringify({ url }),
        )
        resultado.set(archivo, url)
      }
    }
    return resultado
  }

  async function descargarImagen(url: string, destino: string): Promise<"descargada" | "existia"> {
    if (await existe(destino)) {
      return "existia"
    }
    const bytes = await pedir(url, esperarTurnoImagen, async (res): Promise<Lectura<Uint8Array>> => {
      if (!res.ok) {
        throw new Error(`No se pudo descargar ${url}: HTTP ${res.status}`)
      }
      return { valor: new Uint8Array(await res.arrayBuffer()) }
    })
    await escribirAtomico(destino, bytes)
    return "descargada"
  }

  return {
    obtenerPaginas,
    miembrosCategoria,
    archivosDeCategoria,
    infoArchivos,
    urlsImagenes,
    descargarImagen,
    peticiones: () => hechasHttp,
    deCache: () => servidasDeCache,
  }
}

export function titulosFinales(paginas: ReadonlyMap<string, PaginaCache>, pedidos: string[]): Map<string, string> {
  const redirecciones = new Map<string, string>()
  for (const pedido of pedidos) {
    const pagina = paginas.get(normalizarTitulo(pedido))
    if (pagina && !("falta" in pagina)) redirecciones.set(pedido, pagina.titulo)
  }
  return redirecciones
}
