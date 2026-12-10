import assert from "node:assert/strict"
import { test } from "node:test"
import { enJuego } from "../../../data/enJuego"
import { JUEGOS } from "../../../data/juegos"
import type { Condicion, Obtencion, PorGen, PorJuego, Via } from "../../../data/tipos"
import { conViaEvolucion } from "./via-evolucion"

const sinDatos = { estado: "sin_datos_en_origen" } as const
const salvaje: Via = { metodo: "salvaje", texto: "Salvaje", lugares: [], nivel: null, condicion: null }
const padre = { nombre: "Wartortle", generacion: 1 } as const

function especie(condicion: Condicion = { texto: "Nivel 36" }, juegos: Partial<PorJuego<Obtencion>> = {}) {
  return {
    slug: "blastoise",
    evolucion: [[{ slug: "blastoise", nacional: 9, condicion: Object.fromEntries([1, 2, 3, 4, 5].map((g) => [g, condicion])) as PorGen<Condicion> }]],
    obtencion: { ...Object.fromEntries(JUEGOS.map(({ clave }) => [clave, sinDatos])), ...juegos } as PorJuego<Obtencion>,
  }
}

test("antepone la evolución, la crea si no hay datos y evita duplicados", () => {
  const p = especie(undefined, { diamante: { vias: [salvaje], texto: "Salvaje" }, perla: { igualQue: "diamante" } })
  const obtencion = conViaEvolucion(p, padre)!
  const via = { metodo: "evolucion", texto: "Evolucionar: a Wartortle (nivel 36)", lugares: [], nivel: "36", condicion: null }
  assert.deepEqual(enJuego(obtencion, "perla"), { vias: [via, salvaje], texto: "Salvaje" })
  assert.deepEqual(obtencion.perla, { igualQue: "diamante" })
  assert.deepEqual(enJuego(obtencion, "platino"), { vias: [via], texto: via.texto })
  assert.equal(conViaEvolucion({ ...p, obtencion }, padre), obtencion)
  assert.deepEqual(p.obtencion.diamante, { vias: [salvaje], texto: "Salvaje" })
})

test("excluye las condiciones imposibles y separa los alias que divergen", () => {
  for (const texto of ["Cerca de la roca musgo", "Junto a una roca hielo", "En un campo magnético", "Subir con belleza"]) {
    const obtencion = conViaEvolucion(especie({ texto }, { heartgold: { igualQue: "platino" } }), padre)!
    assert.ok("vias" in enJuego(obtencion, "platino"))
    assert.deepEqual(enJuego(obtencion, "heartgold"), sinDatos)
    assert.deepEqual(enJuego(obtencion, "soulsilver"), sinDatos)
  }
  for (const condicion of [{ texto: "Amistad de día" }, { texto: "Amistad de noche" }, { texto: "Amistad", momento: "noche" }, { texto: "Belleza" }] as const) {
    const obtencion = conViaEvolucion(especie(condicion), padre)!
    for (const juego of ["rojofuego", "verdehoja", "colosseum", "xd"] as const) assert.deepEqual(enJuego(obtencion, juego), sinDatos)
    assert.ok("vias" in enJuego(obtencion, "esmeralda"))
  }
  const alternativa = conViaEvolucion(especie({ texto: "Belleza o intercambio" }), padre)!
  assert.ok("vias" in enJuego(alternativa, "heartgold"))
  assert.ok("vias" in enJuego(alternativa, "rojofuego"))
})

test("respeta generación, estados de obtención, Battle Revolution y formas secundarias", () => {
  const noDisponible = { estado: "no_disponible" } as const
  const sinEstructurar = { estado: "sin_estructurar", texto: "Texto original" } as const
  const p = especie(undefined, { platino: noDisponible, perla: { igualQue: "platino" }, diamante: sinEstructurar })
  const obtencion = conViaEvolucion(p, { ...padre, generacion: 4 })!
  assert.deepEqual(enJuego(obtencion, "rubi"), sinDatos)
  assert.deepEqual(enJuego(obtencion, "perla"), noDisponible)
  assert.deepEqual(enJuego(obtencion, "diamante"), sinEstructurar)
  assert.deepEqual(obtencion["battle-revolution"], sinDatos)
  assert.equal(conViaEvolucion({ ...p, obtencion: null }, padre), null)
})
