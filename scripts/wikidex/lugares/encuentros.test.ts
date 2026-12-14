import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import pokemon from "../../../data/pokemon.json"
import { normalizar } from "../comun"
import { REGION_JUEGOS } from "./comun"
import type { ContextoLugar } from "./comun"
import { leerEncuentros } from "./encuentros"

const nombresPokemon = new Map(pokemon.map(({ nombre, slug }) => [normalizar(nombre), slug]))
const fixture = (nombre: string) => readFileSync(path.join(__dirname, "../fixtures", nombre + ".wikitext"), "utf8")
const contexto = (titulo: string, region: keyof typeof REGION_JUEGOS): ContextoLugar => ({
  titulo,
  juegosDelLugar: REGION_JUEGOS[region],
  resolverPokemon: (nombre) => nombresPokemon.get(normalizar(nombre)) ?? null,
  resolverMovimiento: () => null,
  avisos: [],
})

const tablaZubat = `{{TP/Encabezado/Caminando}}
{{TP/Entrada RZE|Zubat|Sí|No|Sí|10|50%}}`

test("una cabecera de nivel 3 bajo Pokémon aporta la zona", () => {
  const imagenesZona = new Map<string, string>()
  const wikitexto = `== Pokémon ==
=== Peña ===
[[Archivo:Zona Safari Peña HGSS.png|210px|thumb|Bloque [[Peña]].]]
[[Imagen:Segunda foto.png|thumb]]
{{TP/Encabezado/Caminando}}
{{TP/Entrada HGSS|Zubat|Sí|Sí|10|50%}}`
  const encuentros = leerEncuentros(wikitexto, contexto("Zona Safari (Johto)", "johto"), imagenesZona)
  assert.deepEqual(encuentros.get("heartgold")?.map(({ zona }) => zona), ["Peña"])
  assert.deepEqual([...imagenesZona], [["Peña", "Zona Safari Peña HGSS.png"]])
})

test("solo cuenta una foto anterior a la primera entrada de cada zona", () => {
  const imagenesZona = new Map<string, string>()
  const wikitexto = `== Pokémon ==
=== Interior ===
;Sótano
[[File:Foto sótano.png|thumb]]
${tablaZubat}
;Entrada
${tablaZubat}
[[Imagen:Foto tardía.png]]
${tablaZubat}
;Salida
${tablaZubat}`
  const encuentros = leerEncuentros(wikitexto, contexto("Cueva Granito", "hoenn"), imagenesZona)
  assert.deepEqual(encuentros.get("rubi")?.map(({ zona }) => zona), [
    "Interior · Sótano", "Interior · Entrada", "Interior · Entrada", "Interior · Salida",
  ])
  assert.deepEqual([...imagenesZona], [["Interior · Sótano", "Foto sótano.png"]])
})

test("una zona solo toma fotos de su propia subsección de encuentros", () => {
  for (const marca of ["=== Entrada ===", ";Entrada"]) {
    for (const foto of ["", "[[Archivo:Foto de encuentros.png|thumb]]"]) {
      const imagenesZona = new Map<string, string>()
      const wikitexto = `== Descripción ==
${marca}
[[Archivo:Foto de descripción.png|thumb]]
== Pokémon ==
${marca}
${foto}
${tablaZubat}`
      const encuentros = leerEncuentros(wikitexto, contexto("Cueva Granito", "hoenn"), imagenesZona)
      assert.deepEqual(encuentros.get("rubi")?.map(({ zona }) => zona), ["Entrada"])
      assert.deepEqual([...imagenesZona], foto ? [["Entrada", "Foto de encuentros.png"]] : [])
    }
  }
})

test("la generación no forma parte de la zona del enjambre", () => {
  const wikitexto = `== Pokémon ==
=== Segunda generación ===
==== Enjambre de Qwilfish ====
{{TP/Encabezado/Pescando}}
{{TP/Entrada OPC|Qwilfish|Sí|Sí|Sí|10|50%}}`
  const encuentros = leerEncuentros(wikitexto, contexto("Ruta 32", "johto"))
  assert.deepEqual(encuentros.get("oro")?.map(({ zona }) => zona), ["Enjambre de Qwilfish"])
})

