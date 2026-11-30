import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { before, test } from "node:test"
import type { DatosGen, Pokemon, Stats } from "../../../data/tipos"
import { parsearEspecie, stats1 } from "./especie"
import type { DatosEspecie, EntradaEspecie } from "./especie"
import { cargarPokeApi } from "./pokeapi"
import type { PokeApi } from "./pokeapi"
import { nuevoContexto } from "./respuestas"
import type { Contexto } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
let api: PokeApi
let gen1: ReturnType<typeof stats1>
before(async () => {
  api = await cargarPokeApi(path.join(__dirname, "fixtures", "pokeapi"))
  gen1 = stats1(fixture("Lista_de_Pokémon_con_sus_características_base_en_la_primera_generación"))
})

function parsear(titulo: string, ctx: Contexto = nuevoContexto()): { r: DatosEspecie; ctx: Contexto } {
  const e: EntradaEspecie = { titulo, revid: 7, wikitext: fixture(titulo) }
  return { r: parsearEspecie(e, ctx, api, gen1), ctx }
}
const de = (r: DatosEspecie, slug: string) => r.pokemon.find((p) => p.slug === slug)!
const gen = (p: Pick<Pokemon, "porGen">, g: 1 | 2 | 3 | 4 | 5) => p.porGen[String(g) as "1"]
function datos(p: Pick<Pokemon, "porGen">, g: 1 | 2 | 3 | 4 | 5): DatosGen {
  const d = gen(p, g)
  assert.ok(!("estado" in d), JSON.stringify(d))
  return d
}
function stats(p: Pick<Pokemon, "porGen">, g: 1 | 2 | 3 | 4 | 5): Stats {
  const s = datos(p, g).stats
  assert.ok(!("estado" in s), JSON.stringify(s))
  return s
}

test("stats1: Gen I por nacional", () => {
  assert.equal(gen1.size, 151)
  assert.deepEqual(gen1.get(4), { ps: 39, ataque: 52, defensa: 43, velocidad: 65, especial: 50 })
})

test("Charmander", () => {
  const { r, ctx } = parsear("Charmander")
  assert.equal(r.pokemon.length, 1)
  const p = r.pokemon[0]
  assert.equal(p.nacional, 4)
  assert.equal(p.categoria, "Lagartija")
  assert.equal(p.forma, null)
  assert.deepEqual(p.formas, [])
  assert.equal(p.sprite, "4")
  assert.equal(p.generacion, 1)
  assert.deepEqual(p.fuente, { titulo: "Charmander", revid: 7 })
  assert.deepEqual(stats(p, 1), { ps: 39, ataque: 52, defensa: 43, velocidad: 65, especial: 50 })
  const g3 = datos(p, 3)
  assert.equal(stats(p, 3).ataqueEsp, 60)
  assert.deepEqual(g3.tipos, ["fuego"])
  assert.deepEqual(g3.habilidades, [{ nombre: "Mar Llamas", oculta: false }])
  assert.deepEqual(datos(p, 5).habilidades, [{ nombre: "Mar Llamas", oculta: false }, { nombre: "Poder Solar", oculta: true }])
  assert.equal(datos(p, 1).habilidades, null)
  assert.equal(datos(p, 1).gruposHuevo, null)
  assert.deepEqual(datos(p, 2).gruposHuevo, ["monstruo", "dragon"])
  assert.deepEqual(p.sexo, { macho: 87.5, hembra: 12.5 })
  assert.equal(p.peso, 8.5)
  assert.equal(p.regional.oro, 229)
  assert.equal(p.regional.heartgold, 234)
  assert.equal(p.regional.rojo, 4)
  assert.equal(p.regional.diamante, undefined)
  assert.equal(ctx.pendientes.length, 0)
})

test("Pikachu: stats por rango", () => {
  const p = parsear("Pikachu").r.pokemon[0]
  assert.equal(p.forma, null)
  assert.equal(stats(p, 5).defensa, 30)
  assert.equal(stats(p, 1).especial, 50)
})

test("Clefairy: el tipo hada sale de la nota con la regex, sin modelo", () => {
  const { r, ctx } = parsear("Clefairy")
  const p = r.pokemon[0]
  assert.deepEqual(datos(p, 5).tipos, ["normal"])
  assert.deepEqual(datos(p, 1).tipos, ["normal"])
  assert.deepEqual(datos(p, 3).habilidades?.map((h) => h.nombre), ["Gran Encanto"])
  assert.equal(ctx.pendientes.length, 0)
  assert.ok(ctx.porRegex >= 2)
})

test("Magnemite: el tipo Acero llega en la Gen II", () => {
  const p = parsear("Magnemite").r.pokemon[0]
  assert.deepEqual(datos(p, 1).tipos, ["electrico"])
  assert.deepEqual(datos(p, 2).tipos, ["electrico", "acero"])
  assert.equal(p.regional.platino, 178)
  assert.equal(p.regional.diamante, undefined)
})

test("Eevee: la habilidad doble llega en la Gen IV", () => {
  const p = parsear("Eevee").r.pokemon[0]
  assert.deepEqual(datos(p, 3).habilidades?.map((h) => h.nombre), ["Fuga"])
  assert.deepEqual(datos(p, 4).habilidades?.map((h) => h.nombre), ["Fuga", "Adaptable"])
})

test("Dratini: grupo huevo con número", () => {
  assert.deepEqual(datos(parsear("Dratini").r.pokemon[0], 5).gruposHuevo, ["agua-1", "dragon"])
})

