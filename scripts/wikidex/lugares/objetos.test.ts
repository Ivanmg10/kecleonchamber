import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { slug } from "../comun"
import { secciones } from "../wikitext"
import { REGION_JUEGOS } from "./comun"
import type { ContextoLugar } from "./comun"
import { leerObjetos, leerTiendas } from "./objetos"

const fixture = (nombre: string) => readFileSync(path.join(__dirname, "../fixtures", nombre + ".wikitext"), "utf8")
const contexto = (titulo: string, region: keyof typeof REGION_JUEGOS): ContextoLugar => ({
  titulo, juegosDelLugar: REGION_JUEGOS[region], resolverPokemon: slug, resolverMovimiento: slug, avisos: [],
})

test("Ruta 104 conserva los seis objetos del bloque sur de tercera generación", () => {
  const ctx = contexto("Ruta 104", "hoenn")
  const objetos = leerObjetos(fixture("Ruta_104"), ctx)
  const sur = objetos.get("rubi")?.slice(0, 6)
  assert.deepEqual(sur?.map(({ nombre, cantidad, oculto }) => [nombre, cantidad, oculto]), [
    ["Baya Aranja", 2, false], ["Baya Meloc", 2, false], ["Poké Ball", null, false],
    ["Poción", null, true], ["Escama corazón", null, true], ["Antídoto", null, true],
  ])
  assert.deepEqual(ctx.avisos, [])
})

test("Ruta 104 conserva la marca recurrente de MT09 sin tomarla por un movimiento", () => {
  const objetos = leerObjetos(fixture("Ruta_104"), contexto("Ruta 104", "hoenn"))
  for (const juego of ["rubi", "zafiro", "esmeralda"] as const) {
    const mt09 = objetos.get(juego)?.find(({ nombre }) => nombre === "MT09")
    assert.equal(mt09?.recurrente, true)
    assert.equal(mt09.movimientoMt, null)
  }
})

for (const { parentesis, descripcion, juegos } of [
  {
    parentesis: "solo en [[Pokémon Esmeralda]]",
    descripcion: "Al sur de las Estudiantes Cati-Feli.",
    juegos: ["esmeralda"],
  },
  {
    parentesis: "sólo en Pokémon Esmeralda",
    descripcion: "Al sur de las Estudiantes Cati-Feli.",
    juegos: ["esmeralda"],
  },
  {
    parentesis: "objeto oculto",
    descripcion: "Al sur de las Estudiantes Cati-Feli (objeto oculto).",
    juegos: ["rubi", "zafiro", "esmeralda"],
  },
]) {
  test(`Ruta 121 asigna el Zinc con «(${parentesis})» a ${juegos.join(", ")}`, () => {
    const bloque = `=== Tercera generación ===
{{TP/Encabezado/Objeto}}
{{TP/Objeto|Zinc|Al sur de las [[Estudiantes]] Cati-Feli (${parentesis}).}}
{{TP/Fin}}`
    const ctx = contexto("Ruta 121", "hoenn")
    const objetos = leerObjetos(bloque, ctx)
    assert.deepEqual([...objetos.keys()], juegos)
    for (const filas of objetos.values()) {
      assert.deepEqual(filas.map(({ nombre, descripcion }) => [nombre, descripcion]), [["Zinc", descripcion]])
    }
    assert.deepEqual(ctx.avisos, [])
  })
}

for (const { fila, juegos, descripcion, aviso } of [
  {
    fila: "{{TP/Objeto|Zinc|Al sur de las [[Estudiantes]] Cati-Feli.{{sup/3|E}}}}",
    juegos: ["esmeralda"],
    descripcion: "Al sur de las Estudiantes Cati-Feli.",
  },
  {
    fila: "{{TP/Objeto|Zinc|Premio.|nota = {{sup/3|R}}{{sup/3|E}}}}",
    juegos: ["rubi", "esmeralda"],
    descripcion: "Premio.",
  },
  {
    fila: "{{TP/Objeto|Zinc|La entrega por un [[Growlithe]]{{sup/3|R}}/[[Vulpix]]{{sup/3|Z}}.}}",
    juegos: ["rubi", "zafiro", "esmeralda"],
    descripcion: "La entrega por un Growlithe (Rubí)/Vulpix (Zafiro).",
  },
  {
    fila: "{{TP/Objeto|Zinc|Premio (Rojo Fuego).}}",
    juegos: ["rubi", "zafiro", "esmeralda"],
    descripcion: "Premio (Rojo Fuego).",
    aviso: /se ignora la marca/,
  },
]) {
  test(`Ruta 121 asigna «${fila}» a ${juegos.join(", ")}`, () => {
    const ctx = contexto("Ruta 121", "hoenn")
    const objetos = leerObjetos(`=== Tercera generación ===
{{TP/Encabezado/Objeto}}
${fila}
{{TP/Fin}}`, ctx)
    assert.deepEqual([...objetos.keys()], juegos)
    for (const filas of objetos.values()) assert.deepEqual(filas.map((fila) => fila.descripcion), [descripcion])
    assert.equal(ctx.avisos.length, aviso ? 1 : 0)
    if (aviso) assert.match(ctx.avisos[0], aviso)
  })
}

