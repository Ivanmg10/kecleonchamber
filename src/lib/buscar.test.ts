import assert from "node:assert/strict"
import { test } from "node:test"
import { genDe } from "@data/enJuego"
import { aResultado, buscar, buscarApi, compararEntradas, nivelCoincidencia, type Entrada } from "./buscar"
import { fichaPokemon, indicePokemon } from "./datos"
import { MAX_NACIONAL } from "./juegos"
import { catalogoOscuros } from "./oscuros"
import { existeEn } from "./pokemon"
import { compactar, normalizar } from "./texto"

test("encuentra a Charmander y resume su obtención en Rojo Fuego", () => {
  const [entrada] = buscar("rojofuego", "charmander")
  assert.equal(entrada.tipo, "pokemon")
  assert.equal(entrada.slug, "charmander")
  assert.equal(entrada.href, "/rojofuego/pokemon/charmander")
  assert.equal(aResultado("rojofuego", entrada).resumen[0], "Inicial · Pueblo Paleta · nv. 5")
})

test("resume el intercambio de Charmander en Rubí", () => {
  const [charmander] = buscarApi("rubi", "charmander").resultados
  assert.equal(charmander.tipo, "pokemon")
  assert.equal(charmander.href, "/rubi/pokemon/charmander")
  assert.deepEqual(charmander.resumen, [
    "Intercambio · de Rojo Fuego o Verde Hoja",
  ])
})

test("excluye Pokémon de generaciones posteriores a la del juego", () => {
  for (const [juego, consulta] of [["rubi", "lucario"], ["rojo", "chikorita"]] as const) {
    assert.ok(!buscar(juego, consulta).some(({ tipo }) => tipo === "pokemon"), `${juego}/${consulta}`)
  }
})

test("el límite nacional de cada generación coincide con el criterio del layout de Pokémon", () => {
  const juegos = ["rojo", "oro", "rubi", "colosseum", "diamante", "negro"] as const
  for (const { slug, especie, nacional } of indicePokemon()) {
    if (slug !== especie) continue
    const ficha = fichaPokemon(slug)
    assert.ok(ficha, slug)
    for (const juego of juegos) {
      assert.equal(nacional <= MAX_NACIONAL[genDe(juego)], existeEn(ficha.generacion, juego), `${juego}/${slug}`)
    }
  }
})

test("distingue la ausencia de Charmander de la falta de datos de obtención", () => {
  assert.deepEqual(buscarApi("colosseum", "charmander").resultados[0].resumen, ["No está en Colosseum"])
  assert.deepEqual(buscarApi("battle-revolution", "charmander").resultados[0].resumen, ["Sin datos en origen"])
})

test("busca por número nacional con almohadilla y ceros opcionales", () => {
  for (const q of ["#004", "004", "4"]) {
    const [primero] = buscar("rojofuego", q)
    assert.equal(primero.tipo, "pokemon")
    assert.equal(primero.numero, 4)
  }
  assert.ok(buscar("rojofuego", "4").some((e) => e.tipo === "lugar" && e.nombre === "Ruta 4 (Kanto)"))
})

test("prioriza el Nidoran del género indicado en Rojo", () => {
  for (const [consulta, numero] of [["Nidoran♂", 32], ["Nidoran♀", 29]] as const) {
    const [primero] = buscar("rojo", consulta)
    assert.equal(primero?.tipo, "pokemon", consulta)
    assert.equal(primero.numero, numero, consulta)
  }
})

test("encuentra ambos Nidoran en Rojo sin indicar el género", () => {
  const pokemon = buscar("rojo", "nidoran").filter((entrada) => entrada.tipo === "pokemon")
  assert.deepEqual(new Set(pokemon.map((entrada) => entrada.numero)), new Set([29, 32]))
})

test("encuentra objetos con y sin los espacios del nombre", () => {
  const [ball] = buscar("esmeralda", "pokeball")
  assert.equal(ball.tipo, "objeto")
  assert.equal(ball.slug, "poke-ball")
  assert.deepEqual(aResultado("esmeralda", ball).resumen, ["Objeto"])
  const [piedra] = buscar("esmeralda", "piedra trueno")
  assert.equal(piedra.tipo, "objeto")
  assert.equal(piedra.slug, "piedra-trueno")
})

test("resume la MT06 con el movimiento de Rojo Fuego", () => {
  const [mt] = buscar("rojofuego", "mt06")
  assert.equal(mt.tipo, "mt")
  assert.equal(mt.slug, "mt06")
  assert.equal(mt.href, "/rojofuego/mt/mt06")
  assert.deepEqual(aResultado("rojofuego", mt).resumen, ["Enseña Tóxico"])
})

test("enlaza las MT sin código en la tabla del juego a su ficha de objeto", () => {
  for (const [juego, slug] of [["rubi", "mt51"], ["colosseum", "mt06"], ["xd", "mt06"]] as const) {
    const [objeto] = buscar(juego, slug)
    assert.equal(objeto.tipo, "objeto", `${juego}/${slug}`)
    assert.equal(objeto.href, `/${juego}/objetos/${slug}`)
  }
})

