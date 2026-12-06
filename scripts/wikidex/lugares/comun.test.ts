import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import {
  CATEGORIAS_LUGAR, canaDe, juegosDeRegiones, juegosDeTitulo, juegosMasAntiguos, momentoDe, nivelDe,
  nombreYEnlace, porcentajeDe, precioDe, regionDeCategoria, sexoDe, tipoDeCategoria,
} from "./comun"
import { plantillasLlamadas, secciones } from "../wikitext"

const fixtureLugar = (n: string) => readFileSync(path.join(__dirname, "..", "fixtures", n + ".wikitext"), "utf8")

test("categorías de lugar en orden de prioridad y región", () => {
  assert.equal(CATEGORIAS_LUGAR.length, 45)
  assert.equal(new Set(CATEGORIAS_LUGAR).size, 45)
  assert.deepEqual(CATEGORIAS_LUGAR.slice(0, 6), [
    "Gimnasios de Kanto", "Gimnasios de Johto", "Gimnasios de Hoenn", "Gimnasios de Sinnoh",
    "Gimnasios de Teselia", "Ciudades de Kanto",
  ])
  assert.equal(CATEGORIAS_LUGAR.at(-1), "Otros lugares de Teselia")
  assert.equal(tipoDeCategoria("Rutas de Kanto"), "ruta")
  assert.equal(regionDeCategoria("Rutas de Kanto"), "kanto")
  assert.equal(tipoDeCategoria("Otros lugares de Hoenn"), "otro")
  assert.equal(tipoDeCategoria("Lugares de Aura"), null)
  assert.equal(regionDeCategoria("Lugares de Aura"), null)
})

test("juegos de varias regiones en orden de catálogo", () => {
  assert.deepEqual(juegosDeRegiones(["hoenn", "johto", "johto"]), [
    "oro", "plata", "cristal", "rubi", "zafiro", "esmeralda", "heartgold", "soulsilver",
  ])
  assert.deepEqual(juegosDeRegiones([]), [])
})

test("juegosDeTitulo reconoce ediciones y generaciones", () => {
  const kanto = juegosDeRegiones(["kanto"])
  const comprobar = (pagina: string, titulo: string, esperado: ReturnType<typeof juegosDeTitulo>) => {
    const seccion = secciones(fixtureLugar(pagina)).find((seccion) => seccion.titulo === titulo)
    assert.ok(seccion, titulo)
    assert.deepEqual(juegosDeTitulo(seccion.titulo, kanto), esperado)
  }
  comprobar("Ruta_104", "Pokémon Rubí y Zafiro", ["rubi", "zafiro"])
  comprobar("Ruta_1_Kanto_", "Pokémon Oro, Plata y Cristal", ["oro", "plata", "cristal"])
  comprobar("Ruta_1_Teselia_", "Pokémon Negro 2 y Blanco 2", ["negro2", "blanco2"])
  comprobar("Ruta_1_Kanto_", "Pokémon Oro HeartGold y Plata SoulSilver", ["heartgold", "soulsilver"])
  comprobar("Ruta_1_Kanto_", "Tercera generación", ["rojofuego", "verdehoja"])
  comprobar("Ciudad_Plateada", "Primera y tercera generación", ["rojo", "azul", "amarillo", "rojofuego", "verdehoja"])
  comprobar("Ruta_1_Kanto_", "Séptima generación", [])
  comprobar("Gimnasio_de_Ciudad_Plateada", "Revanchas", null)
})

test("juegosDeTitulo distingue los remakes de Gen VI+ de los juegos originales", () => {
  const juegos = juegosDeRegiones(["hoenn", "sinnoh"])
  assert.deepEqual(juegosDeTitulo("Pokémon Rubí Omega y Zafiro Alfa", juegos), [])
  assert.deepEqual(juegosDeTitulo("Pokémon Rubí Omega y Pokémon Zafiro Alfa", juegos), [])
  assert.deepEqual(juegosDeTitulo("Pokémon Diamante Brillante y Perla Reluciente", juegos), [])
  assert.deepEqual(juegosDeTitulo("Pokémon Rubí y Zafiro", juegos), ["rubi", "zafiro"])
  assert.deepEqual(juegosDeTitulo("Pokémon Diamante y Perla", juegos), ["diamante", "perla"])
  assert.deepEqual(juegosDeTitulo("Pokémon Rubí Omega y Pokémon Esmeralda", juegos), ["esmeralda"])
  assert.equal(juegosDeTitulo("Revanchas", juegos), null)
})