test("las etiquetas de generación y de juego no crean zonas ni limitan la tabla", () => {
  const tabla = `{{TP/Encabezado/Pokémon especiales}}
{{TP/Entrada DPPt|Cresselia|Sí|Sí|Sí|50|Solo uno}}`
  const ctx = contexto("Isla Plenilunio", "sinnoh")
  for (const etiqueta of ["Cuarta generación", "Pokémon Diamante"]) {
    const encuentros = leerEncuentros(`== Pokémon ==\n;${etiqueta}\n${tabla}`, ctx)
    assert.deepEqual([...encuentros.keys()], ctx.juegosDelLugar)
    for (const filas of encuentros.values()) {
      assert.deepEqual(filas.map(({ nombre }) => nombre), ["Cresselia"])
      assert.equal(Object.hasOwn(filas[0], "zona"), false)
    }
  }
})

test("las etiquetas de zona persisten tras la prosa y hasta la siguiente etiqueta", () => {
  const wikitexto = `== Pokémon ==
=== Tercera generación ===
;Sureste (entrada)
Esta zona requiere la bici carrera.
${tablaZubat}
;Suroeste
${tablaZubat}`
  const encuentros = leerEncuentros(wikitexto, contexto("Zona Safari (Hoenn)", "hoenn"))
  assert.deepEqual(encuentros.get("rubi")?.map(({ zona }) => zona), ["Sureste (entrada)", "Suroeste"])
})

test("las cabeceras anidadas forman una zona de fuera a dentro", () => {
  const wikitexto = `== Pokémon ==
=== En el interior ===
==== Primer piso ====
{{TP/Encabezado/Caminando}}
{{TP/Entrada DPPt|Zubat|Sí|Sí|Sí|10|50%}}`
  const encuentros = leerEncuentros(wikitexto, contexto("Monte Corona", "sinnoh"))
  assert.deepEqual(encuentros.get("diamante")?.map(({ zona }) => zona), ["En el interior · Primer piso"])
})

test("un encuentro sin subtítulo ni etiqueta omite la clave zona", () => {
  const encuentros = leerEncuentros(`== Pokémon ==\n${tablaZubat}`, contexto("Ruta 104", "hoenn"))
  const filas = encuentros.get("rubi")
  assert.equal(filas?.length, 1)
  assert.equal(Object.hasOwn(filas![0], "zona"), false)
})

test("el título de zona conserva el texto de un enlace wiki", () => {
  const encuentros = leerEncuentros(`==== [[Sótano]] 1 ====\n${tablaZubat}`, contexto("Cueva Granito", "hoenn"))
  assert.deepEqual(encuentros.get("rubi")?.map(({ zona }) => zona), ["Sótano 1"])
})

test("la etiqueta se limpia, se añade al subtítulo y termina en la próxima cabecera", () => {
  const wikitexto = `== Pokémon ==
=== Entrada ===
;''[[camino|sendero]]''  alto {{ja|texto}} :
{{#if:1|
;Etiqueta dentro de una plantilla
}}
${tablaZubat}
==== '''Pokémon''' ====
${tablaZubat}`
  const encuentros = leerEncuentros(wikitexto, contexto("Cueva Granito", "hoenn"))
  assert.deepEqual(encuentros.get("rubi")?.map(({ zona }) => zona), ["Entrada · Sendero alto", "Entrada"])
})

test("Interior reparte Zubat según las columnas Sí/No de la plantilla", () => {
  const ctx = contexto("Interior", "hoenn")
  const encuentros = leerEncuentros(`=== Interior ===\n${tablaZubat}`, ctx)
  assert.equal(encuentros.size, 2)
  assert.deepEqual(encuentros.get("rubi")?.map(({ nombre }) => nombre), ["Zubat"])
  assert.deepEqual(encuentros.get("esmeralda")?.map(({ nombre }) => nombre), ["Zubat"])
  assert.deepEqual(ctx.avisos, [])
})

