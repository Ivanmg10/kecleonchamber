import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { nombres, slug } from "../comun"
import { alias, enlaceMovimiento, parsearMovimiento, resolutor } from "./movimientos"
import { nuevoContexto, pedir } from "./respuestas"
import type { Tramo } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
const parsear = (titulo: string, archivo: string) => {
  const ctx = nuevoContexto()
  const m = parsearMovimiento({ titulo, revid: 1, wikitext: fixture(archivo) }, ctx)
  assert.ok(m)
  return { m, ctx }
}

test("omite las tablas anidadas en un tramo y conserva la prosa", () => {
  const wikitext = fixture("Lanzallamas").split(/^== Efecto ==/m)[0] + [
    "== Efecto ==",
    ";Desde la primera hasta la quinta generación",
    ":Inflige daño.",
    ':{| class="lista"',
    "! PS !! Potencia",
    "|-",
    "| 20 ||",
    "{|",
    "| 200",
    "|}",
    "|}",
    ":Puede causar quemaduras.",
  ].join("\n")
  const m = parsearMovimiento({ titulo: "Lanzallamas", revid: 1, wikitext }, nuevoContexto())
  assert.equal(m?.efecto[0]?.texto, "Inflige daño. Puede causar quemaduras.")
})

test("omite las tablas en un efecto sin tramos, incluso si empiezan en línea", () => {
  const wikitext = fixture("Lanzallamas").split(/^== Efecto ==/m)[0] + [
    "== Efecto ==",
    "=== En combate ===",
    "Inflige daño. {|",
    "! PS !! Potencia",
    "| 20 || 200",
    "|}",
    "Puede causar quemaduras.",
  ].join("\n")
  const m = parsearMovimiento({ titulo: "Lanzallamas", revid: 1, wikitext }, nuevoContexto())
  assert.equal(m?.efecto[0]?.texto, "Inflige daño. Puede causar quemaduras.")
})

test("Lanzallamas: la potencia de Gen 5 sale de la nota por regex", () => {
  const { m, ctx } = parsear("Lanzallamas", "Lanzallamas")
  assert.deepEqual(m.porGen["5"], { tipo: "fuego", clase: "especial", potencia: 95, precision: 100, pp: 15 })
  assert.equal(m.porGen["1"] && "tipo" in m.porGen["1"] && m.porGen["1"].potencia, 95)
  assert.equal(m.nombreIngles, "Flamethrower")
  assert.equal(m.generacion, 1)
  assert.equal(ctx.pendientes.length, 0)
  assert.equal(ctx.porRegex, 1)
  assert.equal(m.efecto[0].desde, 1)
  assert.equal(m.efecto[0].hasta, 5)
  assert.ok(m.efecto[0].texto.startsWith("Lanzallamas causa daño"))
  assert.equal(m.efecto.length, 1) // «A partir de la sexta» y Leyendas Arceus quedan fuera
  assert.deepEqual(m.fuente, { titulo: "Lanzallamas", revid: 1 })
})

function potenciaPorGen(actual: number | null, tramos: Tramo[]) {
  const nota = "La potencia antes de la cuarta generación era de 80. En la quinta generación pasó a ser de 100 y en la sexta subió a 120"
  const wikitext = fixture("Lanzallamas")
    .replace("| potencia = 90", `| potencia = ${actual ?? ""}`)
    .replace(/^\| potencia_ = .*$/m, `| potencia_ = <ref>${nota}</ref>`)
  const ctx = nuevoContexto()
  pedir(ctx, "nota", { campo: "potencia", actual, nota })
  ctx.respuestas.set(ctx.pendientes[0].id, tramos)
  const m = parsearMovimiento({ titulo: "Lanzallamas", revid: 1, wikitext }, ctx)
  assert.ok(m)
  return Object.values(m.porGen).map((g) => {
    assert.ok("potencia" in g)
    return g.potencia
  })
}

test("potencia por generación: un hueco con cambio posterior hereda el tramo anterior", () => {
  assert.deepEqual(potenciaPorGen(120, [{ desde: 1, hasta: 3, valor: 80 }, { desde: 5, hasta: 5, valor: 100 }]), [80, 80, 80, 80, 100])
})

