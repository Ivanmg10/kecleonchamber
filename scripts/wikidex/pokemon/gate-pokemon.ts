import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import { enJuego, esMarca, grupoMt } from "../../../data/enJuego"
import type { Aprendizaje, Marca, Movimiento, MovimientoIndice, MtJson, Obtencion, Pokemon, PokemonIndice, PorJuego, Via } from "../../../data/tipos"
import { slug as slugDe } from "../comun"
import { registrar } from "../gate"
import { claseEnGen } from "./comun"

const GENS = ["1", "2", "3", "4", "5"] as const
const TOTAL = 649
const TOTAL_ENTRADAS = 668
const RANGOS_REGIONALES: [ClaveJuego[], number, number][] = [
  [["rojo", "azul", "amarillo", "rojofuego", "verdehoja"], 1, 151],
  [["oro", "plata", "cristal"], 1, 251],
  [["heartgold", "soulsilver"], 1, 256],
  [["rubi", "zafiro", "esmeralda"], 1, 202],
  [["diamante", "perla"], 1, 151],
  [["platino"], 1, 210],
  [["negro", "blanco"], 0, 155],
  [["negro2", "blanco2"], 0, 300],
]

interface Datos {
  indice: PokemonIndice[]
  indiceMov: MovimientoIndice[]
  mt: MtJson
  pokemon: Pokemon[]
  movimientos: Movimiento[]
}

type Obj = Record<string, unknown>
const esObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x)

function leer<T>(dir: string, ...partes: string[]): T {
  return JSON.parse(readFileSync(path.join(dir, ...partes), "utf8")) as T
}

function cargar(dir: string): Datos {
  const indice = leer<PokemonIndice[]>(dir, "pokemon.json")
  const indiceMov = leer<MovimientoIndice[]>(dir, "movimientos.json")
  return {
    indice,
    indiceMov,
    mt: leer<MtJson>(dir, "mt.json"),
    pokemon: indice.map((p) => leer<Pokemon>(dir, "pokemon", `${p.slug}.json`)),
    movimientos: indiceMov.map((m) => leer<Movimiento>(dir, "movimientos", `${m.slug}.json`)),
  }
}

/** Recorre un valor JSON; `f` recibe cada objeto con su ruta y su padre. */
function recorrer(x: unknown, ruta: string, padre: Obj | null, f: (o: Obj, ruta: string, padre: Obj | null) => void): void {
  if (Array.isArray(x)) x.forEach((e, i) => recorrer(e, `${ruta}[${i}]`, padre, f))
  else if (esObj(x)) {
    f(x, ruta, padre)
    for (const [k, v] of Object.entries(x)) recorrer(v, `${ruta}.${k}`, x, f)
  }
}

/** `enJuego` que no lanza: un igualQue encadenado ya lo cuenta la comprobación «por juego». */
function enJ<T>(v: PorJuego<T>, j: ClaveJuego): T | Marca | null {
  try {
    return enJuego(v, j)
  } catch {
    return null
  }
}

const esBase = (p: Pick<Pokemon, "slug" | "especie">) => p.slug === p.especie

function recuentos({ indice, indiceMov, pokemon }: Datos): string[] {
  const errores: string[] = []
  const bases = pokemon.filter(esBase)
  if (bases.length !== TOTAL) errores.push(`${bases.length} formas base o sin formas, esperadas ${TOTAL}`)
  const nacionales = new Set(bases.map((p) => p.nacional))
  for (let n = 1; n <= TOTAL; n++) if (!nacionales.has(n)) errores.push(`falta el nacional ${n}`)
  if (bases.length !== nacionales.size) errores.push("hay nacionales repetidos entre las formas base")
  if (pokemon.length !== TOTAL_ENTRADAS) errores.push(`${pokemon.length} entradas, esperadas ${TOTAL_ENTRADAS}`)
  const slugs = new Set<string>()
  for (const p of pokemon) {
    if (slugs.has(p.slug)) errores.push(`slug repetido: ${p.slug}`)
    slugs.add(p.slug)
  }
  const movSlugs = new Set<string>()
  for (const m of indiceMov) {
    if (movSlugs.has(m.slug)) errores.push(`slug de movimiento repetido: ${m.slug}`)
    movSlugs.add(m.slug)
  }
  for (const p of indice) if (p.nacional > TOTAL) errores.push(`índice: ${p.slug} con nacional ${p.nacional}`)
  for (const p of pokemon) {
    for (const etapa of p.evolucion) {
      for (const r of etapa) {
        if (r.nacional > TOTAL || !slugs.has(r.slug)) errores.push(`${p.slug}: evolución a ${r.slug} (${r.nacional}) fuera de los ${TOTAL}`)
      }
    }
  }
  return errores
}

