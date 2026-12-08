import assert from "node:assert/strict"
import { test } from "node:test"
import { leerIndiceShowdown } from "./listado"

test("el índice de Showdown devuelve los nombres PNG decodificados y sin duplicados", () => {
  const html = `
    <a href="youngster.png">youngster.png</a>
    <a href="youngster-gen3rs.png">youngster-gen3rs.png</a>
    <a href="se%C3%B1ora.png">señora.png</a>
    <a href="carpeta/">carpeta/</a>
    <a href="youngster.png">youngster.png</a>
  `
  assert.deepEqual(leerIndiceShowdown(html), ["youngster", "youngster-gen3rs", "señora"])
})
