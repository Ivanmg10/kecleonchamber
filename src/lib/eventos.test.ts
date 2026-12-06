import assert from "node:assert/strict"
import { test } from "node:test"
import { eventoPorId } from "./datos"
import { juegosDeEvento } from "./eventos"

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