function refsAprenden(movimientos: Movimiento[], slugs: Set<string>): string[] {
  const errores: string[] = []
  for (const m of movimientos) {
    recorrer(m.aprenden, m.slug, null, (o, ruta) => {
      for (const clave of ["nivel", "mt", "huevo", "tutor"]) {
        const v = o[clave]
        if (!Array.isArray(v)) continue
        for (const e of v) {
          const s = Array.isArray(e) ? e[0] : e
          if (typeof s !== "string" || !slugs.has(s)) errores.push(`${ruta}.${clave}: ${String(s)} no es un Pokémon`)
        }
      }
    })
  }
  return errores
}

function generaciones({ pokemon, movimientos }: Datos): string[] {
  const errores: string[] = []
  const cinco = ["ps", "ataque", "defensa", "velocidad", "especial"]
  const seis = ["ps", "ataque", "defensa", "velocidad", "ataqueEsp", "defensaEsp"]
  for (const p of pokemon) {
    for (const g of GENS) {
      const d = p.porGen[g]
      const donde = `${p.slug} · Gen ${g}`
      if (Number(g) < p.generacion) {
        if (!esMarca(d) || d.estado !== "no_disponible") errores.push(`${donde}: debería ser no_disponible`)
        continue
      }
      if (esMarca(d)) {
        errores.push(`${donde}: ${d.estado}`)
        continue
      }
      if ((d.tipos as string[]).includes("hada")) errores.push(`${donde}: tipo hada`)
      const s = d.stats
      if (esMarca(s)) errores.push(`${donde}: stats ${s.estado}`)
      else {
        const claves = Object.keys(s).sort().join(",")
        const esperadas = (g === "1" ? cinco : seis).slice().sort().join(",")
        if (claves !== esperadas) errores.push(`${donde}: stats con campos ${claves}, esperados ${esperadas}`)
      }
    }
  }
  for (const m of movimientos) {
    for (const g of GENS) {
      const d = m.porGen[g]
      const donde = `${m.slug} · Gen ${g}`
      if (Number(g) < m.generacion) {
        if (!esMarca(d) || d.estado !== "no_disponible") errores.push(`${donde}: debería ser no_disponible`)
      } else if (esMarca(d)) errores.push(`${donde}: ${d.estado}${d.estado === "sin_estructurar" ? ` (${d.texto})` : ""}`)
      else if ((d.tipo as string) === "hada") errores.push(`${donde}: tipo hada`)
    }
  }
  return errores
}

function porJuego({ pokemon, movimientos }: Datos): string[] {
  const errores: string[] = []
  const claves = JUEGOS.map((j) => j.clave)
  const completo = (v: unknown) => esObj(v) && claves.every((k) => k in v)
  for (const p of pokemon) {
    if (esBase(p) && !completo(p.obtencion)) errores.push(`${p.slug}: obtencion sin las ${claves.length} claves`)
    if (!completo(p.movimientos)) errores.push(`${p.slug}: movimientos sin las ${claves.length} claves`)
  }
  const revisar = (entidad: Pokemon | Movimiento) => {
    recorrer(entidad, entidad.slug, null, (o, ruta, padre) => {
      if ("igualQue" in o) {
        const destino = padre?.[o.igualQue as string]
        if (destino === undefined) errores.push(`${ruta}: igualQue ${String(o.igualQue)} no existe`)
        else if (esObj(destino) && "igualQue" in destino) errores.push(`${ruta}: igualQue encadenado (${String(o.igualQue)})`)
      }
      if (o.estado === "sin_estructurar" && (typeof o.texto !== "string" || o.texto.trim() === "")) errores.push(`${ruta}: sin_estructurar sin texto`)
    })
  }
  pokemon.forEach(revisar)
  movimientos.forEach(revisar)
  return errores
}

