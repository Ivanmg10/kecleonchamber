import assert from "node:assert/strict"
import { test } from "node:test"
import { enJuego } from "@data/enJuego"
import type { Encuentro, Lugar, Tienda } from "@data/tipos"
import { fichaLugar, indiceLugares, lugaresPorSlug, slugDeLugar } from "./datos"
import {
  agruparEncuentros, bandaMetodo, edificiosDe, enlaceObjeto, hayTiendas, imagenCabecera, lugarDeObtencion, lugaresDe, numeroRuta,
  pestanaInicial, pestanasLugares, resumenLugar, tramos, zonasEncuentro,
} from "./lugar"

const indice = indiceLugares()
const oro = pestanasLugares(indice, "oro", fichaLugar)

test("las rutas de Oro se ordenan por número incluso con el sufijo de Kanto", () => {
  const rutas = oro.find(p => p.id === "ruta")!.filas.map(f => f.nombre)
  const numeros = rutas.map(nombre => Number(/^Ruta (\d+)/.exec(nombre)![1]))
  assert.deepEqual(numeros, [...numeros].sort((a, b) => a - b))
  assert.equal(rutas[rutas.indexOf("Ruta 28 (Kanto)") + 1], "Ruta 29")
  assert.equal(numeroRuta("Ruta 1 (Kanto)"), null)
})

test("Oro reúne ciudades y pueblos y muestra los ocho tipos de lugares", () => {
  assert.deepEqual(oro.map(p => p.id), ["ruta", "ciudad", "bosque", "cueva", "isla", "edificio", "gimnasio", "otro"])
  assert.deepEqual(oro.map(p => p.filas.length), [46, 20, 1, 11, 1, 34, 17, 11])
  assert.equal(oro[1].etiqueta, "Ciudades y pueblos")
})

test("Colosseum omite los tipos sin lugares", () => {
  const paneles = pestanasLugares(indice, "colosseum", fichaLugar)
  assert.deepEqual(paneles.map(p => p.id), ["ciudad", "edificio", "otro"])
  assert.deepEqual(paneles.map(p => p.filas.length), [5, 3, 9])
})

test("los lugares compartidos de Oro se asignan a Johto", () => {
  const filas = oro.flatMap(p => p.filas)
  assert.equal(filas.find(f => f.slug === "ruta-28-kanto")?.region, "johto")
  assert.equal(filas.find(f => f.slug === "cataratas-tohjo")?.region, "johto")
  assert.equal(filas.find(f => f.nombre === "Ruta 1 (Kanto)")?.region, "kanto")
})

test("el resumen cuenta especies distintas, objetos y entrenadores sin revanchas", () => {
  assert.deepEqual(resumenLugar(fichaLugar("ruta-29")!, "oro"),
    { tipo: "datos", especies: 7, objetos: 3, entrenadores: 0, tienda: false })
  assert.deepEqual(resumenLugar(fichaLugar("ruta-30")!, "oro"),
    { tipo: "datos", especies: 12, objetos: 7, entrenadores: 3, tienda: false })
  const parque = resumenLugar(fichaLugar("parque-nacional")!, "oro")
  assert.equal(parque.tipo, "datos")
  assert.equal(parque.entrenadores, 4)
})

test("los gimnasios muestran el líder si figura en la ficha", () => {
  assert.deepEqual(resumenLugar(fichaLugar("gimnasio-de-ciudad-endrino")!, "oro"),
    { tipo: "lider", nombre: "Débora", tipoLider: "dragon" })
  assert.deepEqual(resumenLugar(fichaLugar("gimnasio-de-ciudad-malva")!, "oro"),
    { tipo: "lider", nombre: "Pegaso", tipoLider: null })
  assert.deepEqual(resumenLugar(fichaLugar("gimnasio-de-ciudad-iris")!, "oro"),
    { tipo: "datos", especies: 0, objetos: 1, entrenadores: 5, tienda: false })
})

test("Basix incluye tienda en Colosseum", () => {
  const resumen = resumenLugar(fichaLugar("basix")!, "colosseum")
  assert.equal(resumen.tipo, "datos")
  assert.equal(resumen.objetos, 13)
  assert.equal(resumen.entrenadores, 14)
  assert.equal(resumen.tienda, true)
})

test("el resumen distingue los datos ausentes de los que quedan por estructurar", () => {
  assert.deepEqual(resumenLugar(fichaLugar("academia-pokemon-de-primo")!, "oro"), { tipo: "sin_datos" })
  const ruta = fichaLugar("ruta-29")!
  assert.deepEqual(resumenLugar({
    ...ruta,
    encuentros: { ...ruta.encuentros, oro: { estado: "sin_estructurar", texto: "x" } },
    objetos: { ...ruta.objetos, oro: [] },
    entrenadores: { ...ruta.entrenadores, oro: [] },
    tiendas: { ...ruta.tiendas, oro: [] },
  }, "oro"), { tipo: "sin_estructurar" })
})

