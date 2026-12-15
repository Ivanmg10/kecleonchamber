import assert from "node:assert/strict"
import { test } from "node:test"
import {
  casarConLugar, inventarioMapas, juegoMasCercano, juegosDeArchivo,
  nombresDeLugar, ordenarPlantas, plantaDeArchivo,
} from "./mapas"

const sinnoh = "Mapas de ciudades de Sinnoh"
const capturas = "Capturas de Pokémon Oro HeartGold y Pokémon Plata SoulSilver"
const tercera = "Mapas de rutas de Kanto de la tercera generación"

test("el nombre prevalece sobre las categorías y respeta los límites de los tokens", () => {
  for (const [archivo, juegos] of [
    ["HGSS Ruta 32.png", ["heartgold", "soulsilver"]],
    ["Ruta 1 (OPC).png", ["oro", "plata", "cristal"]],
    ["Ciudad Caolín (Versión Negra).png", ["negro"]],
    ["Ciudad Caolín (Versión Blanca).png", ["blanco"]],
    ["Ruta 1 RFVH.png", ["rojofuego", "verdehoja"]],
    ["Ruta_1-Rojo_Fuego.png", ["rojofuego"]],
    ["(C) Ruta 32.png", ["cristal"]],
    ["Ruta 210 Pt.png", ["platino"]],
    ["Negro 2-Ruta 21.png", ["negro2"]],
  ] as const) {
    assert.deepEqual(juegosDeArchivo(archivo, [capturas, sinnoh]), { juegos, senal: "nombre" }, archivo)
  }
  assert.deepEqual(juegosDeArchivo("DP Ruta 1.png", []), { juegos: ["diamante", "perla"], senal: "nombre" })
  assert.equal(juegosDeArchivo("E Ruta 1.png", []), null)
  assert.equal(juegosDeArchivo("Ciudad Algaria ROZA.png", ["Mapas de ciudades de Hoenn"]), null)
  assert.equal(juegosDeArchivo("Ruta 1.png", ["Capturas de Pokémon Rubí Omega y Pokémon Zafiro Alfa"]), null)
  assert.deepEqual(juegosDeArchivo("Ciudad Caolín B2.png", []), { juegos: ["blanco2"], senal: "nombre" })
  assert.equal(juegosDeArchivo("Ciudad Azulona.png", []), null)
})

test("capturas consume nombres completos antes que Oro y Plata, luego generación y región", () => {
  assert.deepEqual(juegosDeArchivo("Mapa.png", [tercera, capturas]), {
    juegos: ["heartgold", "soulsilver"], senal: "capturas",
  })
  assert.deepEqual(juegosDeArchivo("Mapa.png", [sinnoh, tercera]), {
    juegos: ["rojofuego", "verdehoja"], senal: "region-gen",
  })
  assert.deepEqual(juegosDeArchivo("Ciudad Corazón.png", [sinnoh]), {
    juegos: ["diamante", "perla", "platino"], senal: "region",
  })
})

test("nombres alternativos con y sin desambiguación", () => {
  assert.deepEqual(nombresDeLugar("A/B (Johto)"), ["A/B (Johto)", "A", "B (Johto)", "B"])
})

test("la planta conserva las tildes y admite nombres de lugar alternativos", () => {
  for (const [archivo, titulo, planta] of [
    ["Cueva Celeste S1 RFVH.png", "Cueva Celeste", "Sótano 1"],
    ["Ruta Helada OPC PB.png", "Ruta Helada", "Planta baja"],
    ["Gimnasio Pueblo Lavacalda -1.png", "Gimnasio Pueblo Lavacalda", "Sótano 1"],
    ["Zona Safari Bosque HGSS.png", "Zona Safari (Johto)", "Bosque"],
    ["Ciudad Iris HGSS.png", "Ciudad Iris", null],
    ["Tunel roca (interior) OPC.png", "Túnel de Roca/Túnel Roca", "Interior"],
    ["Zona Safari páramo HGSS.png", "Zona Safari", "Páramo"],
    ["Cueva P12.png", "Cueva", "Planta 12"],
    ["Cueva -2.png", "Cueva", "Sótano 2"],
    ["Ciudad Caolín B2.png", "Ciudad Caolín", null],
    ["Escondite Rocket S1 OPC.png", "Escondite Team Rocket", "Sótano 1"],
    ["Mazmorra Rara P1.png", "Cueva Celeste", "Planta 1"],
    ["Gimnasio Ciudad Azulona Interior OPC.png", "Gimnasio de Ciudad Azulona", "Interior"],
    ["Cueva Diglett Ruta 11 Exterior RFVH.png", "Cueva Diglett", "Ruta 11 Exterior"],
    ["Cueva Planta baja.png", "Cueva", "Planta baja"],
  ] as const) {
    assert.equal(plantaDeArchivo(archivo, nombresDeLugar(titulo)), planta, archivo)
  }
})

test("el uso tiene prioridad y, si varios lugares lo usan, decide el nombre", () => {
  const lugares = [
    { slug: "tunel-trigal", titulo: "Túnel Trigal", regiones: ["johto"] },
    { slug: "subterraneo", titulo: "Subterráneo", regiones: ["johto"] },
  ]
  const info = { categorias: ["Mapas de cuevas de Johto"], usadoEn: ["Túnel Trigal"] }
  assert.deepEqual(casarConLugar("Subterraneo PB OPC.png", info, lugares), { slug: "tunel-trigal", por: "uso" })
  info.usadoEn.push("Subterráneo")
  assert.deepEqual(casarConLugar("Subterraneo PB OPC.png", info, lugares), { slug: "subterraneo", por: "uso" })
  assert.equal(casarConLugar("Mapa OPC.png", info, lugares), "ambiguo")
})

