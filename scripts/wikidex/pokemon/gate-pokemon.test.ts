import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { before, test } from "node:test"
import { enJuego } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { Marca, Pokemon } from "../../../data/tipos"
import { ejecutarGate, limpiarRegistro } from "../gate"
import { parsearEspecie, stats1 } from "./especie"
import { registrarPokemon } from "./gate-pokemon"
import { parsearObtencion } from "./obtencion"
import { cargarPokeApi } from "./pokeapi"
import { nuevoContexto } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
let charmander: Pokemon

before(async () => {
  const api = await cargarPokeApi(path.join(__dirname, "fixtures", "pokeapi"))
  const gen1 = stats1(fixture("Lista_de_Pokémon_con_sus_características_base_en_la_primera_generación"))
  const e = parsearEspecie({ titulo: "Charmander", revid: 1, wikitext: fixture("Charmander") }, nuevoContexto(), api, gen1).pokemon[0]
  const sinDatos = Object.fromEntries(JUEGOS.map((j) => [j.clave, { estado: "sin_datos_en_origen" } as Marca]))
  charmander = { ...e, evolucion: [], obtencion: null, movimientos: sinDatos as Pokemon["movimientos"], especiales: [] }
})

/** Registra el gate sobre `dir` y devuelve lo que imprime. */
async function correr(t: { mock: { method: (o: object, m: "log", f: () => void) => { mock: { calls: { arguments: unknown[] }[] } } } }, dir: string): Promise<string[]> {
  const log = t.mock.method(console, "log", () => {})
  limpiarRegistro()
  registrarPokemon(dir)
  await ejecutarGate()
  return log.mock.calls.map((c) => String(c.arguments[0]))
}

async function datosMinimos(pokemon: Pokemon): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "wikidex-gate-"))
  await mkdir(path.join(dir, "pokemon"), { recursive: true })
  await writeFile(path.join(dir, "pokemon.json"), JSON.stringify([{ slug: pokemon.slug, nacional: pokemon.nacional }]))
  await writeFile(path.join(dir, "movimientos.json"), "[]")
  await writeFile(path.join(dir, "mt.json"), JSON.stringify({}))
  await writeFile(path.join(dir, "pokemon", `${pokemon.slug}.json`), JSON.stringify(pokemon))
  return dir
}

test("sin data/pokemon.json hay una sola comprobación, con su mensaje", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "wikidex-gate-vacio-"))
  try {
    const salida = await correr(t, dir)
    assert.deepEqual(salida, [
      "✗ pokémon · datos",
      "  - falta data/pokemon.json: ejecuta npm run data:wikidex -- pokemon",
      "Gate: 1 errores en 1 comprobaciones",
    ])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("un hada en Gen 3 da error", async (t) => {
  const p = structuredClone(charmander)
  p.porGen["3"] = { ...(p.porGen["3"] as object), tipos: ["hada"] } as unknown as Pokemon["porGen"]["3"]
  const dir = await datosMinimos(p)
  try {
    const salida = await correr(t, dir)
    assert.ok(salida.includes("✗ pokémon · generaciones"))
    assert.ok(salida.includes("  - charmander · Gen 3: tipo hada"), salida.join("\n"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("un igualQue encadenado da error", async (t) => {
  const p = structuredClone(charmander)
  p.movimientos.azul = { igualQue: "amarillo" }
  p.movimientos.rojo = { igualQue: "azul" }
  const dir = await datosMinimos(p)
  try {
    const salida = await correr(t, dir)
    assert.ok(salida.includes("✗ pokémon · por juego"))
    assert.ok(salida.some((l) => l.includes("igualQue encadenado")), salida.join("\n"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("Jirachi: XD remite a Colosseum y el gate acepta igualQue", async (t) => {
  const ctx = nuevoContexto()
  const obtencion = parsearObtencion({ titulo: "Jirachi", revid: 1, wikitext: fixture("Jirachi") }, ctx, new Map(), 3)
  assert.deepEqual(obtencion.xd, { igualQue: "colosseum" })
  const colosseum = enJuego(obtencion, "colosseum")
  assert.ok("vias" in colosseum)
  assert.equal(colosseum.vias[0]?.metodo, "intercambio")
  assert.deepEqual(enJuego(obtencion, "xd"), colosseum)
  assert.ok(!ctx.pendientes.some(({ entrada }) => entrada.juego === JUEGOS.find(({ clave }) => clave === "xd")?.nombre))

  const dir = await datosMinimos({ ...charmander, obtencion })
  t.after(() => rm(dir, { recursive: true, force: true }))
  const salida = await correr(t, dir)
  assert.ok(!salida.includes("✗ pokémon · por juego"), salida.join("\n"))
})
