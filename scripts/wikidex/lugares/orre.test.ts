import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { enJuego, JUEGOS_PRINCIPALES } from "../../../data/enJuego"
import type { Lugar, LugarIndice } from "../../../data/tipos"
import { crearCliente } from "../client"
import type { PaginaCache } from "../client"
import { slug } from "../comun"
import { juegosDeTitulo, precioDe, REGION_JUEGOS } from "./comun"
import { leerEncuentros } from "./encuentros"
import { leerEntrenadores } from "./entrenadores"
import { extraerLugares } from "./extraer"

const contexto = (titulo: string) => ({
  titulo, juegosDelLugar: REGION_JUEGOS.aura, resolverPokemon: slug,
  resolverMovimiento: (nombre: string) => nombre === "Ataque oscuro" ? null : slug(nombre), avisos: [],
})
const fixture = (titulo: string) =>
  readFile(path.join(__dirname, "../fixtures", titulo.replace(/[^\p{L}\p{N}]/gu, "_") + ".wikitext"), "utf8")

test("reconoce los títulos de Orre y sigue excluyendo los remakes de Gen VI", () => {
  for (const [juego, titulos] of [
    ["colosseum", ["Pokémon Colosseum", "En Pokémon Colosseum", "[[Pokémon Colosseum]]"]],
    ["xd", ["Pokémon XD: Tempestad oscura", "Pokémon XD: Tempestad Oscura", "En Pokémon XD: Tempestad Oscura", "Pokémon XD"]],
  ] as const) {
    for (const titulo of titulos) assert.deepEqual(juegosDeTitulo(titulo, REGION_JUEGOS.aura), [juego], titulo)
  }
  assert.deepEqual(juegosDeTitulo("Pokémon Rubí Omega", REGION_JUEGOS.aura), [])
})

test("lee precios en Pokévales con o sin enlace y separador de miles", () => {
  assert.deepEqual(precioDe("1500 [[Pokévale]]s"), { precio: 1500, moneda: "pv", texto: "1500 Pokévales" })
  assert.deepEqual(precioDe("10.000 [[Pokévale]]s"), { precio: 10000, moneda: "pv", texto: "10.000 Pokévales" })
  assert.equal(precioDe("4500 Pokévales").moneda, "pv")
})

test("GenEntr separa los equipos de Pueblo Pirita y distingue los Pokémon oscuros", async () => {
  const entrenadores = leerEntrenadores(await fixture("Pueblo Pirita"), contexto("Pueblo Pirita"))
  const colosseum = entrenadores.get("colosseum") ?? []
  const xd = entrenadores.get("xd") ?? []
  const cail = colosseum.find(({ clase, dinero, equipo }) =>
    clase === "Granuja Cail" && dinero === 528 && equipo.some(({ slug, oscuro }) => slug === "furret" && oscuro))
  const furret = cail?.equipo.find(({ slug }) => slug === "furret")
  assert.equal(furret?.nivel, 33)
  assert.deepEqual(furret?.movimientos[0], { slug: null, nombre: "Ataque oscuro" })
  assert(xd.length > 0)
  for (const entrenador of xd) assert(!colosseum.includes(entrenador))
})

test("lee los nueve encuentros de las tres zonas del Poké espacio", async () => {
  const texto = await fixture("Poké espacio")
  const encuentros = leerEncuentros(texto, { ...contexto("Poké espacio"), juegosDelLugar: ["xd"] }).get("xd")
  assert.equal(encuentros?.length, 9)
  assert.deepEqual(encuentros?.[0], {
    slug: "sandshrew", nombre: "Sandshrew", metodo: "poke-espacio", momento: null, cana: null,
    nivel: { min: 10, max: 23 }, nivelTexto: "10 - 23", porcentaje: 50, porcentajeTexto: "50%",
    condicion: "Poké espacio Roca",
  })
})

test("extrae Aura, separa las tiendas y reconoce XD en el enlace introductorio de Club Krabby", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-orre-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const titulos = ["Pueblo Pirita", "Poké espacio", "Monte Batalla", "Isla Tempesta", "Club Krabby"]
  const paginas = new Map<string, PaginaCache>()
  for (const titulo of titulos) {
    paginas.set(titulo, { pedido: titulo, titulo, pageid: paginas.size + 1, revid: 123, timestamp: "", wikitext: await fixture(titulo) })
  }
  await mkdir(path.join(dir, "movimientos"))
  await writeFile(path.join(dir, "pokemon.json"), await readFile(path.join(__dirname, "../../../data/pokemon.json")))
  const cliente = crearCliente({ dirCache: path.join(dir, "cache"), fetch: async () => { throw new Error("Petición inesperada") } })
  await extraerLugares({
    dirData: dir, dirInforme: dir, dirPublic: dir, sinImagenes: true, cliente, paginas,
    aliasObjetos: new Map(),
    spriteObjeto: () => null,
    listas: { lugares: [], pokemon: [], movimientos: [], objetos: [], eventos: [] },
    categorias: { "Lugares de Aura": titulos },
  })
  const leer = async <T>(archivo: string): Promise<T> => JSON.parse(await readFile(path.join(dir, archivo), "utf8")) as T
  const indice = await leer<LugarIndice[]>("lugares.json")
  assert.equal(indice.length, 5)
  for (const lugar of indice) assert.deepEqual(lugar.regiones, ["aura"])
  for (const slug of ["isla-tempesta", "poke-espacio", "club-krabby"]) {
    assert.deepEqual(indice.find((lugar) => lugar.slug === slug)?.juegos, ["xd"])
  }
  const espacio = await leer<Lugar>("lugares/poke-espacio.json")
  assert.deepEqual(espacio.encuentros.colosseum, { estado: "no_disponible" })
  assert.equal(espacio.encuentros["battle-revolution"], undefined)
  assert.equal(espacio.encuentros.xd instanceof Array && espacio.encuentros.xd.length, 9)
  for (const juego of JUEGOS_PRINCIPALES) assert.deepEqual(espacio.encuentros[juego], { estado: "no_disponible" })
  const monte = await leer<Lugar>("lugares/monte-batalla.json")
  for (const [juego, nombre, precio] of [["colosseum", "MT32", 1500], ["xd", "MT30", 4500]] as const) {
    const tiendas = enJuego(monte.tiendas, juego)
    assert(Array.isArray(tiendas) && tiendas.some(({ articulos }) =>
      articulos.some((articulo) => articulo.nombre === nombre && articulo.precio === precio && articulo.moneda === "pv")))
  }
  assert.equal(cliente.peticiones(), 0)
})
