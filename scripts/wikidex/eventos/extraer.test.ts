import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import type { Evento } from "../../../data/tipos"
import { crearCliente } from "../client"
import type { PaginaCache } from "../client"
import { EVENTOS } from "../listas"
import { extraerEventos } from "./extraer"
import type { EntradaEvento } from "./respuestas"

test("extrae con fichas de página, respuestas válidas e inválidas y sin red", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-eventos-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const dirData = path.join(dir, "data")
  const dirInforme = path.join(dir, "informe")
  await mkdir(path.join(dirData, "movimientos"), { recursive: true })
  await writeFile(path.join(dirData, "pokemon.json"), JSON.stringify([
    { slug: "empoleon", nombre: "Empoleon" },
    { slug: "zorua", nombre: "Zorua" },
  ]))
  const movimientos = ["hidrobomba", "rayo hielo", "acua jet", "hierba lazo"]
  const indice = movimientos.map((nombre) => ({ slug: nombre.replaceAll(" ", "-"), nombre }))
  await writeFile(path.join(dirData, "movimientos.json"), JSON.stringify(indice))
  for (const mov of indice) {
    const detalle = { ...mov, fuente: { titulo: mov.nombre, revid: 1 }, nombrePorGen: {} }
    await writeFile(path.join(dirData, "movimientos", mov.slug + ".json"), JSON.stringify(detalle))
  }

  const zorua = "Evento de Zorua en Pokémon Negro y Pokémon Blanco"
  const paginas = new Map<string, PaginaCache>()
  for (const [i, titulo] of [...EVENTOS, zorua, "Evento Wi-Fi"].entries()) {
    const fixture = titulo.replace(/[^\p{L}\p{N}]/gu, "_") + ".wikitext"
    const wikitext = (await readFile(new URL(`../fixtures/${fixture}`, import.meta.url), "utf8")).replace(/\r/g, "")
    paginas.set(titulo, { pedido: titulo, titulo, pageid: i + 1, revid: i + 1, timestamp: "", wikitext })
  }
  const cliente = crearCliente({ fetch: async () => assert.fail("La prueba debe funcionar sin red") })
  const listas = { pokemon: [], movimientos: [], objetos: ["Gloriabola/Gloria Ball"], lugares: [], eventos: [...EVENTOS] }
  const ejecutarModelo = t.mock.fn(async (_modelo: string, prompt: string) => {
    const tareas = JSON.parse(prompt.split("\n").at(-1)!) as { id: string; entrada: EntradaEvento }[]
    const pokemon = {
      nombre: "Empoleon", variocolor: false, nivel: 100, sexo: "macho", ball: "Gloria Ball",
      objeto: null, eo: ["ＰＣＳ"], id: ["05153"], naturaleza: null, habilidad: [], movimientos, cinta: "cinta principal",
    }
    return JSON.stringify(tareas.flatMap(({ id, entrada }) => {
      if (entrada.nombre === "Empoleon 15to Aniversario Pokémon Center-Sapporo") return [{ id, pokemon: [pokemon] }]
      if (entrada.nombre === "Empoleon 15th Aniversario Pokémon Center-Sapporo") return [{ id, pokemon: [{ ...pokemon, nivel: 50 }] }]
      return []
    }))
  })
  const log = t.mock.method(console, "log", () => {})
  const leer = async () => JSON.parse(await readFile(path.join(dirData, "eventos.json"), "utf8")) as Evento[]

  await extraerEventos({ cliente, dirData, dirInforme, listas, paginas, ejecutarModelo })
  const eventos = await leer()
  assert.equal(eventos.length, 255)
  assert.equal(new Set(eventos.map(({ id }) => id)).size, 255)
  const celebi = eventos.find(({ nombre }) => nombre === "Celebi de Giovanni y Zorua")
  assert.ok(Array.isArray(celebi?.pokemon))
  assert.equal(celebi.pokemon[0].origen, "pagina")
  assert.deepEqual(celebi.fuentePagina, { titulo: zorua, revid: 4 })
  assert.ok(eventos.every(({ paginaDedicada }) => paginaDedicada !== "Evento Wi-Fi"))
  const empoleon = eventos.find(({ nombre }) => nombre.startsWith("Empoleon 15to"))
  assert.ok(Array.isArray(empoleon?.pokemon))
  assert.equal(empoleon.pokemon[0].origen, "modelo")
  assert.equal(empoleon.pokemon[0].nivelTexto, "100")
  assert.deepEqual(empoleon.pokemon[0].movimientos.map(({ slug }) => slug), indice.map(({ slug }) => slug))
  const invalido = eventos.find(({ nombre }) => nombre.startsWith("Empoleon 15th"))
  assert.ok(invalido)
  assert.deepEqual(invalido.pokemon, { estado: "sin_estructurar", texto: invalido.descripcion })
  const informe = await readFile(path.join(dirInforme, "eventos.md"), "utf8")
  const sinEstructurar = eventos.filter(({ pokemon }) => !Array.isArray(pokemon)).length
  assert.ok(informe.includes(`Eventos sin_estructurar: ${sinEstructurar}\n`))
  assert.match(informe, /Juegos fuera del catálogo \(2\)[\s\S]*Channel = Sí[\s\S]*Box = Sí/)
  assert.match(await readFile(path.join(dirInforme, "muestra-eventos.html"), "utf8"), /Muestra de eventos \(20 de 255\)/)
  assert.ok(ejecutarModelo.mock.callCount() > 0)
  ejecutarModelo.mock.resetCalls()

  await extraerEventos({ cliente, dirData, dirInforme, listas, paginas, ejecutarModelo, sinModelos: true })
  assert.equal(ejecutarModelo.mock.callCount(), 0)
  const pendiente = (await leer()).find(({ id }) => id === empoleon.id)
  assert.deepEqual(pendiente?.pokemon, { estado: "sin_estructurar", texto: empoleon.descripcion })
  assert.equal(cliente.peticiones(), 0)
  assert.ok(log.mock.calls.some(({ arguments: args }) => args[0] === "peticiones a WikiDex: 0"))
})