test("Interior limita los encuentros a los juegos en los que existe el lugar", () => {
  const ctx = { ...contexto("Interior", "hoenn"), juegosDelLugar: ["esmeralda"] } satisfies ContextoLugar
  const encuentros = leerEncuentros(`=== Interior ===\n${tablaZubat}`, ctx)
  assert.equal(encuentros.size, 1)
  assert.deepEqual(encuentros.get("esmeralda")?.map(({ nombre }) => nombre), ["Zubat"])
  assert.deepEqual(ctx.avisos, [])
})

test("un juego en el título de la sección no limita los juegos de la plantilla", () => {
  const ctx = contexto("Interior", "hoenn")
  const encuentros = leerEncuentros(`=== Pokémon Rubí ===\n${tablaZubat}`, ctx)
  assert.equal(encuentros.size, 2)
  assert.deepEqual(encuentros.get("esmeralda")?.map(({ nombre }) => nombre), ["Zubat"])
  assert.deepEqual(ctx.avisos, [])
})

test("una fila sin juegos en común con el lugar se omite en silencio", () => {
  const ctx = { ...contexto("Interior", "hoenn"), juegosDelLugar: ["zafiro"] } satisfies ContextoLugar
  const encuentros = leerEncuentros(`=== Interior ===\n${tablaZubat}`, ctx)
  assert.equal(encuentros.size, 0)
  assert.deepEqual(ctx.avisos, [])
})

test("Sexta generación omite las tablas de encuentros en silencio", () => {
  const ctx = contexto("Interior", "hoenn")
  const encuentros = leerEncuentros(`=== Sexta generación ===\n${tablaZubat}`, ctx)
  assert.equal(encuentros.size, 0)
  assert.deepEqual(ctx.avisos, [])
})

test("Ruta 104 reparte la hierba por juego y conserva surf y cañas en los tres", () => {
  const ctx = contexto("Ruta 104", "hoenn")
  const encuentros = leerEncuentros(fixture("Ruta_104"), ctx)
  const esmeralda = encuentros.get("esmeralda") ?? []
  const rubi = encuentros.get("rubi") ?? []
  const zafiro = encuentros.get("zafiro") ?? []
  const hierba = (filas: typeof rubi) => filas.filter(({ metodo }) => metodo === "hierba")
    .map(({ nombre, porcentaje }) => [nombre, porcentaje])
  assert.deepEqual(hierba(esmeralda), [
    ["Poochyena", 40], ["Wurmple", 20], ["Marill", 20], ["Taillow", 10], ["Wingull", 10],
  ])
  assert.deepEqual(hierba(rubi), [["Zigzagoon", 50], ["Wurmple", 30], ["Taillow", 10], ["Wingull", 10]])
  assert.deepEqual(rubi, zafiro)
  assert.equal(esmeralda.length, 10)
  assert.equal(rubi.length, 9)
  assert.equal(encuentros.size, 3)
  assert.deepEqual(rubi.find(({ nombre, metodo }) => nombre === "Wingull" && metodo === "hierba")?.nivel, { min: 3, max: 5 })
  assert.deepEqual(esmeralda.slice(5), rubi.slice(4))
  assert.deepEqual(rubi.slice(4).map(({ nombre, metodo, cana }) => [nombre, metodo, cana]), [
    ["Wingull", "surfeando", null], ["Pelipper", "surfeando", null],
    ["Magikarp", "pescando", "vieja"], ["Magikarp", "pescando", "buena"], ["Magikarp", "pescando", "super"],
  ])
  assert.deepEqual(ctx.avisos, [])
})

