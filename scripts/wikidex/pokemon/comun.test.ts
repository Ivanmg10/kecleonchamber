import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { claseEnGen, juegosDeMarca, juegosDeSufijo, limpiar, nombres, normalizarTipo, numero, rango, slug, tablas } from "./comun"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")

test("slug", () => {
  assert.equal(slug("Nidoran♀"), "nidoran-hembra")
  assert.equal(slug("Nidoran♂"), "nidoran-macho")
  assert.equal(slug("Mr. Mime"), "mr-mime")
  assert.equal(slug("Farfetch'd"), "farfetchd")
  assert.equal(slug("Rayo Hielo"), "rayo-hielo")
  assert.equal(slug("Porygon-Z"), "porygon-z")
  assert.equal(slug("Pájaro Osado"), "pajaro-osado")
})

test("nombres", () => {
  assert.deepEqual(nombres("Mordida/Mordisco"), { nombre: "Mordisco", hispano: "Mordida" })
  assert.deepEqual(nombres("Lanzallamas"), { nombre: "Lanzallamas", hispano: null })
})

test("limpiar", () => {
  assert.equal(limpiar("{{N|Mordida|Mordisco}} causa"), "Mordisco causa")
  assert.equal(limpiar("de {{EnlaceHaEs|Amedrentado|atemorizar|amedrentar}} al"), "de amedrentar al")
  assert.equal(limpiar("{{NombreHaEs|Pokémon planta|Pokémon hierba}}"), "Pokémon hierba")
  assert.equal(limpiar("[[Piedra agua]] {{O|Piedra agua|Ed=EP}}"), "Piedra agua")
  assert.equal(limpiar("{{t|fuego}} y {{Algo|{{N|a|b}}|c}}  fin"), "fuego y fin")
})

test("numero", () => {
  assert.equal(numero("8,5"), 8.5)
  assert.equal(numero("1.059.860"), 1059860)
  assert.equal(numero("000"), 0)
  assert.equal(numero("87,5<ref>nota 3</ref>"), 87.5)
  assert.equal(numero("15 (24)"), 15)
  assert.equal(numero('12<sup title="x">1</sup>'), 12)
  assert.equal(numero("-"), null)
})

test("rango", () => {
  assert.deepEqual(rango("De la primera a la quinta generación"), { desde: 1, hasta: 5 })
  assert.deepEqual(rango("A partir de la sexta generación"), { desde: 6, hasta: null })
  assert.deepEqual(rango("Primera generación"), { desde: 1, hasta: 1 })
  assert.deepEqual(rango("En la cuarta y quinta generación"), { desde: 4, hasta: 5 })
  assert.deepEqual(rango("Desde primera a quinta generación"), { desde: 1, hasta: 5 })
  assert.deepEqual(rango("Hasta la tercera generación"), { desde: 1, hasta: 3 })
  assert.deepEqual(rango("Antes de la sexta generación"), { desde: 1, hasta: 5 })
  assert.deepEqual(rango("A partir de la séptima generación"), { desde: 7, hasta: null })
  assert.deepEqual(rango("Tipos de la forma calor (a partir de la quinta generación)"), { desde: 5, hasta: null })
  assert.equal(rango("Tipos de Rotom sin cambiar de forma (y solo en la cuarta generación, sus otras formas también tienen este mismo tipo)"), null)
  assert.deepEqual(rango("Desde tercera generación hasta Pokémon Escarlata y Pokémon Púrpura"), { desde: 3, hasta: null })
  assert.deepEqual(rango("Desde la primera hasta la quinta generación"), { desde: 1, hasta: 5 })
  assert.equal(rango("Pikachu inicial"), null)
  assert.equal(rango("Forma ataque"), null)
})

test("juegosDeMarca", () => {
  assert.deepEqual(juegosDeMarca("RFVH"), ["rojofuego", "verdehoja"])
  assert.deepEqual(juegosDeMarca("C"), ["cristal"])
  assert.deepEqual(juegosDeMarca("Cr"), ["cristal"])
  assert.deepEqual(juegosDeMarca("XD"), ["xd"])
  assert.deepEqual(juegosDeMarca("RF"), ["rojofuego"])
  assert.equal(juegosDeMarca("ROZA"), null)
  assert.equal(juegosDeMarca("USUL"), null)
})

test("juegosDeSufijo", () => {
  assert.deepEqual(juegosDeSufijo("PtHGSS"), { juegos: ["platino", "heartgold", "soulsilver"], forma: null })
  assert.deepEqual(juegosDeSufijo("E (forma velocidad)"), { juegos: ["esmeralda"], forma: "forma velocidad" })
  assert.deepEqual(juegosDeSufijo("G4")?.juegos, ["diamante", "perla", "platino", "heartgold", "soulsilver"])
  assert.equal(juegosDeSufijo("USUL (blanco)"), null)
  assert.equal(juegosDeSufijo("ROZA"), null)
  assert.equal(juegosDeSufijo("G8"), null)
  assert.equal(juegosDeSufijo("ROZA (forma normal)"), null)
})

test("normalizarTipo", () => {
  assert.equal(normalizarTipo("[[Tipo Eléctrico|Eléctrico]]"), "electrico")
  assert.equal(normalizarTipo("Psíquico"), "psiquico")
  assert.equal(normalizarTipo("???"), "desconocido")
  assert.equal(normalizarTipo("Hada"), "hada")
  assert.equal(normalizarTipo("belleza"), null)
})

test("claseEnGen", () => {
  assert.equal(claseEnGen("siniestro", "fisico", 3), "especial")
  assert.equal(claseEnGen("siniestro", "fisico", 4), "fisico")
  assert.equal(claseEnGen("normal", "estado", 2), "estado")
  assert.equal(claseEnGen("volador", "especial", 3), "fisico")
})

test("tablas: movnivel de Charmander (RZE)", () => {
  const [t, ...resto] = tablas(fixture("Anexo_Charmander_Movimientos_por_nivel_RZE"), "movnivel")
  assert.equal(resto.length, 0)
  assert.deepEqual(t.cabecera.slice(0, 3).map((c) => c.contenido), ["Nivel", "[[Movimiento]]", "[[Tipo]]"])
  assert.equal(t.cabecera[0].atributos, 'class="nivel"')
  assert.equal(t.filas.length, 10)
  assert.deepEqual(t.filas[2].slice(0, 3).map((c) => c.contenido), ["7", "[[Ascuas]]", "{{t|fuego|E}}"])
})

test("tablas: celdas con || y atributos", () => {
  const w = '{| class="x y"\n! a !! b\n|-\n| style="a" | 1 || {{p|q|r}} || [[A|B]]\n|}'
  const [t] = tablas(w, "y")
  assert.deepEqual(t.cabecera.map((c) => c.contenido), ["a", "b"])
  assert.deepEqual(t.filas[0], [
    { atributos: 'style="a"', contenido: "1" },
    { atributos: "", contenido: "{{p|q|r}}" },
    { atributos: "", contenido: "[[A|B]]" },
  ])
  assert.deepEqual(tablas(w, "z"), [])
  assert.equal(tablas('{| Class="Evolucion"\n|-\n| a\n|}', "evolucion").length, 1)
})

test("tablas: tabpokemon de la lista de Gen I", () => {
  const [t] = tablas(fixture("Lista_de_Pokémon_con_sus_características_base_en_la_primera_generación"), "tabpokemon")
  assert.ok(t.cabecera.some((c) => c.contenido === "PS"))
  assert.ok(t.cabecera.some((c) => c.contenido === "Especial"))
  assert.ok(t.filas.length >= 151)
})
