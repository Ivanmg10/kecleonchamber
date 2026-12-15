import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test, type TestContext } from "node:test"
import { enJuego, JUEGOS_PRINCIPALES } from "../../../data/enJuego"
import type { Lugar, LugarIndice, Movimiento } from "../../../data/tipos"
import type { Cliente, InfoArchivo, PaginaCache } from "../client"
import { ejecutarGate, limpiarRegistro } from "../gate"
import { cargarResolutores, extraerLugares } from "./extraer"
import { registrarLugares } from "./gate-lugares"
import { rutaPublica } from "./imagenes"

function clienteFalso(inventario: Record<string, Partial<InfoArchivo>> = {}, ausente?: string): Cliente {
  const inesperada = async () => { throw new Error("Se intentó hacer una petición") }
  return {
    obtenerPaginas: inesperada, miembrosCategoria: inesperada, urlsImagenes: inesperada,
    descargarImagen: inesperada, peticiones: () => 0, deCache: () => 0,
    archivosDeCategoria: async () => ({ archivos: Object.keys(inventario), subcategorias: [] }),
    infoArchivos: async archivos => new Map(archivos.filter(a => a !== ausente).map(a => [a, {
      categorias: [], usadoEn: [], ancho: 10, alto: 10, url: null, ...inventario[a],
    }])),
  }
}

test("el índice de lugares conserva el título y el nombre hispano de cada ficha", async () => {
  const data = path.join(process.cwd(), "data")
  const indice: LugarIndice[] = JSON.parse(await readFile(path.join(data, "lugares.json"), "utf8"))
  assert.ok(indice.length > 0)
  for (const { slug, titulo, nombreHispano } of indice) {
    const ficha: Lugar = JSON.parse(await readFile(path.join(data, "lugares", `${slug}.json`), "utf8"))
    assert.equal(titulo, ficha.titulo, slug)
    assert.equal(nombreHispano, ficha.nombreHispano, slug)
  }
})

test("los resolutores prefieren la forma base y los nombres principales de movimientos", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-resolutores-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(path.join(dir, "pokemon"))
  await mkdir(path.join(dir, "movimientos"))
  await writeFile(path.join(dir, "pokemon.json"), JSON.stringify([
    { nombre: "Shaymin", slug: "shaymin", especie: "shaymin" },
    { nombre: "Shaymin", slug: "shaymin-cielo", especie: "shaymin" },
    { nombre: "Otra forma", slug: "primera", especie: "otra" },
    { nombre: "Otra forma", slug: "segunda", especie: "otra" },
  ]))
  for (const [slug, nombre, hispano] of [
    ["ciclon", "Ciclón", "Tornado"], ["tornado", "Tornado", "Ráfaga de Aire"], ["otro", "Otro", "Otro alias"],
  ]) {
    await writeFile(path.join(dir, "movimientos", slug + ".json"), JSON.stringify({
      slug, nombre, nombreActual: nombre, nombreHispano: hispano, nombrePorGen: { 1: "Nombre común" },
      fuente: { titulo: `${hispano}/${nombre}` },
    }))
  }
  const avisos: string[] = []
  const { resolverPokemon, resolverMovimiento } = await cargarResolutores(dir, avisos)
  assert.equal(resolverPokemon("Shaymin"), "shaymin")
  assert.equal(resolverPokemon("Otra forma"), "primera")
  assert.equal(resolverMovimiento("Tornado"), "tornado")
  assert.equal(resolverMovimiento("Ciclón"), "ciclon")
  assert.equal(resolverMovimiento("Tor-nado"), "tornado")
  assert(avisos.some((aviso) => /Movimiento «nombre comun» ambiguo/.test(aviso)))
  assert(!avisos.some((aviso) => /«(?:tornado|ciclon)»/.test(aviso)))
})

