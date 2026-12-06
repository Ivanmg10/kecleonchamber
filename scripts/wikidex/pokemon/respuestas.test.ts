import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { INSTRUCCIONES, nuevoContexto, pedir, tareaDe, tramosPorRegex } from "./respuestas"
import type { Pendiente } from "./respuestas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
const notaDe = (pagina: string, nombre: string) =>
  new RegExp(`<ref name="${nombre}">([^<]*)</ref>`).exec(fixture(pagina))![1]

test("tramosPorRegex: movimientos", () => {
  assert.deepEqual(tramosPorRegex("Antes de la [[sexta generación]] su potencia era de 95.", "potencia", 90), [{ desde: 1, hasta: 5, valor: 95 }])
  assert.deepEqual(tramosPorRegex("Su potencia era de 130 en la [[primera generación]].", "potencia", 120), [{ desde: 1, hasta: 1, valor: 130 }])
  assert.deepEqual(tramosPorRegex("En la primera generación este movimiento es de tipo Normal.", "tipo", "siniestro"), [
    { desde: 1, hasta: 1, valor: "normal" },
  ])
  assert.equal(
    tramosPorRegex("El movimiento Buceo tiene una potencia de 60 en la tercera generación. A partir de la cuarta pasa a tener 80.", "potencia", 80),
    null,
  )
})

test("tramosPorRegex: potencia anterior a Pokémon Champions", () => {
  assert.deepEqual(tramosPorRegex("Antes de [[Pokémon Champions]] la potencia de Cuchillada es de 70.", "potencia", 80), [
    { desde: 1, hasta: 5, valor: 70 },
  ])
})

test("tramosPorRegex: PP anteriores a una actualización, sin contar la versión ni el máximo", () => {
  assert.deepEqual(
    tramosPorRegex("Antes de la actualización 1.2.0 de [[Pokémon Champions]], Deseo tiene 10 [[PP]] y un máximo de 16.", "pp", 5),
    [{ desde: 1, hasta: 5, valor: 10 }],
  )
})

test("tramosPorRegex: PP anteriores a una actualización con versión entera", () => {
  assert.deepEqual(
    tramosPorRegex("Antes de la actualización 2 de [[Pokémon Champions]], Deseo tiene 10 [[PP]] y un máximo de 16.", "pp", 5),
    [{ desde: 1, hasta: 5, valor: 10 }],
  )
})

test("tramosPorRegex: tipo anterior a Leyendas Pokémon: Z-A", () => {
  assert.deepEqual(
    tramosPorRegex("Antes de [[Leyendas Pokémon: Z-A]] este movimiento era de [[tipo Normal]].", "tipo", "planta"),
    [{ desde: 1, hasta: 5, valor: "normal" }],
  )
})

test("tramosPorRegex: las notas de juego sin «antes de» van al modelo", () => {
  assert.equal(tramosPorRegex("Su potencia era de 200 en [[Pokémon: Let's Go, Pikachu! y Pokémon: Let's Go, Eevee!]].", "potencia", 120), null)
  assert.equal(tramosPorRegex("En [[Leyendas Pokémon: Arceus]] su potencia es de 100.", "potencia", 120), null)
})

test("tramosPorRegex: las notas que nombran un juego de Gen I–V van al modelo", () => {
  assert.equal(tramosPorRegex("Antes de [[Pokémon Esmeralda]] su potencia era de 50.", "potencia", 120), null)
})

test("tramosPorRegex: la sexta generación conserva su tramo histórico", () => {
  assert.deepEqual(tramosPorRegex("Antes de la [[sexta generación]] su potencia era de 95.", "potencia", 90), [
    { desde: 1, hasta: 5, valor: 95 },
  ])
})