test("la nota del artículo restringe la tienda a Esmeralda y conserva el precio", () => {
  const ctx = contexto("Ruta 121", "hoenn")
  const tiendas = leerTiendas(`=== Tercera generación ===
{{TP/Encabezado/Tienda}}
{{TP/Objeto|Zinc|16 [[PB]]|nota = {{sup/3|E}}}}
{{TP/Fin}}`, ctx)
  assert.deepEqual([...tiendas.keys()], ["esmeralda"])
  assert.equal(tiendas.get("esmeralda")?.[0].articulos[0].precio, 16)
  assert.deepEqual(ctx.avisos, [])
})

test("Ruta 1 de Teselia separa los objetos de las dos parejas de juegos", () => {
  const ctx = contexto("Ruta 1 (Teselia)", "teselia")
  const objetos = leerObjetos(fixture("Ruta_1_Teselia_"), ctx)
  assert.deepEqual(objetos.get("negro"), objetos.get("blanco"))
  assert.deepEqual(objetos.get("negro2"), objetos.get("blanco2"))
  assert.deepEqual(objetos.get("negro")?.map(({ nombre }) => nombre), [
    "Poké Ball", "Poción", "Éter máximo", "Seta grande", "Baya Caquic", "Perla",
  ])
  assert.deepEqual(objetos.get("negro2")?.map(({ nombre }) => nombre), [
    "Ultra Ball", "Poción", "Escama bella", "Restaura todo", "Proteína", "Baya Ziuela",
  ])
  assert.equal(objetos.get("negro")?.at(-1)?.slug, "perla-objeto")
  assert.deepEqual(ctx.avisos, [])
})

test("Ciudad Plateada agrupa los artículos y conserva categorías y precios por generación", () => {
  const tiendas = leerTiendas(fixture("Ciudad_Plateada"), contexto("Ciudad Plateada", "kanto"))
  const rojo = tiendas.get("rojo")?.find(({ nombre }) => nombre === "Primera y tercera generación")
  const oro = tiendas.get("oro")?.find(({ nombre }) => nombre === "Segunda generación")
  assert.equal(tiendas.get("rojo")?.length, 2)
  assert.equal(tiendas.get("oro")?.length, 2)
  assert.deepEqual(rojo?.articulos.slice(0, 2).map(({ nombre, precio, moneda, categoria }) => (
    [nombre, precio, moneda, categoria]
  )), [["Poké Ball", 200, "pm", "Poké Balls"], ["Poción", 300, "pm", "Medicinas"]])
  assert.deepEqual(oro?.articulos.slice(0, 2).map(({ nombre, precio, moneda, categoria }) => (
    [nombre, precio, moneda, categoria]
  )), [["Superball", 600, "pm", "Poké Balls"], ["Superpoción", 700, "pm", "Medicinas"]])
})

test("Ciudad Plateada limita el Repelente de la tienda a la tercera generación", () => {
  const tiendas = leerTiendas(fixture("Ciudad_Plateada"), contexto("Ciudad Plateada", "kanto"))
  const comunes = ["Poké Ball", "Poción", "Antídoto", "Antiparalizador", "Antiquemar", "Despertar", "Cuerda huida"]
  for (const juego of ["rojo", "azul", "amarillo", "rojofuego", "verdehoja"] as const) {
    const tienda = tiendas.get(juego)?.find(({ nombre }) => nombre === "Primera y tercera generación")
    const esperados = juego === "rojofuego" || juego === "verdehoja" ? [...comunes, "Repelente"] : comunes
    assert.deepEqual(tienda?.articulos.map(({ nombre }) => nombre), esperados, juego)
  }
})