test("juegosDeTitulo excluye Let's Go y los juegos derivados sin confundir los títulos genéricos", () => {
  const kanto = juegosDeRegiones(["kanto"])
  for (const titulo of [
    "Pokémon: Let's Go, Pikachu! y Pokémon: Let's Go, Eevee!",
    "[[Pokémon: Let's Go, Pikachu! y Pokémon: Let's Go, Eevee!]]",
    "Pokémon: Let’s Go, Pikachu",
    "Pokémon Stadium",
    "Pokémon Stadium 2",
    "Pokémon Colosseum",
    "En Pokémon XD: Tempestad Oscura",
  ]) {
    assert.deepEqual(juegosDeTitulo(titulo, kanto), [], titulo)
  }
  for (const titulo of ["Tienda Pokémon", "Centro Pokémon", "Tienda Atleta", "Centro Pokémon y tienda Pokémon", "Anexo AXD"]) {
    assert.equal(juegosDeTitulo(titulo, kanto), null, titulo)
  }
  assert.deepEqual(juegosDeTitulo("Pokémon Rojo y Azul", kanto), ["rojo", "azul"])
})

test("juegosMasAntiguos corta el primer grupo que contiene algún juego del lugar", () => {
  assert.deepEqual(juegosMasAntiguos(juegosDeRegiones(["kanto"])), ["rojo", "azul"])
  assert.deepEqual(juegosMasAntiguos(juegosDeRegiones(["johto"])), ["oro", "plata"])
  assert.deepEqual(juegosMasAntiguos(juegosDeRegiones(["hoenn"])), ["rubi", "zafiro"])
  assert.deepEqual(juegosMasAntiguos(juegosDeRegiones(["sinnoh"])), ["diamante", "perla"])
  assert.deepEqual(juegosMasAntiguos(juegosDeRegiones(["teselia"])), ["negro", "blanco"])
  assert.deepEqual(juegosMasAntiguos(["cristal", "plata"]), ["plata"])
  assert.deepEqual(juegosMasAntiguos([]), [])
})

test("nivelDe admite un nivel o un intervalo y conserva el texto", () => {
  assert.deepEqual(nivelDe("4 - 5"), { nivel: { min: 4, max: 5 }, texto: "4 - 5" })
  assert.deepEqual(nivelDe("4"), { nivel: { min: 4, max: 4 }, texto: "4" })
  assert.deepEqual(nivelDe("5 – 10"), { nivel: { min: 5, max: 10 }, texto: "5 – 10" })
  assert.deepEqual(nivelDe("Variable"), { nivel: null, texto: "Variable" })
})

test("porcentajeDe admite un porcentaje y conserva el texto", () => {
  assert.deepEqual(porcentajeDe("50%"), { porcentaje: 50, texto: "50%" })
  assert.deepEqual(porcentajeDe("5 %"), { porcentaje: 5, texto: "5 %" })
  assert.deepEqual(porcentajeDe("Varía según el juego"), { porcentaje: null, texto: "Varía según el juego" })
  assert.deepEqual(porcentajeDe("-"), { porcentaje: null, texto: "-" })
})

test("precioDe reconoce PM y PB y conserva el texto limpio", () => {
  assert.deepEqual(precioDe("3000{{PM}}"), { precio: 3000, moneda: "pm", texto: "3000" })
  assert.deepEqual(precioDe("1 [[PB]]"), { precio: 1, moneda: "pb", texto: "1 PB" })
  assert.deepEqual(precioDe("-"), { precio: null, moneda: null, texto: "-" })
  assert.deepEqual(precioDe("3000"), { precio: null, moneda: null, texto: "3000" })
})

test("precio y enlace del Póster Beso en el Frente Batalla", () => {
  const objeto = plantillasLlamadas(fixtureLugar("Frente_Batalla_Hoenn_"), "TP/Objeto")
    .find((objeto) => objeto.posicionales[0] === "Póster{{!}}Póster Beso")
  assert.ok(objeto)
  assert.deepEqual(precioDe(objeto.posicionales[1]), { precio: 16, moneda: "pb", texto: "16 PB" })
  assert.deepEqual(nombreYEnlace(objeto.posicionales[0]), { nombre: "Póster Beso", enlace: "Póster" })
})

test("nombreYEnlace distingue el texto visible y el destino", () => {
  assert.deepEqual(nombreYEnlace("Perla (objeto){{!}}Perla"), { nombre: "Perla", enlace: "Perla (objeto)" })
  assert.deepEqual(nombreYEnlace("[[A|B]]"), { nombre: "B", enlace: "A" })
  assert.deepEqual(nombreYEnlace("X"), { nombre: "X", enlace: "X" })
})

test("momento, caña y sexo se reconocen por su etiqueta", () => {
  assert.equal(momentoDe("Por la mañana"), "manana")
  assert.equal(momentoDe("Por el día"), "dia")
  assert.equal(momentoDe("Por la noche"), "noche")
  assert.equal(momentoDe(""), null)
  assert.equal(canaDe("Caña vieja"), "vieja")
  assert.equal(canaDe("Caña buena"), "buena")
  assert.equal(canaDe("Supercaña"), "super")
  assert.equal(canaDe(""), null)
  assert.equal(sexoDe("♂"), "macho")
  assert.equal(sexoDe("♀"), "hembra")
  assert.equal(sexoDe(""), null)
})
