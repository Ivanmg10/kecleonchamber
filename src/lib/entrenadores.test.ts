import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { enJuego } from "../../data/enJuego"
import { JUEGOS } from "../../data/juegos"
import { SPRITES_ENTRENADORES } from "../../data/sprites-entrenadores"
import type { Lugar } from "../../data/tipos"
import { spriteEntrenador } from "./entrenadores"

test("Joven usa la variante de Rubí y conserva el sprite base como respaldo", () => {
  const sprite = spriteEntrenador("Joven", "rubi")
  assert.match(sprite?.src ?? "", /\/youngster-gen3rs\.png$/)
  assert.match(sprite?.respaldo ?? "", /\/youngster\.png$/)
})

test("Misty usa el sprite base en Rojo y una clase desconocida no tiene sprite", () => {
  assert.match(spriteEntrenador("Misty", "rojo")?.src ?? "", /\/misty\.png$/)
  assert.equal(spriteEntrenador("Clase desconocida", "rojo"), null)
})

// Vaciar esta lista tras regenerar los lugares con el corte en {{!}}.
const PENDIENTES_REGENERAR = new Set([
  "EscolarRey Gourmet", "InvestigadorDoctor Cífer", "JuacoMiembro Cepo Juaco", "GolkaJefe Cepo Golka",
])

const DIR_LUGARES = path.join(__dirname, "../../data/lugares")
const lugares = readdirSync(DIR_LUGARES).filter((archivo) => archivo.endsWith(".json"))
  .map((archivo) => JSON.parse(readFileSync(path.join(DIR_LUGARES, archivo), "utf8")) as Lugar)

test("toda clase de entrenador de los lugares tiene entrada en la tabla", () => {
  for (const { titulo, entrenadores } of lugares) {
    for (const bloque of Object.values(entrenadores)) {
      if (!Array.isArray(bloque)) continue
      for (const { clase } of bloque) {
        assert.ok(Object.hasOwn(SPRITES_ENTRENADORES, clase) || PENDIENTES_REGENERAR.has(clase), `${titulo}: ${clase}`)
      }
    }
  }
})

test("las clases con sprite lo resuelven en cada juego donde aparecen", () => {
  for (const { titulo, entrenadores } of lugares) {
    for (const { clave } of JUEGOS) {
      const bloque = enJuego(entrenadores, clave)
      if (!Array.isArray(bloque)) continue
      for (const { clase } of bloque) {
        if (SPRITES_ENTRENADORES[clase]) assert.ok(spriteEntrenador(clase, clave), `${titulo} (${clave}): ${clase}`)
      }
    }
  }
})
