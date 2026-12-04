import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { test } from "node:test"
import type { ClaveJuego } from "../../../data/juegos"
import { enJuego, genDe } from "../../../data/enJuego"
import type { Aprendizaje, MtJson } from "../../../data/tipos"
import { nombres, slug } from "../comun"
import { juegosDeCelda, parsearAprendizaje, parsearNivel, subpaginas } from "./aprendizaje"
import { FORMAS } from "./formas"

const fixture = (n: string) => readFileSync(path.join(__dirname, "fixtures", n + ".wikitext"), "utf8")
const resolver = (n: string) => slug(nombres(n).nombre)

const nivelRze = fixture("Anexo_Charmander_Movimientos_por_nivel_RZE")
const nivelG1 = fixture("Anexo_Charmander_Movimientos_por_nivel_G1")
const nivelRfvh = fixture("Anexo_Charmander_Movimientos_por_nivel_RFVH")

const mtVacio = (): MtJson => ({ "1": [], "2": [], "3-rze": [], "3-rfvh": [], "4-dppt": [], "4-hgss": [], "5": [] })
const aprendizaje = (v: unknown) => v as Aprendizaje
const codigos = (a: Aprendizaje) => (a.mt as [string, string][]).map(([c]) => c)

test("parsearNivel: tabla movnivel de Charmander", () => {
  const rze = parsearNivel(nivelRze, resolver)
  assert.ok(Array.isArray(rze))
  assert.equal(rze.length, 10)
  assert.deepEqual(rze[0], [1, "aranazo"])
  assert.deepEqual(rze[9], [49, "giro-fuego"])
  assert.ok(rze.some(([n, m]) => n === 7 && m === "ascuas"))
  const g1 = parsearNivel(nivelG1, resolver)
  assert.ok(Array.isArray(g1))
  assert.equal(g1.length, 8)
  assert.ok(g1.some(([n, m]) => n === 9 && m === "ascuas"))
})

test("parsearNivel: un movimiento sin resolver va a avisos; sin columna de nivel, sin_estructurar", () => {
  const avisos: string[] = []
  const r = parsearNivel(nivelG1, (n) => (n === "Ascuas" ? null : resolver(n)), avisos)
  assert.ok(Array.isArray(r))
  assert.equal(r.length, 7)
  assert.equal(avisos.length, 1)
  const sin = parsearNivel('{| class="movnivel"\n! Movimiento\n|-\n| [[Ascuas]]\n|}', resolver)
  assert.ok(!Array.isArray(sin) && sin.estado === "sin_estructurar")
})

test("subpaginas: solo las de juegos conocidos", () => {
  const sufijos = subpaginas({ titulo: "Deoxys", revid: 1, wikitext: fixture("Deoxys") }).map((s) => s.sufijo)
  assert.ok(sufijos.includes("E (forma velocidad)"))
  assert.ok(!sufijos.includes("ROZA (forma normal)"))
  assert.ok(sufijos.includes("G4 (forma ataque)"))
  const c = subpaginas({ titulo: "Charmander", revid: 1, wikitext: fixture("Charmander") })
  assert.deepEqual(c.map((s) => s.sufijo), ["G5", "G4", "RFVH", "RZE", "G2", "G1"])
  assert.equal(c[2].titulo, "Anexo:Charmander/Movimientos por nivel/RFVH")
})

const subsCharmander = new Map<string, string | null>([
  ["Anexo:Charmander/Movimientos por nivel/RZE", nivelRze],
  ["Anexo:Charmander/Movimientos por nivel/G1", nivelG1],
  ["Anexo:Charmander/Movimientos por nivel/RFVH", nivelRfvh],
  ["Anexo:Charmander/Movimientos por nivel/G2", null],
])
const mtCharmander = (): MtJson => ({
  ...mtVacio(),
  "1": [["MT01", "megapuno"], ["MO01", "corte"]],
  "3-rze": [["MT01", "megapuno"], ["MT02", "viento-cortante"]],
  "3-rfvh": [["MT01", "megapuno"], ["MO08", "buceo"]],
})
const charmander = () =>
  parsearAprendizaje({ titulo: "Charmander", revid: 1, wikitext: fixture("Charmander") }, null, subsCharmander, mtCharmander(), resolver, () => true, 1)

