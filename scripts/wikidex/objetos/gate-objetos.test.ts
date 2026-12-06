import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"
import { escribirAtomico, json } from "../comun"
import { ejecutarGate, limpiarRegistro } from "../gate"
import { registrarObjetos } from "./gate-objetos"

test("el gate carga de forma diferida y detecta un lugar inexistente y un igualQue encadenado", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "wikidex-gate-objetos-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  limpiarRegistro()
  t.after(limpiarRegistro)
  const log = t.mock.method(console, "log", () => {})
  registrarObjetos(dir)

  const archivos = {
    "lugares.json": [],
    "movimientos.json": [],
    "objetos.json": [{ slug: "mt01" }],
    "objetos/mt01.json": {
      slug: "mt01", enLugares: {}, tiendas: {},
      obtencion: {
        rojo: { vias: [{ lugares: ["lugar-inexistente"] }] },
        azul: { igualQue: "rojo" },
        amarillo: { igualQue: "azul" },
      },
    },
  }
  for (const [archivo, dato] of Object.entries(archivos)) await escribirAtomico(path.join(dir, archivo), json(dato))
  assert(await ejecutarGate() > 0)
  const salida = log.mock.calls.map(({ arguments: args }) => args.join(" ")).join("\n")
  assert.match(salida, /objetos · referencias\n  - mt01 en rojo: lugar inexistente lugar-inexistente/)
  assert.match(salida, /objetos · igualQue\n  - mt01 · obtencion · amarillo: igualQue inválido → azul/)
})
