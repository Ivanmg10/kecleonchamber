import assert from "node:assert/strict"
import { test } from "node:test"
import { JUEGOS } from "../../../data/juegos"
import lugares from "../../../data/lugares.json"
import { mapas, sinMapa, juegos } from "./mapas-revisados.json"

test("todos los lugares revisados existen en el índice", () => {
  const slugs = new Set(lugares.map(lugar => lugar.slug))
  for (const slug of [...mapas.map(mapa => mapa.slug), ...sinMapa, ...Object.keys(juegos)]) {
    assert.ok(slugs.has(slug), `Lugar desconocido: ${slug}`)
  }
})

test("los mapas y las correcciones solo usan juegos conocidos", () => {
  const claves = new Set<string>(JUEGOS.map(juego => juego.clave))
  for (const lista of [...mapas.map(mapa => mapa.juegos ?? []), ...Object.values(juegos)]) {
    for (const juego of lista) assert.ok(claves.has(juego), `Juego desconocido: ${juego}`)
  }
})

test("cada lugar tiene como máximo un mapa por juego y uno genérico", () => {
  const vistos = new Set<string>()
  for (const mapa of mapas) {
    for (const juego of mapa.juegos ?? ["genérico"]) {
      const clave = `${mapa.slug}/${juego}`
      assert.ok(!vistos.has(clave), `Mapa repetido: ${clave}`)
      vistos.add(clave)
    }
  }
})

test("ningún archivo de mapa pertenece a dos lugares", () => {
  const lugaresPorArchivo = new Map<string, string>()
  for (const { slug, archivos } of mapas) {
    for (const { archivo } of archivos) {
      const anterior = lugaresPorArchivo.get(archivo)
      assert.ok(!anterior || anterior === slug, `${archivo} figura en ${anterior} y ${slug}`)
      lugaresPorArchivo.set(archivo, slug)
    }
  }
})
