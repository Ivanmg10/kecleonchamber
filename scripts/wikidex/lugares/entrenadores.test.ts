import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { slug } from "../comun"
import { plantillasLlamadas, secciones } from "../wikitext"
import { REGION_JUEGOS } from "./comun"
import type { ContextoLugar } from "./comun"
import { leerEntrenadores } from "./entrenadores"

const fixture = (nombre: string) => readFileSync(path.join(__dirname, "../fixtures", nombre + ".wikitext"), "utf8")
const contexto = (titulo: string, region: keyof typeof REGION_JUEGOS): ContextoLugar => ({
  titulo, juegosDelLugar: REGION_JUEGOS[region], resolverPokemon: slug, resolverMovimiento: slug, avisos: [],
})

test("Entrenador con {{!}} conserva la clase a la izquierda y el nombre de su parámetro", () => {
  const casos = [
    ["Escolar{{!}}Rey Gourmet", "Gastro", "Escolar", "Gastro"],
    ["Investigador{{!}}Doctor Cífer", "Klots", "Investigador", "Klots"],
    ["Juaco{{!}}Miembro Cepo Juaco", "", "Juaco", null],
    ["Golka{{!}}Jefe Cepo Golka", "", "Golka", null],
  ] as const
  for (const [crudo, nombreCrudo, clase, nombre] of casos) {
    const plantilla = `{{TE/Entrenador|Entrenador=${crudo}|Nombre=${nombreCrudo}|P1=Pikachu|HabP1=Electricidad estática{{!}}Estática|ObjP1=Imán (objeto){{!}}Imán}}`
    const entrenador = leerEntrenadores(plantilla, contexto("Ruta 1", "kanto")).get("rojo")?.[0]
    assert.equal(entrenador?.clase, clase)
    assert.equal(entrenador?.nombre, nombre)
    assert.equal(entrenador?.equipo[0].habilidad, "Estática")
    assert.equal(entrenador?.equipo[0].objeto, "Imán")
  }
})

test("Brock es líder en Rojo y Azul y conserva equipo y ganancias", () => {
  const entrenadores = leerEntrenadores(
    fixture("Gimnasio_de_Ciudad_Plateada"), contexto("Gimnasio de Ciudad Plateada", "kanto"),
  )
  const brock = {
    clase: "Brock", nombre: null, especialidad: "Roca", lider: true, revancha: false, dinero: 1386,
    equipo: [
      {
        slug: "geodude", nombre: "Geodude", nivel: 12, sexo: null, objeto: null, habilidad: null, oscuro: false,
        movimientos: [{ slug: "placaje", nombre: "Placaje" }, { slug: "rizo-defensa", nombre: "Rizo defensa" }],
      },
      {
        slug: "onix", nombre: "Onix", nivel: 14, sexo: null, objeto: null, habilidad: null, oscuro: false,
        movimientos: [
          { slug: "placaje", nombre: "Placaje" }, { slug: "chirrido", nombre: "Chirrido" },
          { slug: "venganza", nombre: "Venganza" },
        ],
      },
    ],
  }
  for (const juego of ["rojo", "azul"] as const) {
    assert.deepEqual(entrenadores.get(juego)?.find(({ clase, lider }) => clase === "Brock" && lider), brock)
  }
})

test("Ruta 104 distingue los primeros combates de las revanchas y omite los remakes", () => {
  const ctx = contexto("Ruta 104", "hoenn")
  const entrenadores = leerEntrenadores(fixture("Ruta_104"), ctx)
  const rubi = entrenadores.get("rubi")
  assert.equal(rubi?.filter(({ revancha }) => !revancha).length, 6)
  assert.equal(rubi?.filter(({ revancha }) => revancha).length, 12)
  const herminia = rubi?.find(({ nombre, revancha }) => nombre === "Herminia" && revancha)
  assert.equal(herminia?.equipo[0].nivel, 26)
  assert.equal(herminia?.equipo[0].sexo, "hembra")
  assert.equal(herminia?.equipo[0].habilidad, "Nado rápido")
  assert.deepEqual(ctx.avisos, [])
})

