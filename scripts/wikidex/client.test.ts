import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, it } from "node:test"
import { crearCliente, ErrorAntiBots, USER_AGENT } from "./client"

type Manejador = (url: URL, n: number) => Response

function json(cuerpo: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(cuerpo), init)
}

function paginaOk(title: string) {
  return {
    title,
    pageid: 1,
    revisions: [{ revid: 7, timestamp: "2024-01-01T00:00:00Z", slots: { main: { content: `texto de ${title}` } } }],
  }
}

// Respuesta por defecto: todas las páginas pedidas existen.
function respuestaPaginas(url: URL): Response {
  const titulos = (url.searchParams.get("titles") ?? "").split("|")
  return json({ query: { pages: titulos.map(paginaOk) } })
}

describe("cliente WikiDex", () => {
  let dirCache = ""
  let reloj = 0
  let esperas: number[] = []
  let urls: URL[] = []
  let cabeceras: Record<string, string>[] = []

  beforeEach(async () => {
    dirCache = await mkdtemp(path.join(os.tmpdir(), "wikidex-client-"))
    reloj = 1_000_000
    esperas = []
    urls = []
    cabeceras = []
  })

  afterEach(async () => {
    await rm(dirCache, { recursive: true, force: true })
  })

  function nuevoCliente(manejador: Manejador = respuestaPaginas) {
    const falso = (async (entrada: string | URL, init?: RequestInit) => {
      const url = new URL(String(entrada))
      urls.push(url)
      cabeceras.push(init?.headers as Record<string, string>)
      return manejador(url, urls.length)
    }) as typeof fetch
    return crearCliente({
      fetch: falso,
      ahora: () => reloj,
      dormir: async (ms) => {
        esperas.push(ms)
        reloj += ms
      },
      dirCache,
    })
  }

  const titulos = (n: number) => Array.from({ length: n }, (_, i) => `Pagina ${i}`)

  it("pide 60 títulos en 2 lotes, el primero de 50", async () => {
    const cliente = nuevoCliente()
    const paginas = await cliente.obtenerPaginas(titulos(60))
    assert.equal(urls.length, 2)
    assert.equal(urls[0].searchParams.get("titles")?.split("|").length, 50)
    assert.equal(paginas.size, 60)
    assert.equal(cliente.peticiones(), 2)
  })

  it("repetir la llamada no hace peticiones y cuenta deCache", async () => {
    const cliente = nuevoCliente()
    await cliente.obtenerPaginas(titulos(60))
    await cliente.obtenerPaginas(titulos(60))
    assert.equal(urls.length, 2)
    assert.equal(cliente.deCache(), 60)
  })

  it("refrescar un título pide solo ese título", async () => {
    const cliente = nuevoCliente()
    await cliente.obtenerPaginas(titulos(60))
    await cliente.obtenerPaginas(titulos(60), { refrescar: new Set(["pagina_3"]) })
    assert.equal(urls.length, 3)
    assert.equal(urls[2].searchParams.get("titles"), "Pagina 3")
  })

  it("informa del progreso por lote sobre lo descargado", async () => {
    const avances: number[][] = []
    const cliente = crearCliente({
      fetch: (async (entrada: string | URL) => respuestaPaginas(new URL(String(entrada)))) as typeof fetch,
      ahora: () => reloj,
      dormir: async (ms) => {
        reloj += ms
      },
      dirCache,
      alProgresar: (h, t, l, ls) => avances.push([h, t, l, ls]),
    })
    await cliente.obtenerPaginas(titulos(60))
    assert.deepEqual(avances, [
      [50, 60, 1, 2],
      [60, 60, 2, 2],
    ])
  })

  it("resuelve redirecciones", async () => {
    const cliente = nuevoCliente(() =>
      json({
        query: {
          redirects: [{ from: "Ruta 104 (Hoenn)", to: "Ruta 104" }],
          pages: [paginaOk("Ruta 104")],
        },
      }),
    )
    const paginas = await cliente.obtenerPaginas(["Ruta 104 (Hoenn)"])
    const pagina = paginas.get("Ruta 104 (Hoenn)")
    assert.ok(pagina)
    assert.equal(pagina.titulo, "Ruta 104")
    assert.ok("wikitext" in pagina)
  })

  it("guarda y cachea las páginas que faltan", async () => {
    const cliente = nuevoCliente(() => json({ query: { pages: [{ title: "Nada", missing: true }] } }))
    const paginas = await cliente.obtenerPaginas(["Nada"])
    const pagina = paginas.get("Nada")
    assert.ok(pagina)
    assert.ok("falta" in pagina && pagina.falta)
    await cliente.obtenerPaginas(["Nada"])
    assert.equal(urls.length, 1)
  })

  it("una respuesta que no es JSON lanza ErrorAntiBots sin reintentar", async () => {
    const cliente = nuevoCliente(() => new Response("<html>verificación</html>"))
    await assert.rejects(cliente.obtenerPaginas(["A"]), ErrorAntiBots)
    assert.equal(urls.length, 1)
  })

  it("reintenta tras maxlag esperando 5000 ms", async () => {
    const cliente = nuevoCliente((url, n) =>
      n === 1 ? json({ error: { code: "maxlag", info: "x" } }) : respuestaPaginas(url),
    )
    await cliente.obtenerPaginas(["A"])
    assert.equal(urls.length, 2)
    assert.ok(esperas.includes(5000))
  })

  it("respeta Retry-After en un 429", async () => {
    const cliente = nuevoCliente((url, n) =>
      n === 1 ? new Response("", { status: 429, headers: { "Retry-After": "7" } }) : respuestaPaginas(url),
    )
    await cliente.obtenerPaginas(["A"])
    assert.ok(esperas.includes(7000))
  })

  it("se rinde tras 5 intentos", async () => {
    const cliente = nuevoCliente(() => new Response("", { status: 503 }))
    await assert.rejects(cliente.obtenerPaginas(["A"]), /WikiDex no responde tras 5 intentos: HTTP 503/)
    assert.equal(urls.length, 5)
  })

  it("lanza el resto de errores de la API", async () => {
    const cliente = nuevoCliente(() => json({ error: { code: "badtitle", info: "malo" } }))
    await assert.rejects(cliente.obtenerPaginas(["A"]), /WikiDex devolvió un error: badtitle — malo/)
  })

  it("entre dos lotes espera lo que completa 3000 ms y la primera no espera", async () => {
    const cliente = nuevoCliente()
    await cliente.obtenerPaginas(titulos(60))
    assert.deepEqual(esperas, [3000])
  })

  it("miembrosCategoria sigue continue y une resultados", async () => {
    const cliente = nuevoCliente((url) => {
      if (url.searchParams.get("cmcontinue")) {
        return json({ query: { categorymembers: [{ title: "C" }] } })
      }
      return json({ continue: { cmcontinue: "x|y" }, query: { categorymembers: [{ title: "A" }, { title: "B" }] } })
    })
    const miembros = await cliente.miembrosCategoria("Rutas de Kanto")
    assert.deepEqual(miembros, ["A", "B", "C"])
    assert.equal(urls.length, 2)
    assert.equal(urls[0].searchParams.get("cmtitle"), "Categoría:Rutas de Kanto")
    await cliente.miembrosCategoria("Rutas de Kanto")
    assert.equal(urls.length, 2)
  })

  it("archivosDeCategoria sigue la continuación y comparte caché con y sin prefijo", async () => {
    const cliente = nuevoCliente(({ searchParams: p }, n) => {
      assert.equal(p.get("list"), "categorymembers")
      assert.equal(p.get("cmtitle"), "Categoría:Mapas")
      assert.equal(p.get("cmtype"), "file|subcat")
      assert.equal(p.get("cmnamespace"), "6|14")
      assert.equal(p.get("cmlimit"), "500")
      if (n === 1) return json({
        continue: { continue: "-||", cmcontinue: "x|y" },
        query: { categorymembers: [{ ns: 6, title: "Archivo:A.png" }] },
      })
      assert.equal(p.get("continue"), "-||")
      assert.equal(p.get("cmcontinue"), "x|y")
      return json({ query: { categorymembers: [{ ns: 14, title: "Categoría:Rutas" }] } })
    })
    const esperado = { archivos: ["A.png"], subcategorias: ["Rutas"] }
    assert.deepEqual(await cliente.archivosDeCategoria("Categoría:Mapas"), esperado)
    assert.deepEqual(await nuevoCliente().archivosDeCategoria("Mapas"), esperado)
    assert.equal(urls.length, 2)
  })

  it("infoArchivos une continuaciones por archivo, pide lotes de 50 y cachea también las ausencias", async () => {
    const archivos = titulos(51).map((t) => t + ".png")
    const cliente = nuevoCliente(({ searchParams: p }, n) => {
      assert.equal(p.get("prop"), "categories|fileusage|imageinfo")
      assert.equal(p.get("cllimit"), "max")
      assert.equal(p.get("fulimit"), "max")
      assert.equal(p.get("funamespace"), "0")
      assert.equal(p.get("iiprop"), "size|url")
      const lote = n === 3 ? archivos.slice(50) : archivos.slice(0, 50)
      const titles = lote.map((a) => "Archivo:" + a)
      assert.equal(p.get("titles"), titles.join("|"))
      if (n === 3) return json({ query: { pages: [{ title: titles[0], missing: true }] } })
      if (n === 2) {
        assert.equal(p.get("clcontinue"), "c")
        assert.equal(p.get("fucontinue"), "f")
        assert.equal(p.get("continue"), "||")
        return json({ query: { pages: [{
          title: titles[0], categories: [{ title: "Categoría:Rutas" }], fileusage: [{ title: "Ruta 2" }],
        }] } })
      }
      return json({
        continue: { continue: "||", clcontinue: "c", fucontinue: "f" },
        query: { pages: titles.map((title) => ({
          title, categories: [{ title: "Categoría:Mapas" }], fileusage: [{ title: "Ruta 1" }],
          imageinfo: [{ width: 120, height: 80, url: "https://x/A.png" }],
        })) },
      })
    })
    const info = await cliente.infoArchivos(archivos)
    assert.equal(info.size, 50)
    assert.equal(info.has(archivos[50]), false)
    assert.deepEqual(info.get(archivos[0]), {
      categorias: ["Mapas", "Rutas"], usadoEn: ["Ruta 1", "Ruta 2"], ancho: 120, alto: 80, url: "https://x/A.png",
    })
    assert.deepEqual(await nuevoCliente().infoArchivos(archivos.slice(48)), new Map([...info].slice(48)))
    assert.equal(urls.length, 3)
  })

  it("urlsImagenes devuelve url o null y cachea", async () => {
    const cliente = nuevoCliente(() =>
      json({
        query: {
          pages: [
            { title: "Archivo:A.png", imageinfo: [{ url: "https://x/A.png" }] },
            { title: "Archivo:B.png", missing: true },
          ],
        },
      }),
    )
    const urlsImg = await cliente.urlsImagenes(["A.png", "Archivo:B.png"])
    assert.equal(urlsImg.get("A.png"), "https://x/A.png")
    assert.equal(urlsImg.get("B.png"), null)
    await cliente.urlsImagenes(["A.png", "B.png"])
    assert.equal(urls.length, 1)
  })

  it("descargarImagen escribe una vez y luego existe", async () => {
    const cliente = nuevoCliente(() => new Response(new Uint8Array([1, 2, 3])))
    const destino = path.join(dirCache, "salida", "a.png")
    assert.equal(await cliente.descargarImagen("https://x/a.png", destino), "descargada")
    assert.equal(await cliente.descargarImagen("https://x/a.png", destino), "existia")
    assert.equal(urls.length, 1)
  })

  it("toda petición lleva el User-Agent", async () => {
    const cliente = nuevoCliente((url) => (url.searchParams.get("list") ? json({ query: {} }) : respuestaPaginas(url)))
    await cliente.obtenerPaginas(titulos(60))
    await cliente.miembrosCategoria("X")
    assert.equal(cabeceras.length, 3)
    for (const h of cabeceras) {
      assert.equal(h["User-Agent"], USER_AGENT)
    }
  })
})
