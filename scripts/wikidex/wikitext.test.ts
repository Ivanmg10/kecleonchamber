import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { enlaces, plantillas, plantillasLlamadas, secciones, textoLimpio } from "./wikitext"

const fixture = (n: string) => readFileSync(path.resolve(process.cwd(), "scripts/wikidex/fixtures", n), "utf8")

test("plantilla con posicionales", () => {
  const p = plantillas("{{TP/Entrada RZE|Zigzagoon|Sí|Sí|No|4 - 5|50%}}")[0]
  assert.equal(p.nombre, "TP/Entrada RZE")
  assert.deepEqual(p.posicionales, ["Zigzagoon", "Sí", "Sí", "No", "4 - 5", "50%"])
})

test("plantillas anidadas, en orden de inicio", () => {
  const ps = plantillas("{{A|x={{B|1|2}}|[[C|d]]}}")
  assert.deepEqual(ps.map((p) => p.nombre), ["A", "B"])
  assert.equal(ps[0].nombrados.x, "{{B|1|2}}")
  assert.deepEqual(ps[0].posicionales, ["[[C|d]]"])
  assert.deepEqual(ps[1].posicionales, ["1", "2"])
})

test("parámetros y funciones de parser no cuentan", () => {
  assert.deepEqual(plantillas("{{{param}}}"), [])
  assert.deepEqual(plantillas("{{#if:a|b}}"), [])
})

test("normaliza el nombre", () => {
  assert.equal(plantillas("{{a_b  c|x}}")[0].nombre, "A b c")
})

test("un = dentro de una etiqueta HTML no hace nombrado el trozo", () => {
  const p = plantillas('{{TP/Entrada NB|Lillipup|Sí|Sí|5%<ref name="a">x</ref>|Último = Sí}}')[0]
  assert.deepEqual(p.posicionales, ["Lillipup", "Sí", "Sí", '5%<ref name="a">x</ref>'])
  assert.deepEqual(p.nombrados, { "Último": "Sí" })
})

test("fixture Gimnasio de Ciudad Plateada", () => {
  const p = plantillasLlamadas(fixture("Gimnasio_de_Ciudad_Plateada.wikitext"), "TE/Entrenador")
    .find((x) => x.nombrados.Entrenador === "Brock")
  assert.ok(p)
  assert.equal(p.nombrados.P2, "Onix")
  assert.equal(p.nombrados.NvP2, "14")
  assert.equal(p.nombrados.Ganancias, "1386")
})

test("fixture Ruta 104", () => {
  const ps = plantillasLlamadas(fixture("Ruta_104.wikitext"), "TP/Entrada RZE")
  assert.ok(ps.length >= 10)
  assert.equal(ps[0].posicionales[0], "Zigzagoon")
})

test("enlaces", () => {
  assert.deepEqual(
    enlaces("[[Ruta 24 (Kanto)|ruta 24]] y [[Archivo:x.png|y]] y [[Pueblo Paleta#Lab]]"),
    [
      { destino: "Ruta 24 (Kanto)", texto: "ruta 24" },
      { destino: "Pueblo Paleta", texto: "Pueblo Paleta#Lab" },
    ],
  )
})

test("secciones", () => {
  const s = secciones(fixture("Ruta_1_Kanto_.wikitext"))
  for (const t of ["Pokémon", "Objetos"]) assert.ok(s.some((x) => x.nivel === 2 && x.titulo === t), t)
  assert.ok(secciones(fixture("Pueblo_Pirita.wikitext")).some((x) => x.titulo === "Descripción" && x.nivel === 2))
  const poke = s.find((x) => x.titulo === "Pokémon")
  assert.ok(poke?.cuerpo.includes("Primera generación"))
  assert.ok(!poke?.cuerpo.includes("== Objetos =="))
})

test("textoLimpio", () => {
  assert.equal(
    textoLimpio("* '''Especial''': [[Pokémon inicial|inicial]].<ref>x</ref><br>Nivel 5"),
    "* Especial: inicial.\nNivel 5",
  )
  assert.equal(
    textoLimpio('Entrada Safari.\n<gallery mode="packed">\nArchivo:Entrada Safari Interior.png|Entrada Safari Interior.\n</gallery>\nZona Safari.'),
    "Entrada Safari.\n\nZona Safari.",
  )
})