test("Charmander: nivel, igualQue, tutor, huevo y mt", () => {
  const { movimientos: m } = charmander()
  const rf = aprendizaje(enJuego(m, "rojofuego"))
  const es = aprendizaje(enJuego(m, "esmeralda"))
  assert.notDeepEqual(rf.nivel, es.nivel)
  assert.deepEqual(m.zafiro, { igualQue: "rubi" })
  assert.deepEqual(aprendizaje(enJuego(m, "cristal")).tutor, ["lanzallamas"])
  assert.ok(rf.tutor.includes("doble-filo") && rf.tutor.includes("avalancha"))
  assert.deepEqual(aprendizaje(enJuego(m, "rubi")).tutor, [])
  assert.ok((aprendizaje(enJuego(m, "rubi")).huevo as string[]).includes("tambor"))
  assert.ok(!(aprendizaje(enJuego(m, "negro")).huevo as string[]).includes("avalancha"))
  assert.equal(aprendizaje(enJuego(m, "rojo")).huevo, null)
  assert.deepEqual(aprendizaje(enJuego(m, "rojo")).tutor, [])
  // MT: solo las que están en la lista de su grupo (MT02 no está en 3-rfvh y MO08 no la aprende Charmander).
  assert.deepEqual(aprendizaje(enJuego(m, "rojo")).mt, [["MT01", "megapuno"], ["MO01", "corte"]])
  assert.deepEqual(rf.mt, [["MT01", "megapuno"]])
  assert.deepEqual(es.mt, [["MT01", "megapuno"], ["MT02", "viento-cortante"]])
  // Subpágina inexistente o ausente: sin_datos_en_origen.
  assert.deepEqual(aprendizaje(enJuego(m, "oro")).nivel, { estado: "sin_datos_en_origen" })
  assert.deepEqual(aprendizaje(enJuego(m, "negro")).nivel, { estado: "sin_datos_en_origen" })
  for (const j of ["colosseum", "xd", "battle-revolution"] as ClaveJuego[]) assert.deepEqual(m[j], { estado: "sin_datos_en_origen" })
})

test("Charmander: ningún igualQue apunta a otro igualQue", () => {
  const { movimientos: m } = charmander()
  for (const v of Object.values(m)) {
    if ("igualQue" in v) assert.ok(!("igualQue" in m[v.igualQue]))
  }
})

test("Deoxys forma ataque: solo existe en RF y a partir de Gen IV", () => {
  const ataque = FORMAS.deoxys.find((f) => f.slug === "deoxys-ataque")!
  const subs = new Map<string, string | null>([
    ["Anexo:Deoxys/Movimientos por nivel/RF (forma ataque)", fixture("Anexo_Deoxys_Movimientos_por_nivel_RF_forma_ataque_")],
  ])
  const { movimientos: m } = parsearAprendizaje(
    { titulo: "Deoxys", revid: 1, wikitext: fixture("Deoxys") }, ataque, subs, mtVacio(), resolver,
    (j) => j === "rojofuego" || genDe(j) >= 4, 3,
  )
  const nivel = aprendizaje(m.rojofuego).nivel
  assert.ok(Array.isArray(nivel))
  assert.deepEqual(nivel[0], [1, "malicioso"])
  assert.deepEqual(m.verdehoja, { estado: "no_disponible" })
  assert.deepEqual(m.esmeralda, { estado: "no_disponible" })
  assert.deepEqual(aprendizaje(enJuego(m, "diamante")).nivel, { estado: "sin_datos_en_origen" })
})

test("Wormadam: las MT con sufijo y las filas con icono son solo de su forma", () => {
  const mt: MtJson = { ...mtVacio(), "4-dppt": [["MT06", "a"], ["MT26", "arena-m"], ["MT74", "basura-m"], ["MT09", "planta-m"]] }
  const sacar = (s: string) =>
    parsearAprendizaje(
      { titulo: "Wormadam", revid: 1, wikitext: fixture("Wormadam") }, FORMAS.wormadam.find((f) => f.slug === s)!, new Map(), mt, resolver, () => true, 4,
    ).movimientos
  const arena = sacar("wormadam-arena")
  const platino = (m: ReturnType<typeof sacar>) => aprendizaje(enJuego(m, "platino"))
  assert.deepEqual(codigos(platino(arena)), ["MT06", "MT26"])
  assert.deepEqual(codigos(platino(sacar("wormadam-basura"))), ["MT06", "MT74"])
  assert.deepEqual(codigos(platino(sacar("wormadam"))), ["MT06", "MT09"])
  assert.ok(platino(sacar("wormadam-basura")).tutor.includes("cabeza-de-hierro"))
  assert.ok(!platino(arena).tutor.includes("cabeza-de-hierro"))
  assert.deepEqual(arena.rubi, { estado: "no_disponible" })
})

