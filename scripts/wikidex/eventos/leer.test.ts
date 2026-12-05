import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { plantillasLlamadas } from "../wikitext"
import { leerFichas, leerLista, sinRefs } from "./leer"
import type { EventoCrudo } from "./leer"

const listas = [
  [3, "tercera"],
  [4, "cuarta"],
  [5, "quinta"],
] as const

function cargarFixture(ordinal: string): string {
  const archivo = new URL(`../fixtures/Lista_de_eventos_de_la_${ordinal}_generación.wikitext`, import.meta.url)
  return readFileSync(archivo, "utf8").replace(/\r/g, "")
}

function buscar(eventos: EventoCrudo[], nombre: string): EventoCrudo {
  const evento = eventos.find((evento) => evento.nombre === nombre)
  assert.ok(evento, nombre)
  return evento
}

test("recuentos de eventos y fichas de las tres listas", () => {
  const recuentos = listas.map(([gen, ordinal]) => {
    const eventos = leerLista(cargarFixture(ordinal), gen, [])
    return [eventos.length, eventos.reduce((suma, evento) => suma + evento.fichas.length, 0)]
  })
  assert.deepEqual(recuentos, [[54, 233], [102, 9], [99, 5]])
})

test("Mew de PokéPark conserva sus fechas y los datos de su ficha", () => {
  const evento = buscar(leerLista(cargarFixture("tercera"), 3, []), "Mew de PokéPark")
  assert.deepEqual(evento.juegos, ["rubi", "zafiro", "esmeralda", "rojofuego", "verdehoja"])
  assert.equal(evento.año, 2006)
  assert.deepEqual(evento.fechas, {
    japon: { texto: "Del 10 de mayo al 4 de junio de 2006 en Taiwán" },
    europa: { estado: "no_realizado" },
    america: { estado: "no_realizado" },
  })
  assert.deepEqual(evento.fichas, [{
    nombre: "Mew",
    regiones: [],
    variocolor: false,
    nivel: 30,
    nivelTexto: "30",
    sexo: null,
    ball: "Poké Ball",
    objeto: null,
    eo: ["ポケパーク"],
    id: ["60510"],
    naturaleza: "aleatoria",
    habilidad: ["Sincronía"],
    movimientos: ["Destructor", "Transformación", "Megapuño", "Metrónomo"],
    cinta: null,
  }])
})

test("Mew del aura (Película 8) conserva las tres regiones en orden", () => {
  const evento = buscar(leerLista(cargarFixture("tercera"), 3, []), "Mew del aura (Película 8)")
  assert.deepEqual(evento.fichas.map(({ regiones, eo, movimientos }) => [regiones, eo, movimientos.length]), [
    [["japon"], ["ハドウ"], 2],
    [["america"], ["MYSTRY"], 2],
    [["europa"], ["Aura"], 2],
  ])
  assert.doesNotMatch(evento.descripcion, /Ficha Pokémon de evento|^;/m)
})

test("Ori-Ticket se lee aunque la plantilla abra con un espacio", () => {
  const evento = buscar(leerLista(cargarFixture("tercera"), 3, []), "Ori-Ticket")
  assert.deepEqual(evento.juegos, ["rojofuego", "verdehoja", "esmeralda"])
  assert.deepEqual(evento.fichas, [])
})

test("Tropius obtiene los juegos de Diamante y Perla y conserva su ficha", () => {
  const evento = buscar(leerLista(cargarFixture("cuarta"), 4, []), "Tropius")
  assert.deepEqual(evento.juegos, ["diamante", "perla"])
  assert.equal(evento.año, null)
  assert.equal(evento.fichas.length, 1)
  const [ficha] = evento.fichas
  assert.equal(ficha.nivel, 53)
  assert.equal(ficha.ball, "Gloria Ball")
  assert.deepEqual(ficha.id, ["02027"])
  assert.equal(ficha.naturaleza, "Alegre")
  assert.deepEqual(ficha.habilidad, ["Clorofila"])
})

test("Celebi de Giovanni y Zorua conserva la fecha sin la referencia y su página dedicada", () => {
  const evento = buscar(leerLista(cargarFixture("quinta"), 5, []), "Celebi de Giovanni y Zorua")
  assert.deepEqual(evento.juegos, ["negro", "blanco"])
  assert.deepEqual(evento.fechas.japon, { texto: "Del 10 de julio al 30 de septiembre de 2010 vía Wi-Fi." })
  assert.equal(evento.paginaDedicada, "Evento de Zorua en Pokémon Negro y Pokémon Blanco")
  assert.doesNotMatch(evento.descripcion, /\{\{AP\|/)
})

test("Empoleon 15to Aniversario Pokémon Center-Sapporo queda sin juegos", () => {
  const avisos: string[] = []
  const eventos = leerLista(cargarFixture("quinta"), 5, avisos)
  const nombre = "Empoleon 15to Aniversario Pokémon Center-Sapporo"
  assert.equal(buscar(eventos, nombre).juegos, null)
  assert.equal(eventos.filter((evento) => evento.juegos === null).length, 20)
  assert.ok(avisos.some((aviso) => aviso.includes(nombre)))
})

test("el movimiento con NombreHaEs conserva el nombre Tornado usado en España", () => {
  const texto = sinRefs(cargarFixture("tercera"))
  const valor = "Tornado (tipo volador){{!}}{{NombreHaEs|Ráfaga de aire|Tornado}}"
  const ficha = plantillasLlamadas(texto, "Ficha Pokémon de evento")
    .find((ficha) => ficha.nombrados.mov1 === valor)
  assert.ok(ficha)
  assert.equal(leerFichas(texto.slice(ficha.inicio, ficha.fin), "")[0].movimientos[0], "Tornado")
})

test("avisa de Channel, Box y el parámetro Japón = Corea del Sur", () => {
  const avisos: string[] = []
  for (const [gen, ordinal] of listas) leerLista(cargarFixture(ordinal), gen, avisos)
  for (const parametro of ["Channel", "Box", "Japón = Corea del Sur"]) {
    assert.ok(avisos.some((aviso) => aviso.includes(parametro)), parametro)
  }
})