function regional({ pokemon }: Datos): string[] {
  const errores: string[] = []
  const bases = pokemon.filter(esBase)
  for (const [juegos, desde, hasta] of RANGOS_REGIONALES) {
    for (const j of juegos) {
      const numeros = bases.flatMap((p) => (p.regional[j] === undefined ? [] : [p.regional[j]!]))
      const esperado = hasta - desde + 1
      const repetidos = [...new Set(numeros.filter((n, i) => numeros.indexOf(n) !== i))]
      const presentes = new Set(numeros)
      const faltan = Array.from({ length: esperado }, (_, i) => desde + i).filter((n) => !presentes.has(n))
      const fuera = [...presentes].filter((n) => n < desde || n > hasta)
      if (numeros.length === esperado && repetidos.length === 0 && faltan.length === 0 && fuera.length === 0) continue
      const nombres = (ns: number[]) => ns.slice(0, 10).join(", ") + (ns.length > 10 ? "…" : "")
      errores.push(
        `${j}: ${numeros.length} números (esperados ${esperado}, de ${desde} a ${hasta})` +
          (faltan.length ? `; faltan ${nombres(faltan)}` : "") +
          (repetidos.length ? `; repetidos ${nombres(repetidos)}` : "") +
          (fuera.length ? `; fuera de rango ${nombres(fuera)}` : ""),
      )
    }
  }
  return errores
}

const normalizarCodigo = (c: string) => c.toUpperCase().replace(/^(M[TO])0*(\d+)$/, "$1$2")

function referencias({ pokemon, movimientos, indiceMov, mt }: Datos): string[] {
  const errores: string[] = []
  const slugsMov = new Set(indiceMov.map((m) => m.slug))
  for (const p of pokemon) {
    for (const j of JUEGOS.map((x) => x.clave)) {
      const v = enJ<Aprendizaje>(p.movimientos, j)
      if (v === null || esMarca(v)) continue
      const todos = [
        ...(Array.isArray(v.nivel) ? v.nivel.map(([, s]) => s) : []),
        ...(Array.isArray(v.mt) ? v.mt.map(([, s]) => s) : []),
        ...(Array.isArray(v.huevo) ? v.huevo : []),
        ...v.tutor,
      ]
      for (const s of todos) if (!slugsMov.has(s)) errores.push(`${p.slug} · ${j}: movimiento ${s} no existe`)
      const grupo = grupoMt(j)
      if (Array.isArray(v.mt)) {
        for (const [codigo, s] of v.mt) {
          const par = grupo ? mt[grupo]?.find(([c]) => normalizarCodigo(c) === normalizarCodigo(codigo)) : undefined
          if (!par) errores.push(`${p.slug} · ${j}: ${codigo} no está en mt.json (${grupo})`)
          else if (par[1] !== s) errores.push(`${p.slug} · ${j}: ${codigo} es ${s}, mt.json dice ${par[1]}`)
        }
      }
    }
  }
  for (const m of movimientos) {
    for (const g of ["1", "2", "3"] as const) {
      const d = m.porGen[g]
      if (!esMarca(d) && claseEnGen(d.tipo, d.clase, Number(g) as 1) !== d.clase) errores.push(`${m.slug} · Gen ${g}: clase ${d.clase} no casa con el tipo ${d.tipo}`)
    }
  }
  return errores
}