test("encuentra el movimiento por su nombre actual y el de su generación", () => {
  for (const q of ["hiperrayo", "hiper rayo"]) {
    const movimiento = buscar("rojo", q).find((e) => e.tipo === "movimiento" && e.slug === "hiperrayo")
    assert.equal(movimiento?.nombre, "Híper Rayo")
  }
})

test("excluye objetos, lugares y movimientos de otros juegos", () => {
  assert.ok(!buscar("rojofuego", "abono brote").some((e) => e.tipo === "objeto"))
  assert.ok(!buscar("rubi", "academia pokemon de primo").some((e) => e.tipo === "lugar"))
  assert.ok(!buscar("rubi", "a bocajarro").some((e) => e.tipo === "movimiento"))
})

test("devuelve solo la forma base de Deoxys", () => {
  const pokemon = buscar("esmeralda", "deoxys").filter((e) => e.tipo === "pokemon")
  assert.deepEqual(pokemon.map((e) => e.href), ["/esmeralda/pokemon/deoxys"])
})

test("los Oscuros de Colosseum sustituyen a los Pokémon con el mismo número", () => {
  for (const oscuro of catalogoOscuros("colosseum")) {
    const coincidencias = buscar("colosseum", oscuro.nombre).filter((e) => e.numero === oscuro.nacional)
    assert.deepEqual(coincidencias.map((e) => [e.tipo, e.href]), [
      ["oscuro", `/colosseum/oscuros/${oscuro.slug}`],
    ])
  }
})

test("ordena primero la ruta exacta y después los demás prefijos alfabéticamente", () => {
  const [primero, ...resto] = buscar("rojofuego", "ruta 1")
  assert.equal(primero.tipo, "lugar")
  assert.equal(primero.nombre, "Ruta 1 (Kanto)")
  const nombres = resto.filter((e) => e.tipo === "lugar" && normalizar(e.nombre).startsWith("ruta 1")).map((e) => e.nombre)
  assert.ok(nombres.length > 1)
  assert.deepEqual(nombres, nombres.toSorted((a, b) => a.localeCompare(b, "es")))
})

test("distingue los niveles de coincidencia", () => {
  const entrada: Entrada = {
    tipo: "objeto", nombre: "Poké Ball", slug: "poke-ball", href: "/esmeralda/objetos/poke-ball",
    claves: [normalizar("Poké Ball")], compactas: [compactar("Poké Ball")],
  }
  assert.equal(nivelCoincidencia(entrada, "poke ball"), 0)
  assert.equal(nivelCoincidencia(entrada, "poke"), 1)
  assert.equal(nivelCoincidencia(entrada, "ball"), 2)
  assert.equal(nivelCoincidencia(entrada, "oke"), 3)
  assert.equal(nivelCoincidencia(entrada, "pokeball"), 0)
  assert.equal(nivelCoincidencia(entrada, "piedra"), null)
})

test("desempata por tipo y orden alfabético, con igual prioridad para objetos y MT", () => {
  const entrada = (tipo: Entrada["tipo"], nombre: string): Entrada => ({
    tipo, nombre, slug: nombre, href: nombre, claves: ["nombre"], compactas: ["nombre"],
  })
  const entradas = [
    entrada("oscuro", "A"), entrada("evento", "A"), entrada("movimiento", "A"),
    entrada("objeto", "Z"), entrada("mt", "B"), entrada("objeto", "A"),
    entrada("lugar", "A"), entrada("pokemon", "Z"),
  ]
  assert.deepEqual(entradas.sort(compararEntradas).map(({ tipo, nombre }) => [tipo, nombre]), [
    ["pokemon", "Z"], ["lugar", "A"], ["objeto", "A"], ["mt", "B"], ["objeto", "Z"],
    ["movimiento", "A"], ["evento", "A"], ["oscuro", "A"],
  ])
})

test("devuelve una lista vacía con consultas demasiado cortas", () => {
  assert.deepEqual(buscar("rojo", "a"), [])
  assert.deepEqual(buscar("rojo", ""), [])
})

test("limita el desplegable y cuenta todos los resultados y vías", () => {
  const entradas = buscar("rojofuego", "4")
  assert.ok(entradas.length > 8)
  const api = buscarApi("rojofuego", "4")
  assert.equal(api.total, entradas.length)
  assert.equal(api.resultados.length, 8)

  const [psyduck] = buscar("rojofuego", "psyduck")
  const completo = aResultado("rojofuego", psyduck)
  const [limitado] = buscarApi("rojofuego", "psyduck").resultados
  assert.equal(completo.resumen.length, 3)
  assert.deepEqual(limitado.resumen, completo.resumen.slice(0, 2))
  assert.equal(limitado.mas, 1)
})

test("Surf y MO03 aparecen juntos en Movimientos en Esmeralda", () => {
  const { resultados } = buscarApi("esmeralda", "surf")
  assert.deepEqual(resultados.map(r => [r.tipo, r.nombre]), [["movimiento", "Surf"], ["mt", "MO03"]])
  const [surf, mo] = resultados
  assert.equal(surf.tipoMov, "agua")
  assert.equal(surf.clase, "especial")
  assert.deepEqual(surf.resumen, ["Especial · 95"])
  assert.equal(mo.grupo, "movimiento")
  assert.deepEqual(mo.resumen, ["Enseña Surf"])
  assert.equal(buscarApi("esmeralda", "mo03").resultados[0].grupo, undefined)
})
