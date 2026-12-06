import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { ejecutarGate, limpiarRegistro } from "../gate"
import { registrarEventos } from "./gate-eventos"

test("el gate de eventos detecta un juego de otra generación y un Pokémon inexistente", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-gate-eventos-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  limpiarRegistro()
  t.after(limpiarRegistro)
  const log = t.mock.method(console, "log", () => {})
  registrarEventos(dir)

  await writeFile(path.join(dir, "eventos.json"), JSON.stringify([{
    id: "evento-g3", gen: 3, juegos: ["negro"], pokemon: [{ slug: "pokemon-inexistente", movimientos: [] }],
  }]))
  await writeFile(path.join(dir, "pokemon.json"), "[]")
  await writeFile(path.join(dir, "movimientos.json"), "[]")

  assert.ok(await ejecutarGate() > 0)
  const salida = log.mock.calls.map(({ arguments: args }) => args.join(" ")).join("\n")
  assert.match(salida, /eventos · juegos[\s\S]*evento-g3.*negro/)
  assert.match(salida, /eventos · referencias[\s\S]*evento-g3.*pokemon-inexistente/)
})