test("Ruta 29 conserva los tres momentos y el texto de golpe cabeza en Oro y Plata", () => {
  const ctx = contexto("Ruta 29", "johto")
  const encuentros = leerEncuentros(fixture("Ruta_29"), ctx)
  const oro = encuentros.get("oro") ?? []
  assert.deepEqual(oro, encuentros.get("plata"))
  assert.deepEqual(oro.filter(({ metodo }) => metodo === "hierba").map(({ momento }) => momento), [
    "manana", "manana", "manana", "dia", "dia", "dia", "noche", "noche",
  ])
  assert.deepEqual(oro.filter(({ metodo }) => metodo === "golpe-cabeza")
    .map(({ nombre, momento, porcentaje, porcentajeTexto }) => [nombre, momento, porcentaje, porcentajeTexto]), [
    ["Spearow", null, null, "80% en árboles normales, 50% en árboles especiales"],
    ["Aipom", null, null, "20% todos los árboles"],
    ["Heracross", null, null, "30% árboles especiales"],
  ])
  assert.deepEqual(ctx.avisos, [])
})

test("Ruta 1 de Teselia separa ambas parejas y conserva el nombre Basculin azul", () => {
  const ctx = contexto("Ruta 1 (Teselia)", "teselia")
  const encuentros = leerEncuentros(fixture("Ruta_1_Teselia_"), ctx)
  assert.equal(encuentros.size, 4)
  for (const juego of ["negro", "blanco"] as const) {
    assert.deepEqual(encuentros.get(juego)?.filter(({ metodo }) => metodo === "hierba").map(({ nombre }) => nombre),
      ["Patrat", "Lillipup"])
  }
  for (const juego of ["negro2", "blanco2"] as const) {
    assert.deepEqual(encuentros.get(juego)?.filter(({ metodo }) => metodo === "hierba").map(({ nombre }) => nombre),
      ["Herdier", "Watchog", "Jigglypuff"])
  }
  const surfBlanco = encuentros.get("blanco")?.find(({ metodo }) => metodo === "surfeando")
  assert.equal(ctx.resolverPokemon("Basculin azul"), null)
  assert.equal(surfBlanco?.nombre, "Basculin azul")
  assert.equal(surfBlanco?.slug, "basculin")
  assert.deepEqual(surfBlanco?.nivel, { min: 5, max: 15 })
  assert.deepEqual(encuentros.get("blanco2")?.find(({ metodo }) => metodo === "surfeando")?.nivel, { min: 45, max: 60 })
  assert.deepEqual(ctx.avisos, [])
})

test("Pueblo Paleta conserva los iniciales regalados a nivel 5", () => {
  const ctx = contexto("Pueblo Paleta", "kanto")
  const encuentros = leerEncuentros(fixture("Pueblo_Paleta"), ctx)
  for (const [juego, nombres] of [
    ["rojo", ["Bulbasaur", "Charmander", "Squirtle"]], ["azul", ["Bulbasaur", "Charmander", "Squirtle"]], ["amarillo", ["Pikachu"]],
  ] as const) {
    const regalos = encuentros.get(juego)?.filter(({ metodo }) => metodo === "regalo")
    assert.deepEqual(regalos?.map(({ nombre }) => nombre), nombres)
    for (const { nivel, porcentaje, porcentajeTexto } of regalos ?? []) {
      assert.deepEqual(nivel, { min: 5, max: 5 })
      assert.equal(porcentaje, null)
      assert.equal(porcentajeTexto, "Pokémon inicial")
    }
  }
  assert.deepEqual(ctx.avisos, [])
})

test("una columna Sí/No de más produce un aviso y descarta la fila", () => {
  const ctx = contexto("Ruta 104", "hoenn")
  const wikitexto = fixture("Ruta_104").replace("Zigzagoon|Sí|Sí|No|4 - 5", "Zigzagoon|Sí|Sí|No|Sí|4 - 5")
  const encuentros = leerEncuentros(wikitexto, ctx)
  assert.equal(encuentros.get("rubi")?.length, 8)
  assert.equal(encuentros.get("zafiro")?.length, 8)
  assert.equal(encuentros.get("esmeralda")?.length, 10)
  assert.equal(ctx.avisos.length, 1)
  assert.match(ctx.avisos[0], /Zigzagoon.*columnas/i)
})