function casosFijos({ pokemon, movimientos }: Datos): string[] {
  const errores: string[] = []
  const p = (slug: string) => {
    const x = pokemon.find((e) => e.slug === slug)
    if (!x) errores.push(`falta ${slug}`)
    return x
  }
  const tipos = (slug: string, g: "1" | "5", esperado: string[]) => {
    const d = p(slug)?.porGen[g]
    if (d && (esMarca(d) || JSON.stringify(d.tipos) !== JSON.stringify(esperado))) errores.push(`${slug} Gen ${g}: tipos ${JSON.stringify(esMarca(d) ? d : d.tipos)}, esperados ${JSON.stringify(esperado)}`)
  }
  const stat = (slug: string, g: "1" | "5", campo: "defensa" | "especial", esperado: number) => {
    const d = p(slug)?.porGen[g]
    const v = d && !esMarca(d) && !esMarca(d.stats) ? d.stats[campo] : undefined
    if (d && v !== esperado) errores.push(`${slug} Gen ${g}: ${campo} ${String(v)}, esperado ${esperado}`)
  }

  const charmander = p("charmander")
  const vias = (slug: string, juego: ClaveJuego): Via[] => {
    const obtencion = p(slug)?.obtencion
    const entrada = obtencion ? enJ<Obtencion>(obtencion, juego) : null
    return entrada && !esMarca(entrada) ? entrada.vias : []
  }
  const glameow = vias("glameow", "perla")
  if (!glameow.some((v) => v.metodo === "salvaje" && v.texto === "Salvaje: rutas 218 y 222."
    && ["Ruta 218", "Ruta 222"].every((ruta) => v.lugares.includes(ruta)))) {
    errores.push("glameow · perla: falta la vía salvaje con las rutas 218 y 222 enlazadas")
  }
  const blastoise = vias("blastoise", "perla")[0]
  if (blastoise?.metodo !== "evolucion" || blastoise.texto !== "Evolucionar: a Wartortle (nivel 36)") {
    errores.push("blastoise · perla: falta la evolución desde Wartortle como primera vía")
  }
  for (const [slug, juego] of [["leafeon", "heartgold"], ["espeon", "rojofuego"]] as const) {
    if (vias(slug, juego).some((v) => v.metodo === "evolucion")) errores.push(`${slug} · ${juego}: la vía de evolución es imposible`)
  }
  if (charmander) {
    const nivel = (j: ClaveJuego) => {
      const v = enJ<Aprendizaje>(charmander.movimientos, j)
      return v === null || esMarca(v) ? v : v.nivel
    }
    const rubi = nivel("rubi")
    const rojofuego = nivel("rojofuego")
    if (!Array.isArray(rubi) || !rubi.some(([n, s]) => n === 7 && s === "ascuas")) errores.push("charmander: rubi.nivel no contiene [7,\"ascuas\"]")
    if (JSON.stringify(rubi) === JSON.stringify(rojofuego)) errores.push("charmander: rubi.nivel no difiere de rojofuego.nivel")
  }
  tipos("clefairy", "5", ["normal"])
  tipos("magnemite", "1", ["electrico"])
  const magnemite = p("magnemite")?.porGen["2"]
  if (magnemite && (esMarca(magnemite) || JSON.stringify(magnemite.tipos) !== JSON.stringify(["electrico", "acero"]))) errores.push("magnemite Gen 2: tipos distintos de [electrico,acero]")
  stat("pikachu", "5", "defensa", 30)
  stat("pikachu", "1", "especial", 50)

  const mov = (slug: string) => {
    const x = movimientos.find((e) => e.slug === slug)
    if (!x) errores.push(`falta el movimiento ${slug}`)
    return x
  }
  const datosMov = (slug: string, g: "1" | "3" | "4" | "5") => {
    const d = mov(slug)?.porGen[g]
    return d && !esMarca(d) ? d : undefined
  }
  if (datosMov("lanzallamas", "5")?.potencia !== 95) errores.push("lanzallamas Gen 5: potencia distinta de 95")
  if (datosMov("mordisco", "1")?.tipo !== "normal") errores.push("mordisco Gen 1: tipo distinto de normal")
  if (datosMov("mordisco", "3")?.clase !== "especial") errores.push("mordisco Gen 3: clase distinta de especial")
  if (datosMov("mordisco", "4")?.clase !== "fisico") errores.push("mordisco Gen 4: clase distinta de fisico")

  const deoxys = p("deoxys-ataque")
  if (deoxys) {
    const rf = enJ<Aprendizaje>(deoxys.movimientos, "rojofuego")
    if (rf === null || esMarca(rf) || !Array.isArray(rf.nivel)) errores.push("deoxys-ataque: rojofuego sin nivel")
    const vh = enJ<Aprendizaje>(deoxys.movimientos, "verdehoja")
    if (vh === null || !esMarca(vh) || vh.estado !== "no_disponible") errores.push("deoxys-ataque: verdehoja debería ser no_disponible")
  }

  const eevee = p("eevee")
  if (eevee) {
    const leafeon = eevee.evolucion.flat().find((r) => r.slug === "leafeon")
    if (!leafeon?.condicion) errores.push("eevee: no hay rama de leafeon")
    else {
      const g3 = leafeon.condicion["3"]
      const g4 = leafeon.condicion["4"]
      if (!esMarca(g3) || g3.estado !== "no_disponible") errores.push("eevee→leafeon: Gen 3 debería ser no_disponible")
      // «con valor»: una condición, o un sin_estructurar con su texto (sin modelos).
      if (esMarca(g4) && g4.estado !== "sin_estructurar") errores.push(`eevee→leafeon: Gen 4 ${g4.estado}`)
    }
  }
  return errores
}

