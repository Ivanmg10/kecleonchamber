import assert from "node:assert/strict"
import { test } from "node:test"
import { eventoPorId, eventos } from "./datos"
import { eventosDe, existeEn, iconosDe, juegosDeEvento, nivelUnico, repartidoEn, textoFecha } from "./eventos"

test("conserva los juegos explícitos de un evento", () => {
  const evento = eventoPorId("pokemon-10-aniversario-g3")
  assert.ok(evento)
  assert.deepEqual(juegosDeEvento(evento), ["rubi", "zafiro", "esmeralda", "rojofuego", "verdehoja"])
})

test("un evento sin juegos en origen se muestra en las cuatro ediciones de quinta generación", () => {
  const evento = eventoPorId("empoleon-15to-aniversario-pokemon-center-sapporo-g5")
  assert.ok(evento)
  assert.deepEqual(juegosDeEvento(evento), ["negro", "blanco", "negro2", "blanco2"])
})

test("agrupa los 20 eventos sin juego solo en las cuatro ediciones de quinta generación", () => {
  const todos = eventos()
  const sinJuego = todos.filter((evento) => !Array.isArray(evento.juegos))
  assert.equal(sinJuego.length, 20)
  for (const clave of ["negro", "blanco", "negro2", "blanco2"] as const) {
    assert.deepEqual(eventosDe(clave, todos).sinJuego, sinJuego)
    assert.ok(sinJuego.every((evento) => existeEn(evento, clave)))
  }
  assert.deepEqual(eventosDe("esmeralda", todos).sinJuego, [])
  assert.ok(sinJuego.every((evento) => !existeEn(evento, "esmeralda")))
})

test("conserva el orden del dato para los eventos de Esmeralda", () => {
  const { conJuego } = eventosDe("esmeralda", eventos())
  assert.equal(conJuego[0]?.id, "pokemon-center-japon-evento-atrapalos-a-todos-3-g3")
  assert.ok(conJuego.every((evento) => Array.isArray(evento.juegos) && evento.juegos.includes("esmeralda")))
})

test("muestra la fecha completa, No se repartió o Sin datos según el dato de origen", () => {
  const evento = eventoPorId("pokemon-center-japon-evento-atrapalos-a-todos-3-g3")
  const sinFecha = eventos().flatMap((e) => Object.values(e.fechas))
    .find((f) => "estado" in f && f.estado === "sin_datos_en_origen")
  assert.ok(evento && sinFecha)
  assert.equal(textoFecha(evento.fechas.japon), "Del 14 al 29 de enero del 2006")
  assert.equal(textoFecha(evento.fechas.europa), "No se repartió")
  assert.equal(textoFecha(sinFecha), "Sin datos")
  assert.equal(repartidoEn(evento, "japon"), true)
  assert.equal(repartidoEn(evento, "europa"), false)
})

test("excluye a Deoxys de Junichi Masuda de los filtros de Europa y América", () => {
  const id = "deoxys-de-junichi-masuda-g5"
  const todos = eventos()
  assert.ok(todos.some((evento) => evento.id === id))
  for (const region of ["europa", "america"] as const) {
    const repartos = todos.filter((evento) => repartidoEn(evento, region))
    assert.ok(!repartos.some((evento) => evento.id === id), region)
  }
})

test("solo devuelve un nivel cuando coinciden todos los niveles conocidos", () => {
  const unico = eventoPorId("pokemon-center-japon-evento-atrapalos-a-todos-3-g3")
  const mezclado = eventoPorId("trio-pokemon-primaveral-desconocido-g3")
  assert.ok(unico && mezclado)
  assert.equal(nivelUnico(unico), 10)
  assert.equal(nivelUnico(mezclado), null)
})

test("devuelve un icono por especie en el orden del reparto", () => {
  const evento = eventoPorId("promocion-de-pokemon-box-g3")
  assert.ok(evento)
  assert.deepEqual(iconosDe(evento), [
    { slug: "flygon", nacional: 330, nombre: "Flygon" },
    { slug: "seviper", nacional: 336, nombre: "Seviper" },
    { slug: "absol", nacional: 359, nombre: "Absol" },
  ])
})

test("ninguno de los tres eventos con Pokémon sin estructurar tiene iconos", () => {
  const sinEstructurar = eventos().filter((evento) => !Array.isArray(evento.pokemon))
  assert.equal(sinEstructurar.length, 3)
  for (const evento of sinEstructurar) assert.deepEqual(iconosDe(evento), [], evento.id)
})