test("potencia por generación: el final de un tramo vuelve a la potencia actual", () => {
  assert.equal(potenciaPorGen(10, [{ desde: 1, hasta: 4, valor: 20 }])[4], 10)
})

test("potencia por generación: conserva la potencia actual nula tras el último tramo", () => {
  assert.deepEqual(potenciaPorGen(null, [{ desde: 2, hasta: 3, valor: 100 }]).slice(3), [null, null])
})

test("potencia por generación: los tramos consecutivos conservan sus propios valores", () => {
  assert.deepEqual(potenciaPorGen(80, [{ desde: 1, hasta: 1, valor: 90 }, { desde: 2, hasta: 3, valor: 60 }]), [90, 60, 60, 80, 80])
})

test("potencia por generación: un hueco salta un tramo anterior con valor incompatible", () => {
  assert.equal(potenciaPorGen(120, [
    { desde: 2, hasta: 3, valor: "inválido" },
    { desde: 5, hasta: 5, valor: 100 },
    { desde: 1, hasta: 1, valor: 80 },
  ])[3], 80)
})

test("Mordisco: nombres, tipo y clase por generación", () => {
  const { m, ctx } = parsear("Mordida/Mordisco", "Mordida_Mordisco")
  assert.equal(m.nombre, "Mordisco")
  assert.equal(m.nombreHispano, "Mordida")
  assert.equal(m.slug, "mordisco")
  const g = (n: "1" | "2" | "3" | "4" | "5") => m.porGen[n] as { tipo: string; clase: string }
  assert.deepEqual([g("1").tipo, g("1").clase], ["normal", "fisico"])
  assert.deepEqual([g("3").tipo, g("3").clase], ["siniestro", "especial"])
  assert.deepEqual([g("4").tipo, g("4").clase], ["siniestro", "fisico"])
  assert.equal(ctx.pendientes.length, 0)
  assert.deepEqual(m.efecto.map((e) => [e.desde, e.hasta]), [[1, 1], [2, null]])
  assert.ok(m.efecto[0].texto.startsWith("Mordisco es un movimiento de tipo Normal"))
})

test("parsearMovimiento devuelve null sin Cuadro Movimiento", () => {
  assert.equal(parsearMovimiento({ titulo: "Charmander", revid: 1, wikitext: fixture("Charmander") }, nuevoContexto()), null)
})

test("Meteoros: de Gen I a V se llama Rapidez", () => {
  const { m } = parsear("Meteoros", "Meteoros")
  assert.equal(m.nombre, "Rapidez")
  assert.equal(m.slug, "rapidez")
  assert.equal(m.nombreActual, "Meteoros")
  assert.equal(m.nombreHispano, null)
  assert.equal(m.nombrePorGen["1"], "Rapidez")
  assert.equal(m.nombrePorGen["5"], "Rapidez")
})

test("Fanfarronear: «antes de Leyendas Pokémon: Z-A» no es un ordinal y vale en las cinco gens", () => {
  const { m } = parsear("Fanfarronear", "Fanfarronear")
  assert.equal(m.nombreActual, "Fanfarronear")
  assert.equal(m.nombreHispano, null)
  assert.equal(m.nombre, "Contoneo")
  assert.equal(m.slug, "contoneo")
  assert.deepEqual(m.nombrePorGen, { "1": { estado: "no_disponible" }, "2": "Contoneo", "3": "Contoneo", "4": "Contoneo", "5": "Contoneo" })
})

test("Hiperrayo: Híper Rayo en Gen I y II y Hiperrayo desde la III", () => {
  const { m } = parsear("Hiperrayo", "Hiperrayo")
  assert.equal(m.nombrePorGen["1"], "Híper Rayo")
  assert.equal(m.nombrePorGen["2"], "Híper Rayo")
  assert.equal(m.nombrePorGen["3"], "Hiperrayo")
  assert.equal(m.nombre, "Hiperrayo")
  assert.equal(m.slug, "hiperrayo")
})