test("Eevee: Gen 4 con una sola subpágina para los cinco juegos", () => {
  const subs = new Map<string, string | null>([["Anexo:Eevee/Movimientos por nivel/G4", fixture("Anexo_Eevee_Movimientos_por_nivel_G4")]])
  const { movimientos: m } = parsearAprendizaje(
    { titulo: "Eevee", revid: 1, wikitext: fixture("Eevee") }, null, subs, mtVacio(), resolver, () => true, 1,
  )
  const dp = aprendizaje(enJuego(m, "diamante"))
  assert.ok(Array.isArray(dp.nivel))
  assert.deepEqual(dp.nivel[0], [1, "refuerzo"])
  assert.deepEqual(m.perla, { igualQue: "diamante" })
})

test("Clefairy: tutor con formato «Edición» (marcas separadas por /)", () => {
  const { movimientos: m } = parsearAprendizaje(
    { titulo: "Clefairy", revid: 1, wikitext: fixture("Clefairy") }, null, new Map(), mtVacio(), resolver, () => true, 1,
  )
  const tutor = (j: ClaveJuego) => aprendizaje(enJuego(m, j)).tutor
  assert.ok(tutor("platino").includes("cabezazo-zen") && tutor("heartgold").includes("cabezazo-zen") && tutor("negro2").includes("cabezazo-zen"))
  assert.ok(!tutor("diamante").includes("cabezazo-zen"))
  assert.ok(tutor("soulsilver").includes("campana-cura") && tutor("blanco2").includes("campana-cura"))
  assert.ok(!tutor("platino").includes("campana-cura") && !tutor("negro").includes("campana-cura"))
})

// Celdas copiadas tal cual de las tablas de huevo y tutor de WikiDex (Makuhita, Skitty, tablas antiguas).
test("juegosDeCelda: formatos de columna y de «Edición»", () => {
  const sinRefs = new Map<string, string>()
  const lista = (c: string, gen: number | null) => [...juegosDeCelda(c, gen, sinRefs)].sort()
  assert.deepEqual(lista("✔", 3), ["esmeralda", "rojofuego", "rubi", "verdehoja", "zafiro"])
  assert.deepEqual(lista("✔{{sup/4|HGSS}}", 4), ["heartgold", "soulsilver"])
  assert.deepEqual(lista("{{RFVH}}/{{E}}/{{XD}}", 3), ["esmeralda", "rojofuego", "verdehoja"])
  assert.deepEqual(lista("[[Pt]]/[[HG]]/[[SS]]", 4), ["heartgold", "platino", "soulsilver"])
  assert.deepEqual(lista("{{gen|4}}<ref>Solo en {{HGSS}}</ref> {{gen|5}} {{gen|6}} {{gen|7}}", null), ["blanco", "blanco2", "heartgold", "negro", "negro2", "soulsilver"])
  assert.deepEqual(lista("{{gen|4}}{{sup/4|HGSS}} {{gen|5}} {{gen|6}} {{gen|7}}", null), ["blanco", "blanco2", "heartgold", "negro", "negro2", "soulsilver"])
  assert.deepEqual(lista("{{HGSS}}; {{gen|5}} {{gen|6}} {{gen|7}}", null), ["blanco", "blanco2", "heartgold", "negro", "negro2", "soulsilver"])
  assert.deepEqual(lista("{{gen|4}}<ref>Solo en [[Pokémon Oro HeartGold y Pokémon Plata SoulSilver]]</ref>", null), ["heartgold", "soulsilver"])
  assert.deepEqual(lista("{{gen|2}} {{gen|3}}", null), ["cristal", "esmeralda", "oro", "plata", "rojofuego", "rubi", "verdehoja", "zafiro"])
  assert.deepEqual(lista("", 3), [])
})