test("con varios usos gana el lugar que comparte más palabras con el archivo", () => {
  const lugares = [
    { slug: "pueblo-caoba", titulo: "Pueblo Caoba", regiones: ["johto"] },
    { slug: "gimnasio-de-pueblo-caoba", titulo: "Gimnasio de Pueblo Caoba", regiones: ["johto"] },
  ]
  const info = { categorias: [], usadoEn: ["Pueblo Caoba", "Gimnasio de Pueblo Caoba"] }
  assert.deepEqual(casarConLugar("Gimnasio Pueblo Caoba Interior OPC.png", info, lugares),
    { slug: "gimnasio-de-pueblo-caoba", por: "uso" })
})

test("por nombre exige coincidencia completa y región compatible", () => {
  const lugares = [
    { slug: "mansion", titulo: "Mansión", regiones: ["kanto"] },
    { slug: "ruta-21", titulo: "Ruta 21 (Teselia)", regiones: ["teselia"] },
    { slug: "victoria", titulo: "Ruta de la Victoria/Calle Victoria (Pokémon Negro 2 y Pokémon Blanco 2)", regiones: ["teselia"] },
    { slug: "roca", titulo: "Túnel de Roca/Túnel Roca", regiones: ["kanto"] },
    { slug: "granja", titulo: "Granja Mu-mu", regiones: ["johto"] },
  ]
  const buscar = (archivo: string, categoria: string) =>
    casarConLugar(archivo, { categorias: [categoria], usadoEn: [] }, lugares)
  assert.equal(buscar("Mansión Azulona 1 Suite Presidencial.png", tercera), null)
  assert.equal(buscar("Ruta 210.png", "Mapas de rutas de Teselia"), null)
  assert.equal(buscar("Calle Victoria P1 DPPt.png", "Mapas de cuevas de Sinnoh"), null)
  assert.equal(buscar("Túnel roca OPC PB.png", capturas), null)
  assert.deepEqual(buscar("Granja Mu-mu-HGSS.png", "Mapas de lugares de Johto"),
    { slug: "granja", por: "nombre" })
  assert.deepEqual(buscar("Túnel roca OPC PB.png", tercera), { slug: "roca", por: "nombre" })
  assert.deepEqual(buscar("Ruta 21 (exterior) invierno después (2).png", "Mapas de rutas de Teselia"),
    { slug: "ruta-21", por: "nombre" })
  lugares.push({ slug: "otra", titulo: "Túnel Roca", regiones: ["kanto"] })
  assert.equal(buscar("Túnel roca Sótano 1.png", tercera), "ambiguo")
})

test("ordena plantas y sótanos numéricamente sin modificar la entrada", () => {
  const plantas = ["Sótano 10", "Zona", "Planta 10", null, "Planta baja", "Entrada", "Sótano 2", "Planta 2", "Ático"]
    .map(planta => ({ planta, ruta: "mapa.png" }))
  assert.deepEqual(ordenarPlantas(plantas).map(p => p.planta),
    [null, "Planta baja", "Entrada", "Planta 2", "Planta 10", "Sótano 2", "Sótano 10", "Ático", "Zona"])
  assert.equal(plantas[0].planta, "Sótano 10")
})

test("elige por región, distancia de generación y orden del catálogo", () => {
  assert.equal(juegoMasCercano("oro", ["cristal", "heartgold"]), "cristal")
  assert.equal(juegoMasCercano("negro2", ["negro"]), "negro")
  assert.equal(juegoMasCercano("rojo", ["rojofuego", "heartgold"]), "rojofuego")
  assert.equal(juegoMasCercano("rojo", ["amarillo", "azul"]), "azul")
  assert.equal(juegoMasCercano("rojo", ["oro"]), null)
})

test("inventario recorre ciclos una vez, excluye localizaciones y deduplica archivos", async () => {
  const visitadas: string[] = []
  const info = { categorias: [sinnoh], usadoEn: [], ancho: 300, alto: 400, url: null }
  const mapas = await inventarioMapas({
    async archivosDeCategoria(categoria) {
      visitadas.push(categoria)
      if (categoria === "Mapas") return { archivos: ["A.png"], subcategorias: ["Rutas", "Localizaciones de Kanto"] }
      if (categoria === "Rutas") return { archivos: ["A.png"], subcategorias: ["Mapas", "Sinnoh"] }
      return { archivos: ["B.png"], subcategorias: [] }
    },
    async infoArchivos(archivos) {
      assert.deepEqual(archivos, ["A.png", "B.png"])
      return new Map(archivos.map(archivo => [archivo, info]))
    },
  })
  assert.deepEqual(visitadas, ["Mapas", "Rutas", "Sinnoh"])
  assert.deepEqual(mapas, ["A.png", "B.png"].map(archivo => ({ archivo, ...info })))
})

test("un nombre de juego que es un personaje no cuenta como juego", () => {
  assert.deepEqual(juegosDeArchivo("Encuentro con Rojo OPC.png", []), { juegos: ["oro", "plata", "cristal"], senal: "nombre" })
  assert.deepEqual(juegosDeArchivo("Rojo en el Monte Plateado HGSS.png", []), { juegos: ["heartgold", "soulsilver"], senal: "nombre" })
  assert.deepEqual(juegosDeArchivo("Isla Suprema Esmeralda (bosque).png", []), { juegos: ["esmeralda"], senal: "nombre" })
  assert.equal(plantaDeArchivo("Encuentro con Rojo OPC.png", ["Monte Plateado"]), "Encuentro con Rojo")
})