const fixtures = [
  ["Ruta 104", "Ruta_104", "Rutas de Hoenn"],
  ["Ruta 1 (Kanto)", "Ruta_1_Kanto_", "Rutas de Kanto"],
  ["Ruta 1 (Teselia)", "Ruta_1_Teselia_", "Rutas de Teselia"],
  ["Ruta 29", "Ruta_29", "Rutas de Johto"],
  ["Ruta 201", "Ruta_201", "Rutas de Sinnoh"],
  ["Cueva Granito", "Cueva_Granito", "Cuevas y montañas de Hoenn"],
  ["Ciudad Plateada", "Ciudad_Plateada", "Ciudades de Kanto"],
  ["Gimnasio de Ciudad Plateada", "Gimnasio_de_Ciudad_Plateada", "Gimnasios de Kanto"],
  ["Pueblo Paleta", "Pueblo_Paleta", "Pueblos de Kanto"],
  ["Frente Batalla (Hoenn)", "Frente_Batalla_Hoenn_", "Otros lugares de Hoenn"],
] as const

test("extrae las fixtures sin peticiones, compacta bloques y borra los JSON sobrantes", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-extraer-lugares-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const dirData = path.join(dir, "data")
  const dirInforme = path.join(dir, "informe")
  const dirPublic = path.join(dir, "public")
  const paginas = new Map<string, PaginaCache>()
  const categorias: Record<string, string[]> = {}
  for (const [titulo, archivo, categoria] of fixtures) {
    const wikitext = await readFile(path.join(__dirname, "../fixtures", archivo + ".wikitext"), "utf8")
    paginas.set(titulo, { pedido: titulo, titulo, pageid: paginas.size + 1, revid: 123, timestamp: "", wikitext })
    const miembros = categorias[categoria] ??= []
    miembros.push(titulo)
  }
  const centro = "Centro Pokémon"
  const teselia = paginas.get("Ruta 1 (Teselia)")
  assert(teselia && !("falta" in teselia))
  const wikitext = teselia.wikitext.split(/^==/m)[0]
  paginas.set(centro, { ...teselia, pedido: centro, titulo: centro, wikitext })
  categorias["Edificios de Hoenn"] = [centro]
  categorias["Edificios de Kanto"] = [centro]
  const ruta104 = paginas.get("Ruta 104")
  assert(ruta104 && !("falta" in ruta104))
  const cueva = paginas.get("Cueva Granito")
  assert(cueva && !("falta" in cueva))
  paginas.set(cueva.titulo, {
    ...cueva,
    wikitext: cueva.wikitext + "\n== Pokémon ==\n=== Acceso de prueba ===\n[[Imagen:Foto de prueba ágil.png]]\n"
      + "{{TP/Encabezado/Caminando}}\n{{TP/Entrada RZE|Zubat|Sí|Sí|Sí|10|50%}}\n{{TP/Fin}}\n"
      + "=== Salida de prueba ===\n[[File:Foto ausente.png]]\n"
      + "{{TP/Encabezado/Caminando}}\n{{TP/Entrada RZE|Zubat|Sí|Sí|Sí|10|50%}}\n{{TP/Fin}}\n",
  })
  for (const [titulo, generaciones] of [
    ["Ruta de Gen VI", "[[Sexta generación|Sexta]]"],
    ["Ruta de Gen III y VI", "{{gen|3}} {{gen|6}}"],
  ] as const) {
    paginas.set(titulo, {
      ...ruta104, pedido: titulo, titulo, wikitext: ruta104.wikitext.replace("{{Ruta", `{{Ruta\n| generaciones = ${generaciones}`),
    })
    categorias["Rutas de Hoenn"].push(titulo)
  }
  const plateada = paginas.get("Gimnasio de Ciudad Plateada")
  assert(plateada && !("falta" in plateada))
  const tituloVariantes = "Gimnasio con variantes"
  const formasPosteriores = ["Ninetales de Alola", "Mega-Blastoise", "Meowth de Galar"]
  const entrenadoresDePrueba = [...formasPosteriores, "Ninetales"].map((nombre) =>
    `{{TE/Entrenador\n| EdPok = RA\n| Entrenador = Campista\n| P1 = ${nombre}\n| NvP1 = 10\n}}`,
  ).join("\n")
  paginas.set(tituloVariantes, {
    ...plateada, pedido: tituloVariantes, titulo: tituloVariantes,
    wikitext: plateada.wikitext.replace("{{Gimnasio", "{{Gimnasio\n| generaciones = Primera, Segunda, Tercera y Cuarta")
      .replace("| P1 = Diglett", "| P1 = Wormadam basura")
      .replace("| P2 = Sandshrew", "| P2 = Unown K")
      .replace("| P1 = Geodude", "| P1 = Basculin azul")
      .replace("| P2 = Onix", "| P2 = Meowth/Pikachu")
      .replace("| P1 = Rhyhorn", "| P1 = Goodra")
      .replace("| M1P1 = Arañazo", "| M1P1 = Come sueños")
      .replace("| M1P2 = Arañazo", "| M1P2 = Hiper colmillo")
      .replace("| M2P2 = Ataque arena", "| M2P2 = A.ta.que\n| M3P2 = A-taque")
      .replace("=== Pokémon Amarillo ===", `${entrenadoresDePrueba}\n\n=== Pokémon Amarillo ===`),
  })
  categorias["Gimnasios de Kanto"].push(tituloVariantes)
  const listas = {
    pokemon: [], movimientos: [], objetos: [], eventos: [],
    lugares: [...paginas.keys(), "Lugar de Aura"],
  }
  const cliente = clienteFalso()
  const log = t.mock.method(console, "log", () => {})

  await mkdir(path.join(dirData, "lugares"), { recursive: true })
  await mkdir(path.join(dirData, "movimientos"))
  await mkdir(path.join(dirData, "pokemon"))
  await writeFile(path.join(dirData, "pokemon/mega-blastoise.json"), "{}")
  for (const archivo of ["pokemon.json", "movimientos.json"]) {
    await writeFile(path.join(dirData, archivo), await readFile(path.join(__dirname, "../../../data", archivo)))
  }
  for (const archivo of ["rapidez.json", "venganza.json", "comesuenos.json", "hipcolmillo.json"]) {
    const detalle = path.join("movimientos", archivo)
    const movimiento = JSON.parse(await readFile(path.join(__dirname, "../../../data", detalle), "utf8")) as Movimiento
    // Los dos alias chocan solo al compactarlos.
    if (movimiento.slug === "rapidez") movimiento.nombreHispano = "A-taque"
    if (movimiento.slug === "venganza") movimiento.nombreHispano = "Ata-que"
    await writeFile(path.join(dirData, detalle), JSON.stringify(movimiento))
  }
  await writeFile(path.join(dirData, "lugares/sobrante.json"), "{}")
  await mkdir(path.join(dirPublic, "wikidex/lugares"), { recursive: true })
  for (const archivo of ["ruta-104.png", "ruta-104-mapa.gif", "ruta-1-teselia.png", "foto-de-prueba-agil.png"]) {
    await writeFile(path.join(dirPublic, "wikidex/lugares", archivo), "")
  }

  const aliasObjetos = new Map([["pokeball", "poke-ball"]])
  const sprites = new Map([["Poción", "potion"]])
  await writeFile(path.join(dirData, "objetos.json"), '[{"slug":"poke-ball"}]')
  await extraerLugares({
    dirData, dirInforme, dirPublic, sinImagenes: true, cliente, paginas, listas, categorias, aliasObjetos,
    spriteObjeto: (nombre) => sprites.get(nombre) ?? null,
  })

  async function leer<T>(archivo: string): Promise<T> {
    return JSON.parse(await readFile(path.join(dirData, archivo), "utf8")) as T
  }
  const indice = await leer<LugarIndice[]>("lugares.json")
  assert.equal(indice.length, 14)
  const genVI = await leer<Lugar>("lugares/ruta-de-gen-vi.json")
  assert.deepEqual(indice.find((lugar) => lugar.slug === genVI.slug)?.juegos, [])
  for (const campo of [genVI.encuentros, genVI.objetos, genVI.tiendas, genVI.entrenadores, genVI.imagen]) {
    for (const juego of JUEGOS_PRINCIPALES) assert.deepEqual(campo[juego], { estado: "no_disponible" })
  }
  const mixta = await leer<Lugar>("lugares/ruta-de-gen-iii-y-vi.json")
  assert.deepEqual(indice.find((lugar) => lugar.slug === mixta.slug)?.juegos, ["rubi", "zafiro", "esmeralda"])
  assert(Array.isArray(enJuego(mixta.encuentros, "rubi")))
  const ruta = await leer<Lugar>("lugares/ruta-104.json")
  assert.equal(Object.hasOwn(ruta, "imagenesZona"), false)
  assert.deepEqual((await leer<Lugar>("lugares/cueva-granito.json")).imagenesZona, {
    "Acceso de prueba": "/wikidex/lugares/foto-de-prueba-agil.png",
  })
  assert.equal(ruta.tipo, "ruta")
  assert.deepEqual(ruta.regiones, ["hoenn"])
  assert.match(ruta.descripcion, /^La ruta 104 es una ruta terrestre/)
  assert.equal(ruta.fuente.revid, 123)
  const esmeralda = enJuego(ruta.encuentros, "esmeralda")
  const rubi = enJuego(ruta.encuentros, "rubi")
  assert(Array.isArray(esmeralda) && Array.isArray(rubi))
  assert.equal(esmeralda.length, 10)
  assert.equal(rubi.length, 9)
  assert.deepEqual(ruta.encuentros.zafiro, { igualQue: "rubi" })
  assert.deepEqual(ruta.encuentros.rojo, { estado: "no_disponible" })
  for (const juego of ["rubi", "zafiro", "esmeralda"] as const) {
    assert.equal(ruta.imagen[juego], "/wikidex/lugares/ruta-104.png")
  }
  assert.equal(ruta.mapa, "/wikidex/lugares/ruta-104-mapa.gif")
  const objetosRuta = enJuego(ruta.objetos, "rubi")
  assert(Array.isArray(objetosRuta))
  assert.equal(objetosRuta.find(({ nombre }) => nombre === "Poké Ball")?.slug, "poke-ball")
  assert.equal(objetosRuta.find(({ nombre }) => nombre === "Poción")?.slug, null)
  assert.equal(objetosRuta.find(({ nombre }) => nombre === "Poción")?.sprite, "potion")
  const ciudad = await leer<Lugar>("lugares/ciudad-plateada.json")
  const tiendas = enJuego(ciudad.tiendas, "rojo")
  assert(Array.isArray(tiendas))
  assert.equal(tiendas.flatMap(({ articulos }) => articulos).find(({ nombre }) => nombre === "Poké Ball")?.slug, "poke-ball")
  assert.deepEqual(indice.find((lugar) => lugar.slug === ruta.slug)?.juegos, ["rubi", "zafiro", "esmeralda"])

  const multirregional = await leer<Lugar>("lugares/centro-pokemon.json")
  assert.deepEqual(multirregional.regiones, ["kanto", "hoenn"])
  assert.deepEqual(Object.entries(multirregional.imagen).filter(([, valor]) => typeof valor === "string")
    .map(([juego]) => juego), ["rojo", "azul"])
  const gimnasio = await leer<Lugar>("lugares/gimnasio-de-ciudad-plateada.json")
  const rojo = enJuego(gimnasio.entrenadores, "rojo")
  assert(Array.isArray(rojo))
  assert.deepEqual(rojo.map(({ clase }) => clase), ["Campista", "Brock"])
  const recuentos = JUEGOS_PRINCIPALES.flatMap((juego) => {
    const bloque = enJuego(gimnasio.entrenadores, juego)
    return Array.isArray(bloque) ? [[juego, bloque.length] as const] : []
  })
  assert.deepEqual(Object.fromEntries(recuentos), {
    rojo: 2, azul: 2, amarillo: 2, oro: 2, plata: 2, cristal: 3,
    rojofuego: 2, verdehoja: 2, heartgold: 4, soulsilver: 4,
  })
  const movimientos = Object.values(gimnasio.entrenadores).flatMap((bloque) => Array.isArray(bloque)
    ? bloque.flatMap((e) => e.equipo.flatMap((p) => p.movimientos))
    : [])
  assert(movimientos.some((m) => m.nombre === "Rapidez" && m.slug === "rapidez"))
  assert(movimientos.some((m) => m.nombre === "Venganza" && m.slug === "venganza"))
  assert(!movimientos.some((m) => m.nombre === "Rayo Hielo"))
  const variantes = await leer<Lugar>("lugares/gimnasio-con-variantes.json")
  for (const [juego, cantidad] of [["oro", 2], ["plata", 2], ["cristal", 3]] as const) {
    const entrenadores = enJuego(variantes.entrenadores, juego)
    assert(Array.isArray(entrenadores) && entrenadores.length === cantidad)
    assert(entrenadores.some(e => e.equipo.some(p => p.movimientos.some(m => m.nombre === "Rapidez" && m.slug === "rapidez"))))
  }
  const equipos = enJuego(variantes.entrenadores, "rojo")
  assert(Array.isArray(equipos))
  assert.deepEqual(equipos.flatMap((e) => e.equipo.map((p) => p.slug)), ["wormadam-basura", "unown", "basculin", "pikachu", "ninetales"])
  assert.deepEqual(equipos[0].equipo.map((p) => p.movimientos[0]?.slug), ["comesuenos", "hipcolmillo"])
  assert.deepEqual(equipos[0].equipo[1].movimientos.slice(1), [
    { nombre: "A.ta.que", slug: null }, { nombre: "A-taque", slug: "rapidez" },
  ])
  await assert.rejects(readFile(path.join(dirData, "lugares/sobrante.json")), { code: "ENOENT" })
  const informe = await readFile(path.join(dirInforme, "lugares.md"), "utf8")
  assert.match(informe, /Lugares sin presencia en Gen I–V según su campo generaciones \(1\)\r?\n\r?\n- Ruta de Gen VI/)
  assert.match(informe, /Entrenadores descartados por Pokémon fuera de Gen I–V \(4\)/)
  for (const nombre of ["Goodra", ...formasPosteriores]) {
    assert(informe.includes(`descartado por un Pokémon fuera de Gen I–V: «${nombre}»`))
  }
  assert.match(informe, /Clave compacta de movimiento «ataque» ambigua entre rapidez y venganza/)
  assert.match(informe, /Páginas que faltan \(0\)/)
  assert.match(informe, /Centro Pokémon/)
  assert.match(informe, /bloques asignados a los juegos del lugar/i)
  assert.match(await readFile(path.join(dirInforme, "muestra-lugares.html"), "utf8"), /lugares/)
  assert(log.mock.calls.some(({ arguments: args }) => args[0] === "peticiones a WikiDex: 0"))

  limpiarRegistro()
  t.after(limpiarRegistro)
  registrarLugares(dirData, dirPublic)
  await ejecutarGate()
  const fallos = log.mock.calls.map(({ arguments: args }) => String(args[0])).filter((linea) => linea.startsWith("✗"))
  assert.deepEqual(fallos, ["✗ lugares · recuentos", "✗ orre · oscuros", "✗ orre · casos fijos"])
})

