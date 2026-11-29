import assert from "node:assert/strict"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { describe, it } from "node:test"
import type { Cliente } from "./client"
import { CATEGORIAS, construirListas, ENTIDADES, EVENTOS, listasMarkdown } from "./listas"

function clienteFalso(miembros: Record<string, string[]>): Cliente {
  return {
    miembrosCategoria: async (categoria: string) => miembros[categoria] ?? [],
  } as unknown as Cliente
}

describe("listas", () => {
  it("une, quita duplicados y ordena con localeCompare es", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "wikidex-listas-"))
    try {
      const cliente = clienteFalso({
        [CATEGORIAS.pokemon[0]]: ["Bosque", "Ángel"],
        [CATEGORIAS.pokemon[1]]: ["Abeto", "Ángel"],
      })
      const rutaListas = path.join(dir, "cache", "listas.json")
      const listas = await construirListas(cliente, { rutaListas, rutaInforme: path.join(dir, "informe", "listas.md") })
      assert.deepEqual(listas.pokemon, ["Abeto", "Ángel", "Bosque"])
      assert.deepEqual(listas.eventos, [...EVENTOS])
      assert.equal(listas.eventos.length, 3)
      const guardado = JSON.parse(await readFile(rutaListas, "utf8"))
      assert.equal(guardado.porCategoria[CATEGORIAS.pokemon[0]], 2)
      assert.match(await readFile(path.join(dir, "informe", "listas.md"), "utf8"), /^# Listas de páginas/)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it("define las categorías esperadas", () => {
    assert.equal(CATEGORIAS.lugares.length, 46)
    assert.ok(CATEGORIAS.lugares.includes("Cuevas y montañas de Hoenn"))
    assert.ok(CATEGORIAS.lugares.includes("Lugares de Aura"))
    assert.ok(CATEGORIAS.objetos.includes("MT"))
    assert.equal(CATEGORIAS.objetos.length, 7)
  })

  it("listasMarkdown contiene la tabla de entidades", () => {
    const listas = { pokemon: ["A"], movimientos: [], objetos: [], lugares: [], eventos: [] }
    const md = listasMarkdown(listas, { "MT": 3 })
    assert.ok(md.includes("| pokemon |"))
    assert.ok(md.includes("| MT | 3 |"))
    assert.equal(ENTIDADES.length, 5)
  })
})
