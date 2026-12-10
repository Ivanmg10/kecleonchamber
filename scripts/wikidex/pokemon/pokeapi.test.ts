import assert from "node:assert/strict"
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"
import {
  ARCHIVOS, cargarPokeApi, descargarCsv, generacionForma, idPokemon, leerCsv, numeroRegional, ordenVersionForma, POKEDEX_JUEGO,
  spriteObjeto, spriteObjetoIngles, variantes,
} from "./pokeapi"

const DIR = path.join(__dirname, "fixtures", "pokeapi")

test('leerCsv: comillas, "" y saltos dentro de comillas', () => {
  const filas = leerCsv('a,b,c\r\n1,"x, y","di ""hola"""\n2,"línea 1\nlínea 2",\n')
  assert.deepEqual(filas, [
    { a: "1", b: "x, y", c: 'di "hola"' },
    { a: "2", b: "línea 1\nlínea 2", c: "" },
  ])
})

test("fixtures de PokeAPI: todos los archivos, con su cabecera", async () => {
  for (const n of ARCHIVOS) assert.ok((await readFile(path.join(DIR, `${n}.csv`), "utf8")).length > 10, n)
})

test("variantes: unown da su forma B y no la de por defecto", async () => {
  const api = await cargarPokeApi(DIR)
  const v = variantes(api, 201)
  assert.ok(v.some((x) => x.sprite === "201-b"))
  assert.ok(!v.some((x) => x.sprite === "201-a"))
  assert.equal(v.find((x) => x.sprite === "201-b")?.nombre, "B")
  assert.deepEqual(variantes(api, 4), [])
})

test("spriteObjeto", async () => {
  const api = await cargarPokeApi(DIR)
  assert.equal(spriteObjeto(api, "Piedra Trueno"), "thunder-stone")
  assert.equal(spriteObjeto(api, "piedra agua"), "water-stone")
  assert.equal(spriteObjeto(api, "Objeto inventado"), null)
})

test("spriteObjeto: alias de Revestimiento Metálico", async () => {
  const api = await cargarPokeApi(DIR)
  assert.equal(spriteObjeto(api, "Revestimiento Metálico"), "metal-coat")
  assert.equal(spriteObjeto(api, "revestimiento metálico"), "metal-coat")
})

test("sprites de objetos: menor id, prefijo de baya, inglés y alias prioritarios", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "wikidex-nombres-objetos-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await cp(DIR, dir, { recursive: true })
  await writeFile(path.join(dir, "items.csv"), [
    "id,identifier", "4,poke-ball", "2220,lapoke-ball", "126,oran-berry", "92,nugget",
    "2000,nugget-nuevo", "1000,griseous-core",
  ].join("\n"))
  await writeFile(path.join(dir, "item_names.csv"), [
    "item_id,local_language_id,name", "4,7,Poké Ball", "2220,7,Poké Ball", "126,7,Baya Aranja",
    "2000,9,Nugget", "92,9,Nugget", "1000,7,Gran griseosfera",
  ].join("\n"))
  const api = await cargarPokeApi(dir)
  assert.equal(spriteObjeto(api, "Poké Ball"), "poke-ball")
  assert.equal(spriteObjeto(api, "Aranja"), "oran-berry")
  assert.equal(spriteObjetoIngles(api, "Nugget"), "nugget")
  assert.equal(spriteObjeto(api, "Squirgadera"), "squirt-bottle")
  assert.equal(spriteObjeto(api, "Gran griseosfera"), "griseous-orb")
  assert.equal(spriteObjeto(api, "Parte de Cío 1"), null)
})

test("id, generación y orden de las formas", async () => {
  const api = await cargarPokeApi(DIR)
  assert.equal(idPokemon(api, "deoxys-attack"), 10001)
  assert.equal(idPokemon(api, "no-existe"), null)
  assert.equal(generacionForma(api, "deoxys-attack"), 3)
  assert.equal(ordenVersionForma(api, "deoxys-attack"), 11)
  assert.equal(generacionForma(api, "rotom-heat"), 4)
  assert.equal(generacionForma(api, "no-existe"), null)
})

test("numeroRegional y POKEDEX_JUEGO", async () => {
  const api = await cargarPokeApi(DIR)
  assert.equal(numeroRegional(api, 426, 9), 209)
  assert.equal(numeroRegional(api, 494, 9), 0)
  assert.equal(numeroRegional(api, 24, 7), 51)
  assert.equal(numeroRegional(api, 24, 8), null)
  assert.equal(POKEDEX_JUEGO.heartgold, 7)
  assert.equal(POKEDEX_JUEGO.blanco2, 9)
})

test("descargarCsv: solo los que faltan, con reintentos", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "wikidex-pokeapi-"))
  const urls: string[] = []
  const esperas: number[] = []
  let fallos = 1
  const falso = (async (url: string) => {
    urls.push(url)
    if (url.endsWith("/items.csv") && fallos-- > 0) return new Response("", { status: 503 })
    return new Response("id\n1\n", { status: 200 })
  }) as unknown as typeof fetch
  const dormir = async (ms: number) => void esperas.push(ms)
  assert.equal(await descargarCsv({ dir, fetch: falso, dormir }), ARCHIVOS.length)
  assert.equal(urls.length, ARCHIVOS.length + 1)
  assert.ok(urls.some((url) => url.endsWith("/item_categories.csv")))
  assert.ok(urls[0].startsWith("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/"))
  assert.equal(esperas.filter((e) => e === 2000).length, ARCHIVOS.length - 1)
  assert.ok(esperas.includes(5000))
  assert.equal(await descargarCsv({ dir, fetch: falso, dormir }), 0)
  assert.equal(urls.length, ARCHIVOS.length + 1)
})