const conObjetos = "\n== Objetos ==\n{{TP/Encabezado/Objeto}}\n{{TP/Objeto|Poción|En el suelo}}\n{{TP/Fin}}"

async function extraerEjemplos(t: TestContext, cliente: Cliente, ejemplos: string[][], locales?: string[]) {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-mapas-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  t.mock.method(console, "log", () => {})
  await mkdir(path.join(dir, "movimientos"))
  await writeFile(path.join(dir, "pokemon.json"), "[]")
  await mkdir(path.join(dir, "wikidex/lugares"), { recursive: true })
  for (const archivo of locales ?? []) await writeFile(path.join(dir, rutaPublica(archivo)), "")
  const paginas = new Map<string, PaginaCache>()
  const categorias: Record<string, string[]> = {}
  for (const [titulo, categoria, wikitext] of ejemplos) {
    paginas.set(titulo, { pedido: titulo, titulo, pageid: paginas.size + 1, revid: 1, timestamp: "", wikitext })
    const miembros = categorias[categoria] ??= []
    miembros.push(titulo)
  }
  await extraerLugares({
    cliente, categorias, paginas, dirData: dir, dirInforme: dir, dirPublic: dir, sinImagenes: locales !== undefined,
    listas: { lugares: [...paginas.keys()], pokemon: [], movimientos: [], objetos: [], eventos: [] },
    aliasObjetos: new Map(), spriteObjeto: () => null,
  })
  const indice: LugarIndice[] = JSON.parse(await readFile(path.join(dir, "lugares.json"), "utf8"))
  return {
    ficha: async (slug: string): Promise<Lugar> => JSON.parse(await readFile(path.join(dir, "lugares", slug + ".json"), "utf8")),
    entrada: (slug: string) => indice.find(l => l.slug === slug)!,
    informe: await readFile(path.join(dir, "lugares.md"), "utf8"),
  }
}

