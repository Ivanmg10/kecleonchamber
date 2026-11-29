import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import type { PaginaCache } from "./client"
import { censar, censoMarkdown } from "./censo"

const dir = path.resolve(process.cwd(), "scripts/wikidex/fixtures")
const paginas: Extract<PaginaCache, { wikitext: string }>[] = readdirSync(dir)
  .filter((f) => f.endsWith(".wikitext"))
  .map((f) => {
    const titulo = f.replace(/\.wikitext$/, "").replace(/_/g, " ")
    return { pedido: titulo, titulo, pageid: 0, revid: 0, timestamp: "", wikitext: readFileSync(path.join(dir, f), "utf8") }
  })
const censo = censar(paginas)

test("abreviaturas desconocidas", () => {
  const nombres = new Set(censo.desconocidas.map((d) => d.abreviatura))
  for (const a of ["ROZA", "LGPE", "DBPR"]) {
    assert.ok(nombres.has(a), `falta ${a}`)
  }
  for (const a of ["RZE", "HGSS", "RfVh"]) {
    assert.ok(!nombres.has(a), `sobra ${a}`)
  }
})

test("censo de plantillas", () => {
  assert.equal(censo.paginas, paginas.length)
  const objeto = censo.plantillas.find((p) => p.nombre === "TP/Objeto")
  assert.ok(objeto && objeto.usos > 100)
})

test("censoMarkdown", () => {
  const md = censoMarkdown(censo)
  assert.ok(md.includes("## Abreviaturas desconocidas"))
  assert.ok(md.includes("## Plantillas"))
})