test("Mordisco: sus nombres salen de la introducción", () => {
  const { m } = parsear("Mordida/Mordisco", "Mordida_Mordisco")
  assert.equal(m.nombreActual, "Mordisco")
  assert.deepEqual(m.nombrePorGen, { "1": "Mordisco", "2": "Mordisco", "3": "Mordisco", "4": "Mordisco", "5": "Mordisco" })
})

test("alias y resolutor: título, nombres de hoy, hispano y antiguos", () => {
  const movs = [
    ["Mordida/Mordisco", "Mordida_Mordisco"], ["Meteoros", "Meteoros"], ["Fanfarronear", "Fanfarronear"],
    ["Hiperrayo", "Hiperrayo"], ["Lanzallamas", "Lanzallamas"],
  ].map(([t, f]) => parsear(t, f).m)
  assert.deepEqual(alias(movs[0]), ["Mordida/Mordisco", "Mordisco", "Mordida"])
  assert.deepEqual(alias(movs[3]), ["Hiperrayo", "Híper Rayo"])
  const r = resolutor(movs)
  assert.equal(r("Mordida/Mordisco"), "mordisco")
  assert.equal(r("Mordida"), "mordisco")
  assert.equal(r("  mordisco "), "mordisco")
  assert.equal(r("LANZALLAMAS"), "lanzallamas")
  assert.equal(r("Contoneo"), "contoneo")
  assert.equal(r("Fanfarronear"), "contoneo")
  assert.equal(r("Rapidez"), "rapidez")
  assert.equal(r("Meteoros"), "rapidez")
  assert.equal(r("Híper Rayo"), "hiperrayo")
  assert.equal(r("Inventado"), null)
  // `extra` solo se consulta cuando nadie más conoce el nombre.
  const conExtra = resolutor(movs, new Map([["inventado", "rapidez"], ["mordida", "otro"]]))
  assert.equal(conExtra("Inventado"), "rapidez")
  assert.equal(conExtra("Mordida"), "mordisco")
})

test("resolutor: un nombre actual gana al hispano (prioridades)", () => {
  // Hispano de Mordisco = «Mordida»; si otra página lo tuviera como nombre actual, esa ganaría.
  const a = parsear("Mordida/Mordisco", "Mordida_Mordisco").m
  const b = { ...parsear("Lanzallamas", "Lanzallamas").m, slug: "otro", nombreActual: "Mordida", nombre: "Mordida", fuente: { titulo: "Otro" } }
  assert.equal(resolutor([a, b])("Mordida"), "otro")
})

test("enlaceMovimiento: primer enlace o EnlaceHaEs, sin archivos", () => {
  const r = (n: string) => slug(nombres(n).nombre)
  assert.equal(enlaceMovimiento("[[Archivo:MT.png|link=MT01]] [[Corte]]<br />(''[[Corte|Cut]]'')", r), "corte")
  assert.equal(enlaceMovimiento("{{EnlaceHaEs|Remolino (tipo normal)|Torbellino|Remolino}}", r), "remolino")
  assert.equal(enlaceMovimiento("sin enlaces", r), null)
})

test("Megapatada: «escrito Mega Patada antes de la tercera generación»", () => {
  const { m } = parsear("Megapatada", "Megapatada")
  assert.equal(m.nombrePorGen["2"], "Mega Patada")
  assert.equal(m.nombrePorGen["3"], "Megapatada")
  assert.equal(m.slug, "megapatada")
  assert.equal(resolutor([m])("Mega patada"), "megapatada")
})

test("resolutor: clave compacta («Hiper colmillo» → Hipercolmillo) solo si la normal no casa", () => {
  const { m } = parsear("Hipercolmillo", "Hipercolmillo")
  const r = resolutor([m])
  assert.equal(r("Hipercolmillo"), m.slug)
  assert.equal(r("Hiper colmillo"), m.slug)
  assert.equal(r("Hiper-colmillo"), m.slug)
  assert.equal(r("Hip.Colmillo"), m.slug) // antiguo nombre de Gen I-V
  assert.equal(r("Hiper colmillos"), null)
})
