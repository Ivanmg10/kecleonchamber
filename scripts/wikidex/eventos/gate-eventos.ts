import { readFileSync } from "node:fs"
import path from "node:path"
import { isDeepStrictEqual } from "node:util"
import { JUEGOS } from "../../../data/juegos"
import type { Evento, MovimientoIndice, PokemonIndice } from "../../../data/tipos"
import { registrar } from "../gate"

interface Datos {
  eventos: Evento[]
  pokemon: Set<string>
  movimientos: Set<string>
}

function cargar(dir: string): Datos {
  function leer<T>(archivo: string): T {
    return JSON.parse(readFileSync(path.join(dir, archivo), "utf8")) as T
  }
  return {
    eventos: leer<Evento[]>("eventos.json"),
    pokemon: new Set(leer<PokemonIndice[]>("pokemon.json").map(({ slug }) => slug)),
    movimientos: new Set(leer<MovimientoIndice[]>("movimientos.json").map(({ slug }) => slug)),
  }
}

function recuentos({ eventos }: Datos): string[] {
  const errores: string[] = []
  for (const [gen, esperados, fichasEsperadas] of [[3, 54, 233], [4, 102, 9], [5, 99, 5]]) {
    const filas = eventos.filter((evento) => evento.gen === gen)
    const fichas = filas.reduce((total, { pokemon }) =>
      total + (Array.isArray(pokemon) ? pokemon.filter(({ origen }) => origen === "ficha").length : 0), 0)
    if (filas.length !== esperados) errores.push(`Gen ${gen}: ${filas.length} eventos, esperados ${esperados}`)
    if (fichas !== fichasEsperadas) errores.push(`Gen ${gen}: ${fichas} fichas de lista, esperadas ${fichasEsperadas}`)
  }
  const ids = new Set<string>()
  for (const { id, gen } of eventos) {
    if (ids.has(id)) errores.push(`ID repetido: ${id}`)
    ids.add(id)
    if (gen !== 3 && gen !== 4 && gen !== 5) errores.push(`${id}: generación fuera de III–V`)
  }
  return errores
}

function comprobarJuegos({ eventos }: Datos): string[] {
  const errores: string[] = []
  const catalogo = new Map(JUEGOS.map((juego) => [juego.clave, juego]))
  for (const { id, gen, juegos } of eventos) {
    if (!Array.isArray(juegos)) continue
    for (const clave of juegos) {
      const juego = catalogo.get(clave)
      if (!juego) errores.push(`${id}: juego fuera del catálogo: ${clave}`)
      else if (juego.gen !== gen || (juego.spinoff && clave !== "colosseum")) {
        errores.push(`${id}: juego no admitido en Gen ${gen}: ${clave}`)
      }
    }
  }
  return errores
}

function referencias({ eventos, pokemon, movimientos }: Datos): string[] {
  const errores = new Set<string>()
  for (const evento of eventos) {
    if (!Array.isArray(evento.pokemon)) continue
    for (const ficha of evento.pokemon) {
      if (ficha.slug !== null && !pokemon.has(ficha.slug)) {
        errores.add(`${evento.id}: Pokémon inexistente: ${ficha.slug}`)
      }
      for (const { slug } of ficha.movimientos) {
        if (slug !== null && !movimientos.has(slug)) errores.add(`${evento.id}: movimiento inexistente: ${slug}`)
      }
    }
  }
  return [...errores]
}

function casosFijos({ eventos }: Datos): string[] {
  const errores: string[] = []
  const buscar = (gen: Evento["gen"], nombre: string) => eventos.find((evento) => evento.gen === gen && evento.nombre === nombre)
  const poképark = buscar(3, "Mew de PokéPark")
  const mew = Array.isArray(poképark?.pokemon) && poképark.pokemon.length === 1 ? poképark.pokemon[0] : undefined
  if (!mew || mew.origen !== "ficha" || mew.nombre !== "Mew" || poképark?.año !== 2006
    || !isDeepStrictEqual(poképark.juegos, ["rubi", "zafiro", "esmeralda", "rojofuego", "verdehoja"])
    || !isDeepStrictEqual(poképark.fechas, {
      japon: { texto: "Del 10 de mayo al 4 de junio de 2006 en Taiwán" },
      europa: { estado: "no_realizado" },
      america: { estado: "no_realizado" },
    })
    || mew.nivel !== 30 || mew.ball !== "Poké Ball" || mew.sexo !== null || mew.objeto !== null
    || !isDeepStrictEqual(mew.eo, ["ポケパーク"]) || !isDeepStrictEqual(mew.id, ["60510"])
    || !isDeepStrictEqual(mew.habilidad, ["Sincronía"])
    || !isDeepStrictEqual(mew.movimientos.map(({ nombre }) => nombre), ["Destructor", "Transformación", "Megapuño", "Metrónomo"])) {
    errores.push("Mew de PokéPark: juegos, fechas o ficha distintos del caso fijo")
  }

  const tropius = buscar(4, "Tropius")
  const ficha = Array.isArray(tropius?.pokemon) && tropius.pokemon.length === 1 ? tropius.pokemon[0] : undefined
  if (!ficha || ficha.origen !== "ficha" || tropius?.año !== null || !isDeepStrictEqual(tropius.juegos, ["diamante", "perla"])
    || ficha.nivel !== 53 || ficha.ball !== "Gloria Ball" || ficha.naturaleza !== "Alegre"
    || !isDeepStrictEqual(ficha.id, ["02027"]) || !isDeepStrictEqual(ficha.habilidad, ["Clorofila"])) {
    errores.push("Tropius: juegos, año o ficha distintos del caso fijo")
  }

  const aura = buscar(3, "Mew del aura (Película 8)")?.pokemon
  if (!Array.isArray(aura) || !isDeepStrictEqual(aura.map(({ regiones }) => regiones), [["japon"], ["america"], ["europa"]])) {
    errores.push("Mew del aura (Película 8): se esperaban tres fichas en Japón, América y Europa")
  }

  const celebi = buscar(5, "Celebi de Giovanni y Zorua")?.pokemon
  if (!Array.isArray(celebi) || celebi[0]?.origen !== "pagina") {
    errores.push("Celebi de Giovanni y Zorua: se esperaba una ficha de la página dedicada")
  }
  return errores
}

export function registrarEventos(dirData = "data"): void {
  let datos: Datos | undefined
  let fallo: string | undefined
  const con = (comprobar: (datos: Datos) => string[]) => () => {
    if (!datos && fallo === undefined) {
      try {
        datos = cargar(dirData)
      } catch (e) {
        fallo = `no se pueden leer los datos: ${(e as Error).message}`
      }
    }
    return datos ? comprobar(datos) : [fallo!]
  }
  registrar("eventos · recuentos", con(recuentos))
  registrar("eventos · juegos", con(comprobarJuegos))
  registrar("eventos · referencias", con(referencias))
  registrar("eventos · casos fijos", con(casosFijos))
}