const tienda: Tienda = {
  nombre: "Tienda Pokémon",
  articulos: [{
    nombre: "Poké Ball", slug: "poke-ball", sprite: null, precio: 100, moneda: "pm",
    precioTexto: "100", categoria: "Poké Balls", movimientoMt: null,
  }],
}

function conTiendas(tiendas: Partial<Lugar["tiendas"]>): Lugar {
  const ruta = fichaLugar("ruta-29")!
  return { ...ruta, tiendas: { ...ruta.tiendas, ...tiendas } }
}

test("hayTiendas muestra tiendas con artículos y texto sin estructurar", () => {
  assert.equal(hayTiendas(conTiendas({ oro: [tienda] }), "oro"), true)
  assert.equal(hayTiendas(conTiendas({ oro: { estado: "sin_estructurar", texto: "Poké Ball" } }), "oro"), true)
})

test("hayTiendas oculta listas vacías y marcas sin contenido", () => {
  assert.equal(hayTiendas(conTiendas({ oro: [] }), "oro"), false)
  assert.equal(hayTiendas(conTiendas({ oro: { estado: "sin_datos_en_origen" } }), "oro"), false)
  assert.equal(hayTiendas(conTiendas({ oro: { estado: "no_disponible" } }), "oro"), false)
})

test("hayTiendas resuelve igualQue con y sin tiendas en el juego de destino", () => {
  const oro = { igualQue: "plata" } as const
  assert.equal(hayTiendas(conTiendas({ oro, plata: [tienda] }), "oro"), true)
  assert.equal(hayTiendas(conTiendas({ oro, plata: { estado: "sin_datos_en_origen" } }), "oro"), false)
})

test("Ciudad Trigal usa la imagen de cabecera de Oro", () => {
  assert.equal(imagenCabecera(fichaLugar("ciudad-trigal")!, "oro"), "/wikidex/lugares/ciudad-trigal-opc.png")
})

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

test("edificios por edición y nombres alternativos de las ciudades", () => {
  const nombres = (nombre: string, clave: "esmeralda" | "rubi") =>
    edificiosDe(indice.find(l => l.nombre === nombre)!, clave).map(e => e.nombre)
  assert.deepEqual(nombres("Ciudad Calagua", "esmeralda"), ["Centro Comercial", "Motel Aguacala", "Museo"])
  assert.deepEqual(nombres("Ciudad Calagua", "rubi"), ["Centro Comercial", "Museo"])
  assert.deepEqual(nombres("Ciudad Malvalona", "esmeralda"), ["Casino", "Gimnasio"])
  assert.deepEqual(nombres("Pueblo Escaso", "esmeralda"), [])
})

test("los 15 edificios de las 10 localidades de Hoenn en Esmeralda", () => {
  const localidades = indice.filter(l => l.regiones.includes("hoenn") && l.juegos.includes("esmeralda"))
  const edificios = localidades.flatMap(l => edificiosDe(l, "esmeralda").map(e => [l.nombre, e.nombre]))
  assert.deepEqual(edificios, [
    ["Arrecípolis", "Gimnasio Pokémon"],
    ["Ciudad Algaria", "Gimnasio Pokémon"],
    ["Ciudad Arborada", "Gimnasio Pokémon"],
    ["Ciudad Calagua", "Centro Comercial"],
    ["Ciudad Calagua", "Motel Aguacala"],
    ["Ciudad Calagua", "Museo"],
    ["Ciudad Férrica", "Devon S. A."],
    ["Ciudad Férrica", "Gimnasio"],
    ["Ciudad Malvalona", "Casino"],
    ["Ciudad Malvalona", "Gimnasio"],
    ["Ciudad Petalia", "Gimnasio"],
    ["Ciudad Portual", "Mercado"],
    ["Ciudad Portual", "Submarino Explorador 1"],
    ["Pueblo Azuliza", "Gimnasio"],
    ["Pueblo Lavacalda", "Gimnasio"],
  ])
})

test("la primera pestaña con datos respeta el orden visible", () => {
  const orden = ["enc", "ent", "obj", "tie"]
  assert.equal(pestanaInicial(orden, { tie: true }), "tie")
  assert.equal(pestanaInicial(["ent", "obj"], {}), "ent")
  const ruta = fichaLugar("ruta-119")!
  const encuentros = enJuego(ruta.encuentros, "rubi")
  assert.equal(pestanaInicial(orden, { enc: Array.isArray(encuentros) && encuentros.length > 0, ent: true }), "enc")
})

test("encuentros especiales de Ruta 119 en Rubí", () => {
  const filas = enJuego(fichaLugar("ruta-119")!.encuentros, "rubi")
  assert.ok(Array.isArray(filas))
  const especiales = agruparEncuentros(filas.filter(f => f.metodo === "especial"))
  assert.deepEqual(especiales.map(f => [f.nombre, f.canas]), [
    ["Feebas", ["vieja", "buena", "super"]], ["Kecleon", []],
  ])
})