test("Deoxys: cuatro formas", () => {
  const { r } = parsear("Deoxys")
  assert.deepEqual(r.pokemon.map((p) => p.slug), ["deoxys", "deoxys-ataque", "deoxys-defensa", "deoxys-velocidad"])
  const a = de(r, "deoxys-ataque")
  assert.equal(a.forma, "Forma ataque")
  assert.equal(a.especie, "deoxys")
  assert.equal(a.nacional, 386)
  assert.equal(a.sprite, "10001")
  assert.deepEqual(a.formas.map((f) => f.slug), ["deoxys", "deoxys-ataque", "deoxys-defensa", "deoxys-velocidad"])
  assert.deepEqual(datos(a, 4).stats, { ps: 50, ataque: 180, defensa: 20, velocidad: 150, ataqueEsp: 180, defensaEsp: 20 })
  assert.deepEqual(gen(a, 1), { estado: "no_disponible" })
  assert.deepEqual(gen(a, 2), { estado: "no_disponible" })
  assert.equal(de(r, "deoxys").sprite, "386")
  assert.deepEqual(de(r, "deoxys").regional.rubi, 202)
  assert.deepEqual(a.regional, {})
})

test("Wormadam: tipos por tronco", () => {
  const { r } = parsear("Wormadam")
  assert.deepEqual(datos(de(r, "wormadam-arena"), 4).tipos, ["bicho", "tierra"])
  assert.deepEqual(datos(de(r, "wormadam"), 4).tipos, ["bicho", "planta"])
  assert.deepEqual(datos(de(r, "wormadam-basura"), 5).tipos, ["bicho", "acero"])
  assert.equal(de(r, "wormadam").categoria, "Larva")
})

test("Rotom: tipos por rango, stats por bloque y gen de la forma", () => {
  const { r } = parsear("Rotom")
  const calor = de(r, "rotom-calor")
  assert.deepEqual(datos(calor, 4).tipos, ["electrico", "fantasma"])
  assert.deepEqual(datos(calor, 5).tipos, ["electrico", "fuego"])
  assert.deepEqual(datos(calor, 5).stats, { ps: 50, ataque: 65, defensa: 107, velocidad: 86, ataqueEsp: 105, defensaEsp: 107 })
  assert.deepEqual(datos(de(r, "rotom"), 5).stats, { ps: 50, ataque: 50, defensa: 77, velocidad: 91, ataqueEsp: 95, defensaEsp: 77 })
  assert.deepEqual(datos(de(r, "rotom"), 5).tipos, ["electrico", "fantasma"])
  assert.deepEqual(gen(calor, 3), { estado: "no_disponible" })
  assert.deepEqual(r.pokemon.map((p) => p.slug), ["rotom", "rotom-calor", "rotom-lavado", "rotom-frio", "rotom-ventilador", "rotom-corte"])
})

test("Giratina: habilidades y medidas por forma", () => {
  const { r } = parsear("Giratina")
  assert.deepEqual(datos(de(r, "giratina-origen"), 4).habilidades, [{ nombre: "Levitación", oculta: false }])
  assert.deepEqual(datos(de(r, "giratina"), 5).habilidades, [{ nombre: "Presión", oculta: false }, { nombre: "Telepatía", oculta: true }])
  assert.equal(de(r, "giratina").peso, 750)
  assert.equal(de(r, "giratina-origen").peso, 650)
  assert.equal(de(r, "giratina-origen").altura, 6.9)
  assert.equal(de(r, "giratina-origen").sprite, "10007")
})

test("Kyurem: altura por forma", () => {
  const { r } = parsear("Kyurem")
  assert.equal(de(r, "kyurem-negro").altura, 3.3)
  assert.equal(de(r, "kyurem-blanco").altura, 3.6)
  assert.equal(de(r, "kyurem").altura, 3)
  assert.deepEqual(datos(de(r, "kyurem-negro"), 5).habilidades, [{ nombre: "Terravoltaje", oculta: false }])
  assert.equal(stats(de(r, "kyurem-negro"), 5).ataque, 170)
})

test("una nota que la regex no resuelve va al modelo; con respuesta se aplica y sin ella queda sin resolver", () => {
  const rara = fixture("Clefairy").replace(
    "Se le cambió el [[tipo Normal]] al tipo hada a partir de la [[sexta generación]]",
    "El tipo Normal pasó a hada, en la cuarta y la quinta generación era distinto",
  )
  const e: EntradaEspecie = { titulo: "Clefairy", revid: 1, wikitext: rara }
  const sin = nuevoContexto()
  const hoy = parsearEspecie(e, sin, api, gen1).pokemon[0]
  const pend = sin.pendientes.find((p) => p.tipo === "nota" && p.entrada.campo === "tipos")
  assert.ok(pend)
  assert.equal(sin.avisos.length, 1)
  assert.deepEqual(datos(hoy, 2).tipos, ["hada"])
  const con = nuevoContexto(new Map([[pend.id, [{ desde: 1, hasta: 5, valor: ["normal"] }]]]))
  const p = parsearEspecie(e, con, api, gen1).pokemon[0]
  assert.deepEqual(datos(p, 2).tipos, ["normal"])
  assert.equal(con.avisos.length, 0)
})

test("Meditite: «En todos los juegos excepto…» es un título neutro y «En Leyendas…» sigue descartado", () => {
  const p = parsear("Meditite").r.pokemon[0]
  assert.deepEqual(stats(p, 3), { ps: 30, ataque: 40, defensa: 55, velocidad: 60, ataqueEsp: 40, defensaEsp: 55 })
  assert.equal(stats(p, 5).ataque, 40)
})

test("Medicham: «Características habituales» es neutro y la Mega queda fuera", () => {
  const p = parsear("Medicham").r.pokemon[0]
  assert.deepEqual(stats(p, 3), { ps: 60, ataque: 60, defensa: 75, velocidad: 80, ataqueEsp: 60, defensaEsp: 75 })
  assert.deepEqual(stats(p, 5), stats(p, 3))
})
