import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { CABEZA_D, LOGO_CABEZA_D, LOGO_NOMBRE_D } from "./logoTrazos"

const icono = readFileSync(join(process.cwd(), "src/app/icon.svg"), "utf8")

test("el favicon usa el mismo trazado que Logo", () => {
  assert.ok(icono.includes(`d="${CABEZA_D}"`))
})

test("el favicon se adapta al tema oscuro", () => {
  assert.ok(icono.includes("prefers-color-scheme:dark"))
})

test("los tres trazados tienen contenido y empiezan por M", () => {
  for (const d of [CABEZA_D, LOGO_CABEZA_D, LOGO_NOMBRE_D]) {
    assert.match(d, /^M./)
  }
})