test("tramosPorRegex: tipos de Pokémon", () => {
  assert.deepEqual(tramosPorRegex(notaDe("Clefairy", "normal"), "tipos", ["hada"]), [{ desde: 1, hasta: 5, valor: ["normal"] }])
  assert.deepEqual(tramosPorRegex(notaDe("Magnemite", "tipo-Acero"), "tipos", ["electrico", "acero"]), [
    { desde: 1, hasta: 1, valor: ["electrico"] },
  ])
  assert.deepEqual(tramosPorRegex(notaDe("Magneton", "tipo-Acero"), "tipos", ["electrico", "acero"]), [
    { desde: 1, hasta: 1, valor: ["electrico"] },
  ])
})

test("tramosPorRegex: Gardevoir (se le agregó) y Encanto (antes de, tipo del movimiento)", () => {
  assert.deepEqual(tramosPorRegex("El tipo Hada se le agregó a partir de la [[sexta generación]]", "tipos", ["psiquico", "hada"]), [
    { desde: 1, hasta: 5, valor: ["psiquico"] },
  ])
  assert.deepEqual(tramosPorRegex("Antes de la [[sexta generación]], Encanto era de [[tipo Normal]].", "tipo", "hada"), [
    { desde: 1, hasta: 5, valor: "normal" },
  ])
})

test("tramosPorRegex: habilidades y grupos huevo", () => {
  assert.deepEqual(tramosPorRegex("Tiene la habilidad [[Normalidad]] a partir de la [[cuarta generación]].", "habilidad", "Normalidad"), [
    { desde: 1, hasta: 3, valor: null },
  ])
  assert.deepEqual(tramosPorRegex("Antes de la [[octava generación]] Trapinch pertenece solo al grupo de huevo bicho.", "grupohuevo", ["bicho"]), [
    { desde: 1, hasta: 7, valor: null },
  ])
  assert.equal(tramosPorRegex("Antes de la octava generación pertenecía al grupo de huevo bicho.", "grupohuevo", ["monstruo"]), null)
  assert.equal(tramosPorRegex("Antes de la [[novena generación]] su habilidad oculta era [[Competitivo]].", "habilidad", "Competitivo"), null)
  assert.equal(tramosPorRegex("Algo raro sin ordinal.", "habilidad", ""), null)
  assert.equal(tramosPorRegex("Antes de la sexta generación su potencia era de 95.", "tipos", ["fuego"]), null)
})

test("pedir: pendiente, respuesta y sin duplicados", () => {
  const ctx = nuevoContexto()
  const entrada = { campo: "potencia", actual: 90, nota: "x" }
  assert.equal(pedir(ctx, "nota", entrada), undefined)
  assert.equal(ctx.pendientes.length, 1)
  assert.match(ctx.pendientes[0].id, /^nota:[0-9a-f]{16}$/)
  assert.equal(pedir(ctx, "nota", { ...entrada }), undefined)
  assert.equal(ctx.pendientes.length, 1)

  const ctx2 = nuevoContexto(new Map([[ctx.pendientes[0].id, [1]]]))
  assert.deepEqual(pedir(ctx2, "nota", entrada), [1])
  assert.equal(ctx2.pendientes.length, 0)
  const ctx3 = nuevoContexto(new Map([[ctx.pendientes[0].id, null]]))
  assert.equal(pedir(ctx3, "nota", entrada), null)
})

test("INSTRUCCIONES cubre los tres tipos", () => {
  for (const t of ["nota", "evolucion", "obtencion"] as const) assert.ok(INSTRUCCIONES[t].length > 100)
})

const pend = (tipo: Pendiente["tipo"], entrada: Record<string, unknown>): Pendiente => ({ id: `${tipo}:x`, tipo, entrada })