function obtencionOrre({ pokemon }: Datos): string[] {
  const errores: string[] = []
  for (const p of pokemon) {
    const obtencion = p.obtencion?.["battle-revolution"]
    if ((esBase(p) || p.obtencion !== null) && (!esMarca(obtencion) || obtencion.estado !== "sin_datos_en_origen")) {
      errores.push(`${p.slug} · battle-revolution: obtención debería ser sin_datos_en_origen`)
    }
    for (const j of ["colosseum", "xd", "battle-revolution"] as const) {
      const movimientos = p.movimientos[j]
      if (!esMarca(movimientos) || movimientos.estado !== "sin_datos_en_origen") {
        errores.push(`${p.slug} · ${j}: movimientos deberían ser sin_datos_en_origen`)
      }
    }
  }
  return errores
}

function casosFijosOrre({ pokemon }: Datos): string[] {
  const errores: string[] = []
  const porSlug = new Map(pokemon.map((p) => [p.slug, p]))
  const comprobarOscuro = (especie: string, juego: "colosseum" | "xd", lugar?: string) => {
    const obtencion = porSlug.get(especie)?.obtencion
    const v = obtencion ? enJ<Obtencion>(obtencion, juego) : null
    if (!v || esMarca(v) || !v.vias.some((via) => via.metodo === "oscuro" && (!lugar || via.lugares.some((nombre) => slugDe(nombre) === lugar)))) {
      errores.push(`${especie} · ${juego}: falta una vía oscuro${lugar ? ` en ${lugar}` : ""}`)
    }
  }
  comprobarOscuro("makuhita", "colosseum", "ciudad-oasis")
  comprobarOscuro("makuhita", "xd", "pueblo-pirita")
  comprobarOscuro("teddiursa", "xd")
  comprobarOscuro("lugia", "xd", "isla-tempesta")
  for (const especie of ["teddiursa", "lugia"]) {
    const v = porSlug.get(especie)?.obtencion?.colosseum
    if (!esMarca(v) || v.estado !== "no_disponible") errores.push(`${especie} · colosseum: obtención debería ser no_disponible`)
  }
  const especialesLugia = porSlug.get("lugia")?.especiales
  for (const nombre of ["Psicoataque", "Danza pluma"]) {
    if (!especialesLugia?.some((e) => e.juego === "xd" && e.nombre === nombre)) errores.push(`lugia · xd: falta el movimiento especial ${nombre}`)
  }
  const especies = new Set(pokemon.filter((p) => p.especiales?.length).map((p) => p.especie))
  if (especies.size !== 66) errores.push(`${especies.size} especies con movimientos especiales de Orre, esperadas 66`)
  return errores
}

export function registrarPokemon(dirData = "data"): void {
  if (!existsSync(path.join(dirData, "pokemon.json"))) {
    registrar("pokémon · datos", () => ["falta data/pokemon.json: ejecuta npm run data:wikidex -- pokemon"])
    return
  }
  let datos: Datos | undefined
  let fallo: string | undefined
  const con = (f: (d: Datos) => string[]) => () => {
    if (!datos && !fallo) {
      try {
        datos = cargar(dirData)
      } catch (e) {
        fallo = `no se pueden leer los datos: ${(e as Error).message}`
      }
    }
    return datos ? f(datos) : [fallo!]
  }
  registrar("pokémon · recuentos", con((d) => [...recuentos(d), ...refsAprenden(d.movimientos, new Set(d.pokemon.map((p) => p.slug)))]))
  registrar("pokémon · generaciones", con(generaciones))
  registrar("pokémon · por juego", con(porJuego))
  registrar("pokémon · pokédex regional", con(regional))
  registrar("pokémon · referencias", con(referencias))
  registrar("pokémon · casos fijos", con(casosFijos))
  registrar("orre · obtención", con(obtencionOrre))
  registrar("orre · casos fijos", con(casosFijosOrre))
}
