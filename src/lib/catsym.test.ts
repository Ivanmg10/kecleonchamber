import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { SIMBOLO_CLASE } from "./catsym"

test("los símbolos de clase son copias literales del prototipo", () => {
  const prototipo = readFileSync(join(process.cwd(), "design/propuestas/c2/catsym.js"), "utf8")
  const originales = JSON.parse(prototipo.slice(prototipo.indexOf("{"), prototipo.lastIndexOf("}") + 1))
  assert.deepEqual(SIMBOLO_CLASE, {
    fisico: originales["Físico"], especial: originales.Especial, estado: originales.Estado,
  })
})