test("validar nota", () => {
  const t = tareaDe(pend("nota", { campo: "potencia", actual: 90, nota: "Antes de la [[sexta generación]] su potencia era de 95." }))
  assert.equal(t.id, "nota:x")
  assert.equal((t.entrada as { id: string }).id, "nota:x")
  assert.deepEqual(t.validar({ id: "nota:x", tramos: [{ desde: 1, hasta: 5, valor: 95 }] }), { ok: true, valor: [{ desde: 1, hasta: 5, valor: 95 }] })
  assert.equal(t.validar({ id: "nota:x", tramos: [{ desde: 1, hasta: 5, valor: 90 }] }).ok, false)
  assert.equal(t.validar({ id: "nota:x", tramos: [{ desde: 0, hasta: 5, valor: 95 }] }).ok, false)
  assert.equal(t.validar({ id: "nota:x", tramos: [{ desde: 3, hasta: 2, valor: 95 }] }).ok, false)
  assert.equal(t.validar({ id: "nota:x", tramos: "no" }).ok, false)

  const tipos = tareaDe(
    pend("nota", { campo: "tipos", actual: ["hada"], nota: "Se le cambió el [[tipo Normal]] al tipo hada a partir de la [[sexta generación]]." }),
  )
  assert.equal(tipos.validar({ tramos: [{ desde: 1, hasta: 5, valor: ["Normal"] }] }).ok, true)
  assert.equal(tipos.validar({ tramos: [{ desde: 1, hasta: 5, valor: ["fuego"] }] }).ok, false)
  assert.equal(tipos.validar({ tramos: [{ desde: 1, hasta: null, valor: null }] }).ok, true)
})

test("validar evolucion", () => {
  const t = tareaDe(pend("evolucion", { de: "a", a: "b", generaciones: [4, 5], flecha: "x", prosa: "y", objetos: ["Piedra agua"] }))
  const bien = { porGen: { "4": { texto: "Piedra agua", objeto: "Piedra agua", momento: null }, "5": { texto: "Nivel 5", objeto: null, momento: "dia" } } }
  assert.equal(t.validar(bien).ok, true)
  const fuera = { porGen: { ...bien.porGen, "4": { texto: "Piedra", objeto: "Piedra fuego", momento: null } } }
  assert.equal(t.validar(fuera).ok, false)
  assert.equal(t.validar({ porGen: { "4": bien.porGen["4"] } }).ok, false)
  assert.equal(t.validar({ porGen: { ...bien.porGen, "5": { texto: "x".repeat(81), objeto: null, momento: null } } }).ok, false)
  assert.equal(t.validar({ porGen: { ...bien.porGen, "5": { texto: "Nivel 5", objeto: null, momento: "tarde" } } }).ok, false)
})

test("validar obtencion", () => {
  const vinetas = [
    { n: 1, texto: "a", negrita: "Pesca", candidatos: ["Zona Safari (Johto)", "Guarida Dragón"] },
    { n: 2, texto: "b", negrita: "Especial", candidatos: [] },
  ]
  const t = tareaDe(pend("obtencion", { juego: "Oro", vinetas }))
  const v1 = { n: 1, metodo: "salvaje", lugares: ["Guarida Dragón"], nivel: "5-10", condicion: null }
  const v2 = { n: 2, metodo: "inicial", lugares: [], nivel: null, condicion: "x" }
  const ok = t.validar({ vias: [v1, v2] })
  assert.ok(ok.ok)
  assert.equal(ok.ok && (ok.valor as { nivel: string | null }[])[0].nivel, "5–10")
  assert.equal(t.validar({ vias: [{ ...v1, lugares: ["Ruta 1"] }, v2] }).ok, false)
  assert.equal(t.validar({ vias: [v1] }).ok, false)
  assert.equal(t.validar({ vias: [v1, v2, v2] }).ok, false)
  assert.equal(t.validar({ vias: [{ ...v1, metodo: "pesca" }, v2] }).ok, false)
  assert.equal(t.validar({ vias: [{ ...v1, nivel: "mucho" }, v2] }).ok, false)
  assert.equal(t.validar({ vias: [v1, { ...v2, condicion: "x".repeat(121) }] }).ok, false)
})