test("un bloque sin título de juegos toma los del lugar, aplica EdPok y avisa", () => {
  const gimnasio = fixture("Gimnasio_de_Ciudad_Plateada")
  const seccion = secciones(gimnasio).find(({ titulo }) => titulo === "Líder")
  assert.ok(seccion)
  const ctx = contexto("Gimnasio de Ciudad Plateada", "kanto")
  const desde = gimnasio.indexOf("\n", seccion.inicio) + 1
  const bloque = gimnasio.slice(seccion.inicio, desde + seccion.cuerpo.length)
  const entrenadores = leerEntrenadores(bloque, ctx)
  assert.deepEqual([...entrenadores.keys()], ["rojo", "azul"])
  assert.equal(entrenadores.get("rojo")?.[0].clase, "Brock")
  assert.equal(ctx.avisos.length, 1)
  assert.match(ctx.avisos[0], /Líder.*asignados a los juegos del lugar/)
})

test("Ruta 1 de Teselia localiza los bloques dentro de Personas y aplica el corte de EdPok", () => {
  const ctx = contexto("Ruta 1 (Teselia)", "teselia")
  const entrenadores = leerEntrenadores(fixture("Ruta_1_Teselia_"), ctx)
  assert.equal(entrenadores.get("negro")?.length, 3)
  assert.deepEqual(entrenadores.get("negro"), entrenadores.get("blanco"))
  assert.equal(entrenadores.has("negro2"), false)
  assert.equal(entrenadores.has("blanco2"), false)
})

test("un movimiento sin resolver conserva su nombre y avisa", () => {
  const ctx = contexto("Gimnasio de Ciudad Plateada", "kanto")
  ctx.resolverMovimiento = (nombre) => nombre === "Venganza" ? null : slug(nombre)
  const entrenadores = leerEntrenadores(fixture("Gimnasio_de_Ciudad_Plateada"), ctx)
  const brock = entrenadores.get("rojo")?.find(({ lider }) => lider)
  assert.deepEqual(brock?.equipo[1].movimientos.at(-1), { nombre: "Venganza", slug: null })
  assert.ok(ctx.avisos.some((aviso) => aviso.includes("movimiento sin resolver «Venganza»")))
})

test("un entrenador en línea conserva a Pikachu y se descarta si su equipo incluye a Goodra", () => {
  const pagina = fixture("Gimnasio_de_Ciudad_Plateada")
  const [campista] = plantillasLlamadas(pagina, "TE/Entrenador")
  const plantilla = pagina.slice(campista.inicio, campista.fin)
    .replace("| Nombre = ", "| Nombre = Luis")
    .replace("| P2 = Sandshrew", "| P2 = Pikachu")
    .replace(/\r?\n/g, " ")
  const ctx = contexto("Gimnasio de Ciudad Plateada", "kanto")
  ctx.resolverPokemon = (nombre) => nombre === "Goodra" ? null : slug(nombre)

  const valido = leerEntrenadores(plantilla, ctx)
  assert.deepEqual(valido.get("rojo")?.[0].equipo.map((p) => p.slug), ["diglett", "pikachu"])
  ctx.avisos.length = 0

  const descartado = leerEntrenadores(plantilla.replace("P2 = Pikachu", "P2 = Goodra"), ctx)
  assert.equal(descartado.size, 0)
  assert(ctx.avisos.includes(
    "Gimnasio de Ciudad Plateada: entrenador «Campista Luis» descartado por un Pokémon fuera de Gen I–V: «Goodra»",
  ))
})

test("un entrenador en línea se descarta por Fuerza lunar sin resolver", () => {
  const ctx = contexto("Ruta 1", "kanto")
  ctx.resolverMovimiento = () => null
  const plantilla = "{{TE/Entrenador|Entrenador=Campista|Nombre=Luis|P1=Pikachu|M1P1=Fuerza lunar}}"

  const entrenadores = leerEntrenadores(plantilla, ctx)

  assert.equal(entrenadores.size, 0)
  assert.ok(ctx.avisos.includes(
    "Ruta 1: entrenador «Campista Luis» descartado por un movimiento fuera de Gen I–V: «Fuerza lunar»",
  ))
})

test("un entrenador en línea conserva At. rápido sin resolver", () => {
  const ctx = contexto("Ruta 1", "kanto")
  ctx.resolverMovimiento = () => null
  const plantilla = "{{TE/Entrenador|Entrenador=Campista|Nombre=Luis|P1=Pikachu|M1P1=At. rápido}}"

  const entrenadores = leerEntrenadores(plantilla, ctx)

  assert.deepEqual(entrenadores.get("rojo")?.[0].equipo[0].movimientos, [{ nombre: "At. rápido", slug: null }])
})
