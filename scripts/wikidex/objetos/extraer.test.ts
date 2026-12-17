import assert from "node:assert/strict"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { enJuego, esMarca } from "../../../data/enJuego"
import type { Objeto, ObjetoIndice } from "../../../data/tipos"
import { normalizarTitulo } from "../client"
import type { Cliente, PaginaCache } from "../client"
import { escribirAtomico, json, limpiar } from "../comun"
import { mapaLugares } from "../lugares/comun"
import { cargarPokeApi } from "../pokemon/pokeapi"
import { clasificarBolsillo, extraerObjetos } from "./extraer"
import { CATEGORIAS_GEN } from "./ficha"
import { bloquesObtencion } from "./obtencion"
import type { EntradaBloque } from "./respuestas"

const fixtures = [
  ["MT001", 1], ["MT026", 1], ["MO03", 1], ["Poción", 1], ["Piedra Trueno", 1],
  ["Antídoto (objeto)", 1], ["Bici", 1], ["Elíxir/Elixir", 1], ["Pokébola/Poké Ball (objeto)", 1],
  ["Pepita de Oro", 1], ["Restos", 2], ["Baya Frambu", 3], ["Banda Recia", 4],
] as const
const dirCsv = path.join(__dirname, "../pokemon/fixtures/pokeapi")

test("clasifica por máquina, por el bolsillo de PokeAPI y por los casos sin correspondencia", async () => {
  const bolsillo = clasificarBolsillo(await cargarPokeApi(dirCsv))
  const base = { slug: "baya", sprite: null, categoria: null, mt: null }
  assert.equal(bolsillo({ ...base, sprite: "potion", categoria: "MO" }), "mt")
  assert.equal(bolsillo({ ...base, sprite: "potion", mt: { codigo: "MT01", movimiento: {}, precio: {}, medalla: {} } }), "mt")
  assert.equal(bolsillo({ ...base, sprite: "potion" }), "medicinas")
  assert.equal(bolsillo({ ...base, sprite: "poke-ball" }), "balls")
  assert.equal(bolsillo({ ...base, sprite: "thunder-stone" }), "objetos")
  assert.equal(bolsillo({ ...base, slug: "antiparabaya" }), "bayas")
  assert.equal(bolsillo({ ...base, slug: "aroma-energia" }), "objetos")
  assert.equal(bolsillo({ ...base, slug: "desconocido" }), "clave")
})

test("mapaLugares conserva el título y las mitades, quita ambigüedades y resuelve redirecciones", () => {
  const { mapa, ambiguas } = mapaLugares([
    { titulo: "Monte Luna/Monte Moon", slug: "monte-moon" },
    { titulo: "Centro Comercial Azulona", slug: "centro-comercial-azulona" },
    { titulo: "Monte Moon/Otra cueva", slug: "otra-cueva" },
  ], new Map([
    ["Centro Comercial de Azulona", "Centro Comercial Azulona"],
    ["Monte Luna", "Centro Comercial Azulona"],
    ["Monte Moon", "Centro Comercial Azulona"],
    ["Monte de noche", "Monte Luna"],
    ["Monte sin destino", "Monte Moon"],
  ]))
  assert.deepEqual(ambiguas, ["monte moon"])
  assert.deepEqual([...mapa], [
    ["monte luna/monte moon", "monte-moon"], ["monte luna", "monte-moon"],
    ["centro comercial azulona", "centro-comercial-azulona"],
    ["monte moon/otra cueva", "otra-cueva"], ["otra cueva", "otra-cueva"],
    ["centro comercial de azulona", "centro-comercial-azulona"], ["monte de noche", "monte-moon"],
  ])
})

