import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"
import { normalizarTitulo } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { extraerPokemon } from "./extraer"

const FIXTURES = path.join(__dirname, "fixtures")
const archivo = (titulo: string) => path.join(FIXTURES, titulo.replace(/[^\p{L}\p{N}]/gu, "_") + ".wikitext")

/** Cliente que sirve las fixtures; lo que no tiene, no existe. */
function clienteFalso(): Cliente {
  return {
    obtenerPaginas: async (titulos: string[]) => {
      const m = new Map<string, PaginaCache>()
      for (const t of titulos) {
        m.set(
          normalizarTitulo(t),
          existsSync(archivo(t))
            ? { pedido: t, titulo: t, pageid: 1, revid: 7, timestamp: "2026-01-01T00:00:00Z", wikitext: readFileSync(archivo(t), "utf8") }
            : { pedido: t, titulo: t, falta: true },
        )
      }
      return m
    },
    peticiones: () => 0,
  } as unknown as Cliente
}

let dir: string
let resultado: { peticiones: number; pokemon: number; movimientos: number }
const leer = async <T>(...partes: string[]) => JSON.parse(await readFile(path.join(dir, ...partes), "utf8")) as T

before(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "wikidex-extraer-"))
  await mkdir(path.join(dir, "data", "pokemon"), { recursive: true })
  await writeFile(path.join(dir, "data", "pokemon", "sobrante.json"), "{}")
  resultado = await extraerPokemon({
    sinModelos: true,
    cliente: clienteFalso(),
    listas: {
      pokemon: ["Charmander", "Charmeleon", "Charizard"],
      movimientos: ["Lanzallamas", "Mordida/Mordisco"],
      objetos: [],
      lugares: [],
      eventos: [],
    },
    dirCsv: path.join(FIXTURES, "pokeapi"),
    dirData: path.join(dir, "data"),
    dirInforme: path.join(dir, "data-report"),
  })
})
after(() => rm(dir, { recursive: true, force: true }))

test("escribe los Pokémon, los movimientos y los índices", async () => {
  assert.deepEqual(resultado, { peticiones: 0, pokemon: 3, movimientos: 2 })
  const charmander = await leer<{ slug: string; nacional: number; fuente: { titulo: string; revid: number } }>("data", "pokemon", "charmander.json")
  assert.equal(charmander.nacional, 4)
  assert.deepEqual(charmander.fuente, { titulo: "Charmander", revid: 7 })
  const indice = await leer<{ slug: string }[]>("data", "pokemon.json")
  assert.deepEqual(indice.map((p) => p.slug), ["charmander", "charmeleon", "charizard"])
  const movs = await leer<{ slug: string }[]>("data", "movimientos.json")
  assert.deepEqual(movs.map((m) => m.slug), ["lanzallamas", "mordisco"])
  const mt = await leer<Record<string, unknown[]>>("data", "mt.json")
  // Solo se resuelven los dos movimientos de la lista de prueba.
  assert.deepEqual(mt["4-dppt"], [["MT35", "lanzallamas"]])
  assert.deepEqual(mt["2"], [])
})

test("borra el .json que sobra y no deja temporales", async () => {
  assert.deepEqual((await readdir(path.join(dir, "data", "pokemon"))).sort(), ["charizard.json", "charmander.json", "charmeleon.json"])
  assert.ok(!(await readdir(path.join(dir, "data"))).some((f) => f.endsWith(".tmp")))
})

test("lo que el cliente no tiene no rompe: subpáginas inexistentes y movimientos sin resolver", async () => {
  const informe = await readFile(path.join(dir, "data-report", "pokemon.md"), "utf8")
  assert.match(informe, /### Subpáginas que no existen \([1-9]/)
  assert.match(informe, /Modelos: desactivados/)
  // Las subpáginas de Charmander que sí están dan nivel; el resto, sin_datos_en_origen.
  const charmander = await leer<{ movimientos: Record<string, { nivel?: unknown } | { estado: string }> }>("data", "pokemon", "charmander.json")
  assert.ok(Array.isArray((charmander.movimientos.rubi as { nivel: unknown }).nivel))
  assert.match(await readFile(path.join(dir, "data-report", "conflictos.md"), "utf8"), /## Pokédex regional: corregido con PokeAPI/)
  assert.match(await readFile(path.join(dir, "data-report", "muestra-pokemon.html"), "utf8"), /Muestra de pokemon/)
  assert.match(await readFile(path.join(dir, "data-report", "muestra-movimientos.html"), "utf8"), /Muestra de movimientos/)
})

test("el aprendizaje inverso llega al movimiento", async () => {
  const lanzallamas = await leer<{ aprenden: Record<string, { nivel: [string, number][] } | { igualQue: string } | { estado: string }> }>(
    "data", "movimientos", "lanzallamas.json",
  )
  assert.deepEqual(lanzallamas.aprenden.rojo, { nivel: [["charmander", 38]], mt: [], huevo: [], tutor: [] })
  assert.deepEqual(lanzallamas.aprenden.azul, { igualQue: "rojo" })
  assert.deepEqual(lanzallamas.aprenden.colosseum, { estado: "sin_datos_en_origen" })
})

test("sin --sin-modelos pregunta a los modelos y, si no responden, deja los datos sin estructurar", async () => {
  const dir2 = await mkdtemp(path.join(os.tmpdir(), "wikidex-extraer-modelos-"))
  try {
    let llamadas = 0
    // "[]" no trae ninguna respuesta: nada se guarda en la caché de modelos y todo queda como sin respuesta.
    const r = await extraerPokemon({
      cliente: clienteFalso(),
      ejecutarModelo: async () => (llamadas++, "[]"),
      listas: { pokemon: ["Charmander"], movimientos: ["Lanzallamas"], objetos: [], lugares: [], eventos: [] },
      dirCsv: path.join(FIXTURES, "pokeapi"),
      dirData: path.join(dir2, "data"),
      dirInforme: path.join(dir2, "data-report"),
    })
    assert.equal(r.pokemon, 1)
    assert.ok(llamadas > 0)
    const informe = await readFile(path.join(dir2, "data-report", "pokemon.md"), "utf8")
    assert.match(informe, /Modelos: activados/)
    assert.match(informe, /obtencion: [1-9]\d* consultas, 0 resueltas por el modelo/)
  } finally {
    await rm(dir2, { recursive: true, force: true })
  }
})