test("la MT34 del gimnasio conserva el movimiento enlazado", () => {
  const objetos = leerObjetos(fixture("Gimnasio_de_Ciudad_Plateada"), contexto("Gimnasio de Ciudad Plateada", "kanto"))
  assert.deepEqual(objetos.get("rojo"), [{
    slug: "mt34", nombre: "MT34", descripcion: "Recompensa por derrotar a Brock.", oculto: false,
    cantidad: null, recurrente: false, movimientoMt: "Venganza",
  }])
})

test("una tienda sin título de juegos ni juegos del lugar se descarta con aviso", () => {
  const ciudad = fixture("Ciudad_Plateada")
  const centro = secciones(ciudad).find(({ titulo }) => titulo === "Centro Pokémon")
  assert.ok(centro)
  const desde = ciudad.indexOf("\n", centro.inicio) + 1
  const ctx = { ...contexto("Ciudad Plateada", "kanto"), juegosDelLugar: [] }
  const tiendas = leerTiendas(ciudad.slice(centro.inicio, desde + centro.cuerpo.length), ctx)
  assert.equal(tiendas.size, 0)
  assert.equal(ctx.avisos.length, 1)
  assert.match(ctx.avisos[0], /Centro Pokémon.*se descarta/)
})

test("Frente Batalla conserva sus tiendas en los juegos del lugar con precios en PB", () => {
  const ctx: ContextoLugar = { ...contexto("Frente Batalla (Hoenn)", "hoenn"), juegosDelLugar: ["esmeralda"] }
  const tiendas = leerTiendas(fixture("Frente_Batalla_Hoenn_"), ctx)
  assert.deepEqual([...tiendas.keys()], ["esmeralda"])
  const canje = tiendas.get("esmeralda")
  assert.deepEqual(canje?.map(({ nombre, articulos }) => [nombre, articulos.map((articulo) => articulo.nombre)]), [
    ["Primera cajera", [
      "Póster Beso", "Cojín Beso", "Muñeco de Smoochum", "Muñeco de Togepi", "Muñeco de Meowth",
      "Muñeco de Clefairy", "Muñeco de Ditto", "Muñeco de Cyndaquil", "Muñeco de Chikorita", "Muñeco de Totodile",
    ]],
    ["Segunda cajera", [
      "Muñeco de Lapras", "Muñeco de Snorlax", "Muñeco de Venusaur", "Muñeco de Charizard", "Muñeco de Blastoise",
    ]],
    ["Primera cajera", ["Proteína", "Calcio", "Hierro", "Zinc", "Carburante", "Más PS"]],
    ["Segunda cajera", [
      "Restos", "Garra rápida", "Hierba blanca", "Hierba mental", "Polvo brillo",
      "Roca del rey", "Cinta focus", "Periscopio", "Cinta elegida",
    ]],
  ])
  assert.ok(canje?.every(({ articulos }) => articulos.every(({ moneda }) => moneda === "pb")))
  assert.equal(ctx.avisos.length, 4)
  assert.ok(ctx.avisos.every((aviso) => aviso.includes("asignada a los juegos del lugar")))
})

test("Metro Batalla conserva los precios en PB", () => {
  // Inicio del bloque de la página «Subterráneo de Combates/Metro Batalla» en la caché.
  const bloque = `=== Pokémon Negro y Blanco ===
{{TP/Encabezado/Tienda|Tipo = Lugar}}
{{TP/Objeto|Proteína|1 [[PB]]|Imagen = Sí|Tipo = Lugar}}
{{TP/Objeto|Calcio|1 [[PB]]|Imagen = Sí|Tipo = Lugar}}
{{TP/Objeto|Hierro|1 [[PB]]|Imagen = Sí|Tipo = Lugar}}
`
  const ctx = contexto("Metro Batalla", "teselia")
  const tiendas = leerTiendas(bloque, ctx)
  assert.deepEqual(tiendas.get("negro"), tiendas.get("blanco"))
  assert.deepEqual(tiendas.get("negro")?.[0].articulos[0], {
    slug: "proteina", nombre: "Proteína", precio: 1, moneda: "pb", precioTexto: "1 PB",
    categoria: "Tienda", movimientoMt: null,
  })
  assert.deepEqual(ctx.avisos, [])
})
