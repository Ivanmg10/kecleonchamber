import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import type { Cliente } from "../client"
import { descargarImagenes, rutaPublica, rutasPublicas } from "./imagenes"

test("rutaPublica normaliza el nombre y pone la extensión en minúsculas", () => {
  assert.equal(rutaPublica("Ruta 104.png"), "/wikidex/lugares/ruta-104.png")
  assert.equal(rutaPublica("Ciudad Férrica (DP).GIF"), "/wikidex/lugares/ciudad-ferrica-dp.gif")
})

test("descargarImagenes consulta una vez, reutiliza archivos y registra los fallos", async (t) => {
  const dirPublic = await mkdtemp(path.join(tmpdir(), "wikidex-lugares-"))
  t.after(() => rm(dirPublic, { recursive: true, force: true }))
  const rutaNueva = "/wikidex/lugares/ruta-104.png"
  const rutaExistente = "/wikidex/lugares/ruta-104-mapa.gif"
  const destinoNuevo = path.join(dirPublic, rutaNueva)
  const destinoExistente = path.join(dirPublic, rutaExistente)
  await mkdir(path.dirname(destinoExistente), { recursive: true })
  await writeFile(destinoExistente, "mapa")

  const consultas: string[][] = []
  const descargas: [string, string][] = []
  const cliente: Cliente = {
    obtenerPaginas: async () => { throw new Error("Consulta inesperada de páginas") },
    miembrosCategoria: async () => { throw new Error("Consulta inesperada de categorías") },
    peticiones: () => 0,
    deCache: () => 0,
    urlsImagenes: async (archivos) => {
      consultas.push(archivos)
      return new Map([
        ["Ruta 104.png", "https://ejemplo.test/ruta.png"],
        ["Sin URL.png", null],
        ["Error.png", "https://ejemplo.test/error.png"],
        ["Ruta 104 mapa.gif", "https://ejemplo.test/mapa.gif"],
      ])
    },
    descargarImagen: async (url, destino) => {
      descargas.push([url, destino])
      if (url.endsWith("/error.png")) throw new Error("Error de descarga")
      if (url.endsWith("/mapa.gif")) return "existia"
      await writeFile(destino, "ruta")
      return "descargada"
    },
  }

  const nombres = ["Ruta 104.png", "Sin URL.png", "Error.png", "Ruta 104 mapa.gif"]
  const resultado = await descargarImagenes(cliente, [...nombres, "Ruta 104.png", "Sin URL.png"], { dirPublic })
  assert.deepEqual(consultas, [nombres])
  assert.deepEqual(descargas, [
    ["https://ejemplo.test/ruta.png", destinoNuevo],
    ["https://ejemplo.test/error.png", path.join(dirPublic, "/wikidex/lugares/error.png")],
    ["https://ejemplo.test/mapa.gif", destinoExistente],
  ])
  assert.deepEqual(resultado, {
    rutas: new Map([["Ruta 104.png", rutaNueva], ["Ruta 104 mapa.gif", rutaExistente]]),
    fallos: ["Sin URL.png", "Error.png"],
  })
  assert.equal(await readFile(destinoNuevo, "utf8"), "ruta")
  assert.equal(await readFile(destinoExistente, "utf8"), "mapa")
})

test("dos archivos con la misma ruta pública llevan sufijo y los demás no", () => {
  const rutas = rutasPublicas(["Ciudad porcelana.png", "Ciudad Porcelana.png", "Ruta 1.png"])
  assert.equal(rutas.get("Ruta 1.png"), "/wikidex/lugares/ruta-1.png")
  const [a, b] = [rutas.get("Ciudad porcelana.png")!, rutas.get("Ciudad Porcelana.png")!]
  assert.notEqual(a, b)
  for (const ruta of [a, b]) assert.match(ruta, /^\/wikidex\/lugares\/ciudad-porcelana-[0-9a-f]{6}\.png$/)
})
