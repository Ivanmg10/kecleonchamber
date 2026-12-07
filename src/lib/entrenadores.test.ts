import assert from "node:assert/strict"
import { test } from "node:test"
import { fichaLugar, indiceLugares } from "./datos"
import { spriteEntrenador } from "./entrenadores"
import { esClaveJuego } from "./juegos"

test("Joven usa la variante de Rubí y conserva el sprite base como respaldo", () => {
  const sprite = spriteEntrenador("Joven", "rubi")
  assert.match(sprite?.src ?? "", /\/youngster-gen3rs\.png$/)
  assert.match(sprite?.respaldo ?? "", /\/youngster\.png$/)
})

test("Misty usa el sprite base en Rojo y una clase desconocida no tiene sprite", () => {
  assert.match(spriteEntrenador("Misty", "rojo")?.src ?? "", /\/misty\.png$/)
  assert.equal(spriteEntrenador("Clase desconocida", "rojo"), null)
})

test("cobertura de las clases de entrenador presentes en los lugares", (t) => {
  const clases = new Map<string, boolean>()
  for (const { slug } of indiceLugares()) {
    const ficha = fichaLugar(slug)
    if (!ficha) continue
    for (const [juego, entrenadores] of Object.entries(ficha.entrenadores)) {
      if (!esClaveJuego(juego) || !Array.isArray(entrenadores)) continue
      for (const { clase } of entrenadores) {
        clases.set(clase, clases.get(clase) === true || spriteEntrenador(clase, juego) !== null)
      }
    }
  }
  const cobertura = [...clases.values()].filter(Boolean).length
  assert.equal(clases.size, 343)
  t.diagnostic(`${cobertura}/${clases.size} clases con sprite verificado`)
})