test("recorta juegos por encabezados, imagen y corrección manual antes de asignar mapas", async t => {
  const cliente = clienteFalso({ "Ruta 99 OPC.png": { usadoEn: ["Ruta 99"] } })
  const { ficha, entrada, informe } = await extraerEjemplos(t, cliente, [
    ["Ruta 48", "Rutas de Johto", "{{Ruta}}\n=== [[Cuarta generación]] ===" + conObjetos],
    ["Ruta 99", "Rutas de Johto", "{{Ruta| imagen = Ruta 99 HGSS.png }}"],
    ["Isla Cereza", "Islas de Kanto", "{{Isla|generaciones={{gen|1}}}}" + conObjetos],
    ["Ruta vacía", "Rutas de Johto", "{{Ruta}}\n== Primera_generación =="],
    ["Ruta con ficha", "Rutas de Johto", "{{Ruta|generaciones={{gen|2}}}}\n==== Cuarta generación ====" + conObjetos],
  ], ["Ruta 99 HGSS.png", "Ruta 99 OPC.png"])
  assert.deepEqual(entrada("ruta-48").juegos, ["heartgold", "soulsilver"])
  assert.deepEqual(entrada("ruta-con-ficha").juegos, ["oro", "plata", "cristal"])
  assert.deepEqual(entrada("ruta-99").juegos, ["heartgold", "soulsilver"])
  assert.deepEqual(entrada("isla-cereza").juegos, ["rojofuego", "verdehoja"])
  const ruta = await ficha("ruta-99")
  assert.equal(ruta.imagen.heartgold, rutaPublica("Ruta 99 HGSS.png"))
  assert.equal(ruta.imagen.soulsilver, ruta.imagen.heartgold)
  assert.equal(ruta.mapas, undefined)
  for (const lugar of [ruta, await ficha("isla-cereza")]) {
    const indice = entrada(lugar.slug)
    for (const juego of JUEGOS_PRINCIPALES.filter(j => !indice.juegos.includes(j))) {
      for (const campo of [lugar.imagen, indice.imagen, lugar.encuentros, lugar.objetos, lugar.tiendas, lugar.entrenadores]) {
        assert.deepEqual(campo[juego], { estado: "no_disponible" })
      }
    }
  }
  assert.deepEqual(entrada("ruta-vacia").juegos, ["oro", "plata", "cristal", "heartgold", "soulsilver"])
  assert.match(informe, /Ruta vacía: .*no coinciden con la región/)
  assert.match(informe, /Lugar sin juegos \(1\)\s+- Ruta vacía/)
  assert.match(informe, /Juegos sin confirmar \(1\)\s+- Ruta 99/)
})

