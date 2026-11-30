import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { nombres, slug } from "./comun"
import { enlaceMovimiento, parsearMovimiento, resolutor } from "./movimientos"
import { nuevoContexto } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
const parsear = (titulo: string, archivo: string) => {
  const ctx = nuevoContexto()
  const m = parsearMovimiento({ titulo, revid: 1, wikitext: fixture(archivo) }, ctx)
  assert.ok(m)
  return { m, ctx }
}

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

test("resolutor: título, nombre e hispano; el nombre gana al hispano", () => {
  const r = resolutor([
    { slug: "mordisco", nombre: "Mordisco", nombreHispano: "Mordida", titulo: "Mordida/Mordisco" },
    { slug: "remolino", nombre: "Remolino", nombreHispano: "Torbellino", titulo: "Torbellino/Remolino" },
    { slug: "torbellino", nombre: "Torbellino", nombreHispano: "Remolino", titulo: "Remolino/Torbellino" },
    { slug: "lanzallamas", nombre: "Lanzallamas", nombreHispano: null, titulo: "Lanzallamas" },
  ])
  assert.equal(r("Mordida/Mordisco"), "mordisco")
  assert.equal(r("Mordida"), "mordisco")
  assert.equal(r("  mordisco "), "mordisco")
  assert.equal(r("LANZALLAMAS"), "lanzallamas")
  assert.equal(r("Remolino"), "remolino")
  assert.equal(r("Torbellino"), "torbellino")
  assert.equal(r("Inventado"), null)
})

test("enlaceMovimiento: primer enlace o EnlaceHaEs, sin archivos", () => {
  const r = (n: string) => slug(nombres(n).nombre)
  assert.equal(enlaceMovimiento("[[Archivo:MT.png|link=MT01]] [[Corte]]<br />(''[[Corte|Cut]]'')", r), "corte")
  assert.equal(enlaceMovimiento("{{EnlaceHaEs|Remolino (tipo normal)|Torbellino|Remolino}}", r), "remolino")
  assert.equal(enlaceMovimiento("sin enlaces", r), null)
})
