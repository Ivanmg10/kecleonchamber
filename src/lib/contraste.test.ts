import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { JUEGOS } from "@/lib/juegos"
import { contraste, paletas, PARES } from "./contraste"

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8")

test("hay paleta para los 23 juegos en los dos temas", () => {
  const porJuego = paletas(css)
  assert.deepEqual(Object.keys(porJuego).sort(), JUEGOS.map(j => j.clave).sort())
  for (const temas of Object.values(porJuego)) {
    assert.deepEqual(Object.keys(temas).sort(), ["claro", "oscuro"])
  }
})

test("todas las paletas cumplen los mínimos de contraste", () => {
  const fallos: string[] = []
  for (const [juego, temas] of Object.entries(paletas(css))) {
    for (const [tema, tokens] of Object.entries(temas)) {
      for (const { texto, fondo, minimo } of PARES) {
        const valor = contraste(tokens[texto], tokens[fondo])
        if (valor < minimo) {
          fallos.push(`${juego} ${tema}: --${texto} sobre --${fondo} = ${valor.toFixed(2)} < ${minimo}`)
        }
      }
    }
  }
  assert.deepEqual(fallos, [])
})

test("las superficies salen de la edición", () => {
  const porJuego = paletas(css)
  assert.notEqual(porJuego.rubi.oscuro.ground, "#0f1311")
  assert.notEqual(porJuego.rubi.oscuro.ground, porJuego.zafiro.oscuro.ground)
})

test("contraste conoce los valores de referencia", () => {
  assert.equal(contraste("#000000", "#ffffff").toFixed(2), "21.00")
  assert.equal(contraste("#777777", "#ffffff").toFixed(2), "4.48")
})

test("la fórmula da los valores del diseño", () => {
  const porJuego = paletas(css)
  assert.equal(porJuego.rubi.oscuro.ground, "#1a0e0e")
  assert.equal(porJuego.esmeralda.claro.ground, "#e8f2ec")
})