test("extrae con un modelo falso, conserva los bloques fallidos y junta los solapamientos en orden", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-objetos-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const dirData = path.join(dir, "data")
  const dirInforme = path.join(dir, "informe")
  const paginas = new Map<string, PaginaCache>()
  const categorias: Record<string, string[]> = {}
  for (const [titulo, gen] of fixtures) {
    const archivo = titulo.replace(/[^\p{L}\p{N}]/gu, "_") + ".wikitext"
    const wikitext = (await readFile(path.join(__dirname, "../fixtures", archivo), "utf8")).replace(/\r/g, "")
    paginas.set(titulo, { pedido: titulo, titulo, pageid: paginas.size + 1, revid: 123, timestamp: "", wikitext })
    const miembros = categorias[CATEGORIAS_GEN[gen - 1]] ??= []
    miembros.push(titulo)
  }

  const pepita = paginas.get("Pepita de Oro")!
  const amigo = "Amigo Ball"
  paginas.set(amigo, {
    pedido: amigo, titulo: amigo, pageid: paginas.size + 1, revid: 123, timestamp: "",
    wikitext: "{{Objeto|nombre=Amigo Ball}}\n== Obtención ==\n; Pokémon Oro\n* La fabrica Kurt.",
  })
  categorias[CATEGORIAS_GEN[1]].push(amigo)
  categorias[CATEGORIAS_GEN[0]].push("Pepita antigua")
  paginas.set("Pepita antigua", { ...pepita, pedido: "Pepita antigua" })
  const listas = { objetos: [...paginas.keys()], pokemon: [], movimientos: [], lugares: [], eventos: [] }

  const pedidos: string[][] = []
  const cliente: Cliente = {
    async obtenerPaginas(titulos) {
      pedidos.push(titulos)
      return new Map(titulos.map((pedido): [string, PaginaCache] => {
        const clave = normalizarTitulo(pedido)
        if (clave === "Pepita") return [clave, { ...pepita, pedido }]
        if (clave === "Centro Comercial de Azulona") {
          return [clave, { pedido, titulo: "Centro Comercial Azulona", pageid: 20, revid: 1, timestamp: "", wikitext: "" }]
        }
        return [clave, { pedido, titulo: pedido, falta: true }]
      }))
    },
    miembrosCategoria: async () => assert.fail("Se inyectaron las categorías"),
    urlsImagenes: async () => assert.fail("No debe pedir imágenes"),
    descargarImagen: async () => assert.fail("No debe descargar imágenes"),
    peticiones: () => 0,
    deCache: () => 0,
  }
  const escribir = (archivo: string, datos: unknown) => escribirAtomico(path.join(dirData, archivo), json(datos))
  const leer = async <T>(archivo: string): Promise<T> => JSON.parse(await readFile(path.join(dirData, archivo), "utf8"))
  const suelo = { slug: null, oculto: false, cantidad: 1, recurrente: false, descripcion: "Al norte", movimientoMt: null }
  await Promise.all([
    escribir("mt.json", { "1": [["MT01", "megapuno"]] }),
    escribir("lugares.json", [{ slug: "monte-moon" }, { slug: "centro-comercial-azulona" }]),
    escribir("lugares/monte-moon.json", {
      slug: "monte-moon", titulo: "Monte Luna/Monte Moon", tiendas: {},
      objetos: { rojo: [{ ...suelo, nombre: "Pepita" }, { ...suelo, nombre: "Pepita antigua" }] },
    }),
    escribir("lugares/centro-comercial-azulona.json", {
      slug: "centro-comercial-azulona", titulo: "Centro Comercial Azulona", tiendas: {}, objetos: {},
    }),
    escribir("objetos/sobrante.json", {}),
  ])

  const log = t.mock.method(console, "log", () => {})
  const entradasElixir: string[] = []
  let fallarElixir = false
  let llamadas = 0
  const ejecutarModelo = async (_modelo: string, prompt: string) => {
    llamadas++
    const tareas: { id: string; entrada: EntradaBloque & { id: string } }[] = JSON.parse(prompt.split("\nEntradas:\n")[1])
    return JSON.stringify(tareas.map(({ id, entrada }) => {
      assert.equal(entrada.id, id)
      if (entrada.objeto === "Elíxir/Elixir" && entrada.juegos.includes("platino")) entradasElixir.push(entrada.juegos)
      const invalida = (entrada.objeto === "MT026" && entrada.juegos.includes("rojo"))
        || (fallarElixir && entrada.objeto === "Elíxir/Elixir" && entrada.juegos === "platino")
      return { id, vias: entrada.vinetas.map(({ i, candidatos }) => ({
        i, metodo: "suelo", lugares: invalida ? ["Lugar no citado"] : candidatos,
        precio: null, moneda: null, condicion: null,
      })).reverse() }
    }))
  }
  const opciones = { cliente, paginas, categorias, listas, dirData, dirInforme, dirCsv, ejecutarModelo }
  await extraerObjetos(opciones)

  assert.deepEqual(pedidos[0], ["Pepita"])
  assert(pedidos[1].includes("Centro Comercial de Azulona"))
  assert(!pedidos[1].includes("Monte Moon"))
  const indice = await leer<ObjetoIndice[]>("objetos.json")
  assert.equal(indice.length, fixtures.length + 1)
  assert.equal(indice.find(({ slug }) => slug === "pocion")?.bolsillo, "medicinas")
  assert.equal(indice.find(({ slug }) => slug === "mt01")?.bolsillo, "mt")
  await assert.rejects(readFile(path.join(dirData, "objetos/sobrante.json")), { code: "ENOENT" })
  assert(log.mock.calls.some(({ arguments: args }) => args[0] === "peticiones a WikiDex: 0"))

  const mt = await leer<Objeto>("objetos/mt01.json")
  assert.equal(mt.mt?.movimiento["1"], "megapuno")
  assert.equal(mt.mt?.precio["1"]?.compra, 3000)
  assert.deepEqual(mt.obtencion.azul, { igualQue: "rojo" })
  assert.deepEqual(mt.obtencion.amarillo, { igualQue: "rojo" })
  const rojo = enJuego(mt.obtencion, "rojo")
  assert(!esMarca(rojo))
  assert.deepEqual(rojo.vias.map(({ metodo, lugares, precio, moneda }) => ({ metodo, lugares, precio, moneda })), [
    { metodo: "suelo", lugares: ["monte-moon"], precio: null, moneda: null },
    { metodo: "tienda", lugares: ["centro-comercial-azulona"], precio: 3000, moneda: "pm" },
  ])
  const oro = enJuego((await leer<Objeto>("objetos/pocion.json")).obtencion, "oro")
  assert(!esMarca(oro))
  assert(oro.vias.some((via) => via.metodo === "tienda" && via.precio === 300 && via.moneda === "pm"))
  assert.deepEqual((await leer<Objeto>("objetos/pepita-de-oro.json")).alias, ["Pepita"])
  const bola = await leer<Objeto>("objetos/poke-ball.json")
  assert.equal(bola.titulo, "Pokébola/Poké Ball (objeto)")
  assert.match(bola.descripcion, /^La Pokébola,/)
  const fallida = enJuego((await leer<Objeto>("objetos/mt26.json")).obtencion, "rojo")
  assert(esMarca(fallida) && fallida.estado === "sin_estructurar")

  assert.deepEqual(entradasElixir, ["diamante, perla, platino", "platino"])
  const elixir = paginas.get("Elíxir/Elixir")!
  assert(!("falta" in elixir))
  const textos = bloquesObtencion(elixir.wikitext).bloques.filter(({ juegos }) => juegos.includes("platino"))
    .flatMap(({ vinetas }) => vinetas.map(limpiar))
  const platino = enJuego((await leer<Objeto>("objetos/elixir.json")).obtencion, "platino")
  assert(!esMarca(platino))
  assert.equal(platino.texto, textos.join("\n"))
  assert.deepEqual(platino.vias.map(({ texto }) => texto), textos)

  const comprobarBandaRecia = async () => {
    const { obtencion } = await leer<Objeto>("objetos/banda-recia.json")
    for (const [juego, lugar] of [["diamante", "Parque Batalla"], ["perla", "Parque Batalla"], ["platino", "Frente Batalla"]] as const) {
      const valor = enJuego(obtencion, juego)
      assert(!esMarca(valor))
      assert.equal(valor.vias.length, 1)
      assert.match(valor.vias[0].texto, new RegExp(lugar))
      assert.equal(valor.texto, valor.vias[0].texto)
    }
    return obtencion
  }
  const bandaConModelo = await comprobarBandaRecia()
  for (const [juego, lugar] of [["negro2", "Fragata Plasma"], ["blanco2", "Ruta 13"]] as const) {
    const valor = enJuego(bandaConModelo, juego)
    assert(!esMarca(valor))
    assert.equal(valor.vias.length, 2)
    assert.match(valor.vias[1].texto, new RegExp(lugar))
    assert.equal(valor.texto, valor.vias.map(({ texto }) => texto).join("\n"))
  }

  fallarElixir = true
  await extraerObjetos({ ...opciones, dirInforme: path.join(dir, "informe-fallo") })
  assert.deepEqual(enJuego((await leer<Objeto>("objetos/elixir.json")).obtencion, "platino"),
    { estado: "sin_estructurar", texto: textos.join("\n") })

  const llamadasConModelos = llamadas
  const banda = paginas.get("Banda Recia")!
  assert(!("falta" in banda))
  const pruebasRestricciones = [
    "; Pokémon Rubí, Pokémon Zafiro y Pokémon Esmeralda",
    "* Canje por 16 PB (solo en Rubí).",
    "; Pokémon Rojo Fuego y Pokémon Verde Hoja",
    "* Canje por 16 PB (solo en una ocasión).",
    "* Canje por 17 PB (solo en Pokémon Colosseum).",
    "* Canje por 18 PB (solo en Platino).",
  ]
  paginas.set(banda.titulo, {
    ...banda,
    wikitext: banda.wikitext.replace("== Obtención ==", ["== Obtención ==", ...pruebasRestricciones].join("\n")),
  })
  await extraerObjetos({ ...opciones, sinModelos: true })
  assert.equal(llamadas, llamadasConModelos)
  for (const [slug, juego] of [["mt01", "rojo"], ["pocion", "oro"]] as const) {
    const valor = enJuego((await leer<Objeto>(`objetos/${slug}.json`)).obtencion, juego)
    assert(esMarca(valor) && valor.estado === "sin_estructurar")
  }
  const sinModelo = (await leer<ObjetoIndice[]>("objetos.json")).find(({ slug }) => slug === "amigo-ball")
  assert.deepEqual(sinModelo?.juegos, ["oro"])

  const bandaSinModelo = await comprobarBandaRecia()
  for (const juego of ["negro2", "blanco2"] as const) {
    const valor = enJuego(bandaSinModelo, juego)
    assert(esMarca(valor) && valor.estado === "sin_estructurar")
    assert.match(valor.texto, /Fragata Plasma.*\n.*Ruta 13/)
  }
  assert.deepEqual(enJuego(bandaSinModelo, "esmeralda"), { estado: "no_disponible" })
  for (const juego of ["rojofuego", "verdehoja"] as const) {
    const valor = enJuego(bandaSinModelo, juego)
    assert(!esMarca(valor))
    assert.deepEqual(valor.vias.map(({ precio }) => precio), [16, 17, 18])
  }
  const informe = await readFile(path.join(dirInforme, "objetos.md"), "utf8")
  assert.match(informe, /Banda Recia: .*Canje por 17 PB/)
  assert.match(informe, /Banda Recia: .*Canje por 18 PB/)
  assert.doesNotMatch(informe, /Banda Recia: .*Canje por 16 PB/)

  await t.test("separa los canjes de Poción por edición y compacta solo Rubí y Zafiro", async () => {
    const pocion = paginas.get("Poción")!
    assert(!("falta" in pocion))
    paginas.set(pocion.titulo, {
      ...pocion,
      wikitext: [
        pocion.wikitext.split("== Obtención ==")[0],
        "== Obtención ==",
        "; Pokémon Rubí, Pokémon Zafiro y Pokémon Esmeralda",
        "* Canje por 16 PB.{{Sup/3|E}}",
        "* Canje por 17 PB{{sup/3|RZ}}.",
      ].join("\n"),
    })
    await extraerObjetos({ ...opciones, sinModelos: true })
    assert.equal(llamadas, llamadasConModelos)
    const { obtencion } = await leer<Objeto>("objetos/pocion.json")
    assert.deepEqual(obtencion.zafiro, { igualQue: "rubi" })
    assert(!("igualQue" in obtencion.esmeralda))
    for (const [juego, precio] of [["rubi", 17], ["zafiro", 17], ["esmeralda", 16]] as const) {
      const valor = enJuego(obtencion, juego)
      assert(!esMarca(valor))
      assert.deepEqual(valor.vias.map(({ precio }) => precio), [precio])
      assert.equal(valor.vias[0].texto, `Canje por ${precio} PB.`)
      assert.equal(valor.texto, valor.vias[0].texto)
    }
  })
})
