import assert from "node:assert/strict"
import { test } from "node:test"
import { indiceLugares, lugaresPorSlug, slugDeLugar } from "./datos"
import { bandaMetodo, enlaceObjeto, lugarDeObtencion, lugaresDe, numeroRuta, resumenEncuentro } from "./lugar"

test("Esmeralda empieza por la Ruta 101", () => {
  const [grupo] = lugaresDe(indiceLugares(), "esmeralda")
  assert.equal(grupo.tipo, "ruta")
  assert.equal(grupo.lugares[0].nombre, "Ruta 101")
})

test("numeroRuta reconoce nombres de rutas numeradas", () => {
  assert.equal(numeroRuta("Ruta 104"), "104")
  assert.equal(numeroRuta("Ruta Helada"), null)
  assert.equal(numeroRuta("Ciudad Azulona"), null)
})

test("cada familia de encuentros tiene su banda", () => {
  assert.equal(bandaMetodo("hierba-oscura"), "m-hierba")
  assert.equal(bandaMetodo("hierba-movimiento"), "m-hierba")
  assert.equal(bandaMetodo("surfeando-sombra"), "m-surf")
  assert.equal(bandaMetodo("pescando-sombra"), "m-pesca")
  assert.equal(bandaMetodo("buceando"), "m-buceo")
  assert.equal(bandaMetodo("caminando"), null)
})

test("resumenEncuentro omite datos vacíos y abrevia los niveles numéricos", () => {
  assert.deepEqual(resumenEncuentro("30 %", "12 - 14"), ["30 %", "nv. 12 - 14"])
  assert.deepEqual(resumenEncuentro("---", "5"), ["nv. 5"])
  assert.deepEqual(resumenEncuentro("10 %", "El mismo que el intercambiado"), ["10 %", "El mismo que el intercambiado"])
  assert.deepEqual(resumenEncuentro("", ""), [])
})

test("los enlaces de objeto respetan el catálogo de MT del juego", () => {
  assert.equal(enlaceObjeto("mt35", "rojo"), "/rojo/mt/mt35")
  assert.equal(enlaceObjeto("mt35", "colosseum"), "/colosseum/objetos/mt35")
  assert.equal(enlaceObjeto(null, "rojo"), null)
})

test("los slugs de lugar dejan espacio para la posición de la marca", () => {
  for (const { slug } of indiceLugares()) assert.ok(slug.length <= 115, slug)
})

test("Monte Luna/Monte Moon se enlaza con el nombre del índice en Rojo", () => {
  assert.deepEqual(lugarDeObtencion("Monte Luna/Monte Moon", "rojo", slugDeLugar, lugaresPorSlug()), {
    href: "/rojo/lugares/monte-luna-monte-moon", nombre: "Monte Moon",
  })
})