test("Charizard: una fila de tutor solo de juegos posteriores a Gen V ni se resuelve ni avisa", () => {
  const pedidos = new Set<string>()
  const { avisos } = parsearAprendizaje(
    { titulo: "Charizard", revid: 1, wikitext: fixture("Charizard") }, null, new Map(), mtVacio(), (n) => (pedidos.add(n), null), () => true, 1,
  )
  // «Despejar» solo lleva {{USUL}}, «Ala bis» solo {{EpEc}} y «Puño certero» solo {{ROZA}}/{{USUL}}.
  for (const n of ["Despejar", "Ala bis", "Puño certero"]) {
    assert.ok(!pedidos.has(n), n)
    assert.ok(!avisos.some((a) => a.includes(n)), n)
  }
  // Las filas que sí cubren Gen I-V siguen avisando si no se resuelven.
  assert.ok(pedidos.size > 0 && avisos.some((a) => a.includes("movimiento sin resolver")))
})

test("Wormadam: en la subpágina de nivel, las filas con icono son solo de su forma", () => {
  const pagina = fixture("Anexo_Wormadam_Movimientos_por_nivel_DP")
  const nivel = (s: string) => parsearNivel(pagina, resolver, [], { especie: "wormadam", forma: FORMAS.wormadam.find((f) => f.slug === s)! }) as [number, string][]
  const planta = nivel("wormadam")
  const arena = nivel("wormadam-arena")
  assert.ok(planta.some(([n, m]) => n === 26 && m === "hoja-afilada"))
  assert.ok(!planta.some(([, m]) => m === "pedrada"))
  assert.ok(arena.some(([n, m]) => n === 26 && m === "pedrada"))
  assert.ok(!arena.some(([, m]) => m === "hoja-afilada"))
  assert.ok(planta.some(([, m]) => m === "placaje") && arena.some(([, m]) => m === "placaje"))
  // Sin forma, no se filtra.
  assert.ok((parsearNivel(pagina, resolver) as [number, string][]).length > planta.length)
})

test("Nivel: las filas «{{ed|N|MARCAS|Solo en}}» valen solo en esos juegos", () => {
  const sub = (titulo: string, archivo: string) => new Map<string, string | null>([[titulo, fixture(archivo)]])
  const nivelDe = (titulo: string, archivo: string, j: ClaveJuego, gen: number) => {
    const { movimientos, avisos } = parsearAprendizaje(
      { titulo: titulo.split("/")[0].replace("Anexo:", ""), revid: 1, wikitext: `<tabbertransclude>\n${titulo}|x\n</tabbertransclude>` },
      null, sub(titulo, archivo), mtVacio(), resolver, () => true, gen,
    )
    return { nivel: aprendizaje(enJuego(movimientos, j)).nivel as [number, string][], avisos }
  }
  const seaking = ["Anexo:Seaking/Movimientos por nivel/G3", "Anexo_Seaking_Movimientos_por_nivel_G3"] as const
  const rf = nivelDe(...seaking, "rojofuego", 3)
  assert.ok(rf.nivel.some(([n, m]) => n === 69 && m === "megacuerno"))
  assert.equal(rf.avisos.length, 0)
  assert.ok(!nivelDe(...seaking, "rubi", 3).nivel.some(([, m]) => m === "megacuerno"))

  const magneton = ["Anexo:Magneton/Movimientos por nivel/G2", "Anexo_Magneton_Movimientos_por_nivel_G2"] as const
  assert.ok(nivelDe(...magneton, "cristal", 2).nivel.some(([n, m]) => n === 35 && m === "triataque"))
  assert.ok(!nivelDe(...magneton, "oro", 2).nivel.some(([, m]) => m === "triataque"))
  assert.ok(nivelDe(...magneton, "oro", 2).nivel.some(([n, m]) => n === 35 && m === "rapidez"))
  assert.ok(!nivelDe(...magneton, "cristal", 2).nivel.some(([, m]) => m === "rapidez"))

  // «Pt / HG / SS»: HG y SS son los alias de HeartGold y SoulSilver.
  const leafeon = ["Anexo:Leafeon/Movimientos por nivel/G4", "Anexo_Leafeon_Movimientos_por_nivel_G4"] as const
  for (const j of ["platino", "heartgold", "soulsilver"] as ClaveJuego[]) assert.ok(nivelDe(...leafeon, j, 4).nivel.some(([n, m]) => n === 78 && m === "danza-espada"), j)
  assert.ok(!nivelDe(...leafeon, "diamante", 4).nivel.some(([, m]) => m === "danza-espada"))

  // parsearNivel sin juego devuelve todas las filas.
  const todas = parsearNivel(fixture(seaking[1]), resolver) as [number, string][]
  assert.ok(todas.some(([n, m]) => n === 69 && m === "megacuerno"))
})