test("elige por señal y área, ordena plantas y respeta los mapas revisados y las exclusiones", async t => {
  const uso = { usadoEn: ["Cueva Clara"] }
  const inventario = {
    "Cueva Clara S2 Cristal.png": uso,
    "Cueva Clara PB Cristal.png": uso,
    "Cueva Clara S1 Cristal.png": uso,
    "Cueva Clara S1 Cristal.jpg": { ...uso, ancho: 20 },
    "Cueva Clara PB.jpg": { ...uso, categorias: ["Capturas de Pokémon Cristal"], ancho: 300 },
    "Bosque Claro.png": { categorias: ["Mapas de bosques de Johto"] },
    "Bosque Claro HGSS.png": { usadoEn: ["Bosque Claro"] },
    "Torre OPC.png": { usadoEn: ["Torre"] },
    "Roca Musgo OPC.png": { usadoEn: ["Roca Musgo"] },
    "Cloacas N2B2.png": { usadoEn: ["Cloacas Porcelana"] },
    "Compartido.png": { usadoEn: ["Bosque Claro", "Cueva Clara"] },
    "Sin dueño.png": {},
  }
  const revisados = ["con agua", "sin agua", "salas traseras"].map(p => "Cloacas Porcelana " + p + " N2B2.png")
  const { ficha, entrada, informe } = await extraerEjemplos(t, clienteFalso(inventario), [
    ["Cueva Clara", "Cuevas y montañas de Johto", "{{Cueva}}" + conObjetos],
    ["Bosque Claro", "Bosques de Johto", "{{Bosque}}" + conObjetos],
    ["Torre", "Edificios de Johto", "{{Edificio|imagen HGSS=Foto.png}}" + conObjetos],
    ["Roca Musgo", "Otros lugares de Johto", "{{Lugar}}" + conObjetos],
    ["Ruta sin mapa", "Rutas de Johto", "{{Ruta|imagen HGSS=Foto.png}}" + conObjetos],
    ["Cloacas Porcelana", "Otros lugares de Teselia", "{{Lugar|imagen N2B2=Foto.png}}"],
  ], [...Object.keys(inventario), ...revisados, "Foto.png"])
  const cueva = await ficha("cueva-clara")
  const plantas = [
    { planta: "Planta baja", ruta: rutaPublica("Cueva Clara PB Cristal.png") },
    { planta: "Sótano 1", ruta: rutaPublica("Cueva Clara S1 Cristal.jpg") },
    { planta: "Sótano 2", ruta: rutaPublica("Cueva Clara S2 Cristal.png") },
  ]
  assert.deepEqual(cueva.mapas?.cristal, { origen: "juego", juego: "cristal", plantas })
  assert.deepEqual(cueva.mapas?.oro, { origen: "otro_juego", juego: "cristal", plantas })
  assert.equal(cueva.imagen.oro, plantas[0].ruta)
  assert.deepEqual(entrada(cueva.slug).imagen, cueva.imagen)
  const bosque = await ficha("bosque-claro")
  assert.equal(bosque.mapas?.heartgold?.origen, "juego")
  assert.equal(bosque.mapas?.oro?.origen, "generico")
  assert.equal(bosque.imagen.oro, rutaPublica("Bosque Claro.png"))
  const cloacas = await ficha("cloacas-porcelana")
  assert.deepEqual(cloacas.mapas?.negro2?.plantas.map(p => p.ruta), revisados.map(rutaPublica))
  assert.deepEqual(Object.keys(cloacas.mapas ?? {}), ["negro2", "blanco2"])
  const torre = await ficha("torre")
  assert.equal(torre.mapas, undefined)
  assert.deepEqual(torre.imagen.oro, { estado: "sin_datos_en_origen" })
  assert.equal((await ficha("roca-musgo")).mapas, undefined)
  const ruta = await ficha("ruta-sin-mapa")
  assert.equal(ruta.mapas, undefined)
  assert.equal(ruta.imagen.oro, rutaPublica("Foto.png"))
  assert.match(informe, /## Mapas/)
  assert.match(informe, /\| oro \| 0 \| 1 \| 1 \| 1 \| 1 \|/)
  assert.match(informe, /\| cueva \| 1 \| 0 \| 4 \| 0 \| 0 \|/)
  assert.match(informe, /Sin mapa[\s\S]*oro[\s\S]*Ruta sin mapa.*ruta-sin-mapa/)
  assert.doesNotMatch(informe.split("### Sin mapa")[1].split("### Mapas ambiguos")[0], /Roca Musgo|Torre/)
  assert.match(informe, /Mapas ambiguos \(1\)\s+- Compartido.png/)
  assert.match(informe, /sin casar: 1/)
})

test("consulta la categoría de una foto ajena al inventario y descarga todas las plantas junto con ella", async t => {
  const plantas = ["Ruta 40 PB HGSS.png", "Ruta 40 S1 HGSS.png"]
  const cliente = clienteFalso({
    "Costa.png": { categorias: ["Capturas de Pokémon Oro HeartGold y Pokémon Plata SoulSilver"] },
    [plantas[0]]: { usadoEn: ["Ruta 40"] },
    [plantas[1]]: { usadoEn: ["Ruta 40"] },
  })
  cliente.archivosDeCategoria = async () => ({ archivos: plantas, subcategorias: [] })
  cliente.urlsImagenes = async nombres => new Map(nombres.map(n => [n, n]))
  const descargas: string[] = []
  cliente.descargarImagen = async (archivo, destino) => {
    descargas.push(archivo)
    await writeFile(destino, "")
    return "descargada"
  }
  const { ficha, entrada } = await extraerEjemplos(t, cliente, [
    ["Ruta 40", "Rutas de Johto", "{{Ruta|imagen=Costa.png}}"],
  ])
  assert.deepEqual(descargas.sort(), ["Costa.png", ...plantas])
  assert.deepEqual(entrada("ruta-40").juegos, ["heartgold", "soulsilver"])
  assert.deepEqual((await ficha("ruta-40")).mapas?.heartgold?.plantas.map(p => p.ruta), plantas.map(rutaPublica))
})

test("un cliente sin consultas de archivos falla al extraer mapas", async t => {
  const cliente = clienteFalso()
  delete cliente.infoArchivos
  await assert.rejects(extraerEjemplos(t, cliente, [
    ["Ruta 40", "Rutas de Johto", "{{Ruta}}"],
  ]), /El cliente no admite consultas de archivos/)
})

test("falla si falta un archivo revisado en WikiDex", async t => {
  const archivo = "Acceso al Frente.png"
  await assert.rejects(extraerEjemplos(t, clienteFalso({}, archivo), [
    ["Acceso al Frente", "Otros lugares de Johto", "{{Lugar}}"],
  ]), { message: "mapas-revisados.json: no existe en WikiDex: " + archivo })
})

test("una página ausente conserva los JSON y el índice de la extracción anterior", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-extraer-lugares-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const dirData = path.join(dir, "data")
  const dirInforme = path.join(dir, "informe")
  const dirPublic = path.join(dir, "public")
  const categorias = { "Rutas de Hoenn": ["Ruta 104"], "Rutas de Johto": ["Ruta 29"] }
  const listas = { pokemon: [], movimientos: [], objetos: [], eventos: [], lugares: ["Ruta 104", "Ruta 29"] }
  const paginas = new Map<string, PaginaCache>()
  for (const titulo of listas.lugares) {
    const archivo = titulo.replace(" ", "_") + ".wikitext"
    const wikitext = await readFile(path.join(__dirname, "../fixtures", archivo), "utf8")
    paginas.set(titulo, { pedido: titulo, titulo, pageid: paginas.size + 1, revid: 123, timestamp: "", wikitext })
  }
  paginas.delete("Ruta 29")
  const inesperada = async () => { throw new Error("Se intentó hacer una petición") }
  const cliente: Cliente = {
    obtenerPaginas: inesperada, miembrosCategoria: inesperada, urlsImagenes: inesperada,
    descargarImagen: inesperada, peticiones: () => 0, deCache: () => paginas.size,
  }
  t.mock.method(console, "log", () => {})

  await mkdir(path.join(dirData, "lugares"), { recursive: true })
  await mkdir(path.join(dirData, "movimientos"))
  await writeFile(path.join(dirData, "pokemon.json"), "[]")
  const anteriores = [
    ["lugares.json", '[{"slug":"ruta-104"},{"slug":"ruta-29"}]\n'],
    ["lugares/ruta-104.json", '{"slug":"ruta-104"}\n'],
    ["lugares/ruta-29.json", '{"slug":"ruta-29"}\n'],
  ] as const
  for (const [archivo, contenido] of anteriores) await writeFile(path.join(dirData, archivo), contenido)

  await assert.rejects(
    extraerLugares({ dirData, dirInforme, dirPublic, sinImagenes: true, cliente, paginas, listas, categorias, spriteObjeto: () => null }),
    /Faltan 1 .*Ruta 29/,
  )
  for (const [archivo, contenido] of anteriores) {
    assert.equal(await readFile(path.join(dirData, archivo), "utf8"), contenido, archivo)
  }
  assert.match(await readFile(path.join(dirInforme, "lugares.md"), "utf8"), /Páginas que faltan \(1\)\r?\n\r?\n- Ruta 29/)
})
