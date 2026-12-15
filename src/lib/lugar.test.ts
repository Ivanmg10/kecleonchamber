import assert from "node:assert/strict"
import { test } from "node:test"
import type { Encuentro } from "@data/tipos"
import { indiceLugares, lugaresPorSlug, slugDeLugar } from "./datos"
import { bandaMetodo, enlaceObjeto, lugarDeObtencion, lugaresDe, numeroRuta, tramos, zonasEncuentro } from "./lugar"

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

function encuentro(zona?: string, nombre = "Rattata"): Encuentro {
  return {
    slug: null, nombre, metodo: "hierba", momento: null, cana: null, nivel: null,
    nivelTexto: "4", porcentaje: 20, porcentajeTexto: "20 %", condicion: null, zona,
  }
}

test("tramos agrupa consecutivos por ancho", () => {
  const esAncho = (item: string) => item.startsWith("A")
  assert.deepEqual(tramos([], esAncho), [])
  assert.deepEqual(tramos(["c1", "c2"], esAncho), [
    { ancho: false, items: ["c1", "c2"] },
  ])
  assert.deepEqual(tramos(["c1", "A1", "c2", "c3", "A2", "A3"], esAncho), [
    { ancho: false, items: ["c1"] },
    { ancho: true, items: ["A1"] },
    { ancho: false, items: ["c2", "c3"] },
    { ancho: true, items: ["A2", "A3"] },
  ])
})

test("los encuentros sin zona mantienen los bloques por método", () => {
  assert.equal(zonasEncuentro([encuentro(), encuentro()], "Ruta 32"), null)
})

test("los encuentros de una sola zona muestran su tarjeta", () => {
  const zona = "En la Torre de Game Freak"
  const filas = [encuentro(zona), encuentro(zona, "Zorua")]
  assert.deepEqual(zonasEncuentro(filas, "Ciudad Porcelana"), [{ zona, clave: zona, filas, ancha: false }])
})

test("las filas sin zona van primero con el nombre del lugar", () => {
  const enjambre = encuentro("Enjambre de Qwilfish", "Qwilfish")
  const ruta = encuentro()
  assert.deepEqual(zonasEncuentro([enjambre, ruta], "Ruta 32"), [
    { zona: "Ruta 32", clave: null, filas: [ruta], ancha: false },
    { zona: "Enjambre de Qwilfish", clave: enjambre.zona, filas: [enjambre], ancha: false },
  ])
})

test("las zonas y sus filas conservan el orden de aparición", () => {
  const primero = encuentro("Peña")
  const segundo = encuentro("Bosque")
  const tercero = encuentro("Peña", "Geodude")
  assert.deepEqual(zonasEncuentro([primero, segundo, tercero], "Zona Safari"), [
    { zona: "Peña", clave: "Peña", filas: [primero, tercero], ancha: false },
    { zona: "Bosque", clave: "Bosque", filas: [segundo], ancha: false },
  ])
})

test("las zonas anidadas pierden solo el primer tramo cuando lo comparten", () => {
  const zonas = ["En el interior · Primer piso", "En el interior · Segundo piso · Sima", "En el exterior"]
  assert.deepEqual(zonasEncuentro(zonas.map(zona => encuentro(zona)), "Monte Corona")?.map(({ zona, clave }) => [zona, clave]), [
    ["Primer piso", zonas[0]], ["Segundo piso · Sima", zonas[1]], ["En el exterior", zonas[2]],
  ])
})

test("una sola zona anidada conserva su nombre completo aunque se repita", () => {
  const zona = "Manada de Slowpoke · En toda la cueva"
  const filas = [encuentro(zona), encuentro(zona, "Slowpoke")]
  const otrasEdiciones = [encuentro(zona), encuentro("Planta baja (entrada)")]
  assert.deepEqual(zonasEncuentro(filas, "Monte Mortero", [...filas, ...otrasEdiciones]), [
    { zona, clave: zona, filas, ancha: false },
  ])
})

test("las zonas anidadas con primeros tramos distintos muestran sus nombres completos", () => {
  const zonas = ["Manada de Marill · Planta baja (entrada)", "Manada de Slowpoke · En toda la cueva"]
  const filas = zonas.map(zona => encuentro(zona))
  assert.deepEqual(zonasEncuentro(filas, "Monte Mortero")?.map(({ zona }) => zona), zonas)
  assert.deepEqual(zonasEncuentro([filas[1]], "Monte Mortero", filas), [
    { zona: zonas[1], clave: zonas[1], filas: [filas[1]], ancha: false },
  ])
})

test("la tarjeta principal ocupa todo el ancho con 28 de 33 encuentros", () => {
  const filas = [
    ...Array.from({ length: 28 }, () => encuentro()),
    ...Array.from({ length: 5 }, () => encuentro("Enjambre de Qwilfish", "Qwilfish")),
  ]
  assert.deepEqual(zonasEncuentro(filas, "Ruta 32")?.map(({ zona, ancha }) => [zona, ancha]), [
    ["Ruta 32", true],
    ["Enjambre de Qwilfish", false],
  ])
})

test("doce zonas de 22 a 40 encuentros caben en las columnas del lugar", () => {
  const cantidades = [22, 23, 24, 25, 26, 28, 30, 32, 34, 36, 38, 40]
  const filas = cantidades.flatMap((cantidad, i) =>
    Array.from({ length: cantidad }, () => encuentro(`Zona ${i + 1}`)))
  assert.deepEqual(zonasEncuentro(filas, "Zona Safari")?.map(({ ancha }) => ancha), cantidades.map(() => false))
})

test("una zona con 30 de 300 encuentros cabe en una columna", () => {
  const filas = [
    ...Array.from({ length: 30 }, () => encuentro("Peña")),
    ...Array.from({ length: 270 }, () => encuentro("Prado")),
  ]
  assert.deepEqual(zonasEncuentro(filas, "Zona Safari")?.map(({ ancha }) => ancha), [false, true])
})

test("el ancho de zona requiere superar tanto 24 filas como la mitad del total", () => {
  const filas = (pena: number, prado: number) => [
    ...Array.from({ length: pena }, () => encuentro("Peña")),
    ...Array.from({ length: prado }, () => encuentro("Prado")),
  ]
  assert.deepEqual(zonasEncuentro(filas(24, 1), "Zona Safari")?.map(({ ancha }) => ancha), [false, false])
  assert.deepEqual(zonasEncuentro(filas(25, 25), "Zona Safari")?.map(({ ancha }) => ancha), [false, false])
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
    href: "/rojo/lugares/monte-luna-monte-moon", nombre: "Monte Moon", imagen: "/wikidex/lugares/interior-de-mt-moon-pb-rva.png",
  })
})

test("Monte Moon usa el mapa de Rojo Fuego", () => {
  assert.deepEqual(lugarDeObtencion("Monte Luna/Monte Moon", "rojofuego", slugDeLugar, lugaresPorSlug()), {
    href: "/rojofuego/lugares/monte-luna-monte-moon", nombre: "Monte Moon", imagen: "/wikidex/lugares/interior-de-mt-moon-pb-rfvh.png",
  })
})

test("un lugar desconocido conserva el nombre sin enlace ni imagen", () => {
  const nombre = "Lugar inexistente"
  assert.deepEqual(lugarDeObtencion(nombre, "rojo", slugDeLugar, lugaresPorSlug()), {
    href: null, nombre, imagen: null,
  })
})
