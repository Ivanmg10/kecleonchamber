import { createHash } from "node:crypto"
import { JUEGOS } from "../../../data/juegos"
import type { Metodo } from "../../../data/tipos"
import type { TareaLlm, Validacion } from "../llm"
import { limpiar, normalizar, ORDINALES } from "../comun"
import { normalizarTipo } from "./comun"

export type TipoPendiente = "nota" | "evolucion" | "obtencion"
export interface Pendiente { id: string; tipo: TipoPendiente; entrada: Record<string, unknown> }
export interface Contexto {
  respuestas: Map<string, unknown | null>
  pendientes: Pendiente[]
  /** Lo que no se pudo estructurar o se descartó, para el informe ("<página> · <campo>: <motivo>"). */
  avisos: string[]
  /** Notas resueltas por `tramosPorRegex` (cada parser lo incrementa). */
  porRegex: number
}

export function nuevoContexto(respuestas: Map<string, unknown | null> = new Map()): Contexto {
  return { respuestas, pendientes: [], avisos: [], porRegex: 0 }
}

/** Respuesta del modelo (null = fallaron) o undefined si aún no hay: en ese caso queda un pendiente. */
export function pedir<T>(ctx: Contexto, tipo: TipoPendiente, entrada: Record<string, unknown>): T | null | undefined {
  const id = `${tipo}:${createHash("sha1").update(JSON.stringify(entrada)).digest("hex").slice(0, 16)}`
  if (ctx.respuestas.has(id)) return ctx.respuestas.get(id) as T | null
  if (!ctx.pendientes.some((p) => p.id === id)) ctx.pendientes.push({ id, tipo, entrada })
  return undefined
}

export const INSTRUCCIONES: Record<TipoPendiente, string> = {
  nota: 'Cada entrada es una nota de WikiDex sobre cómo cambió un dato según la generación de los videojuegos Pokémon. `campo` dice qué dato es y `actual`, su valor de hoy. Devuelve, por cada entrada, {"id", "tramos"}: una lista de {"desde": n, "hasta": n o null, "valor": v} solo con las generaciones en que la nota dice que el valor era distinto del actual. n es el número de generación (1 a 9). v es un número, un tipo, una lista de tipos o un nombre de habilidad tal y como aparece en la nota, o null si la nota dice que en esas generaciones el dato no existía. No añadas nada que la nota no diga.',
  evolucion:
    'Cada entrada describe cómo evoluciona el Pokémon `de` a `a` según WikiDex (`flecha` y `prosa`; las notas van entre paréntesis). Devuelve, por cada entrada, {"id", "porGen"}, con una clave por cada generación de `generaciones` y como valor {"texto", "objeto", "momento"}: `texto` es la condición en esa generación, en pocas palabras y en español («Nivel 16», «Piedra trueno», «Amistad de día», «Intercambio con Roca del Rey», «Subir de nivel cerca de una roca musgo»); `objeto` es uno de `objetos` si la condición lo usa, o null; `momento` es "dia", "noche" o null. Usa solo lo que dicen la flecha y la prosa.',
  obtencion:
    'Cada entrada son viñetas de WikiDex sobre cómo se consigue un Pokémon en el juego `juego`. Devuelve, por cada entrada, {"id", "vias"}: una vía por viñeta, con {"n", "metodo", "lugares", "nivel", "condicion"}. `n` es el de la viñeta. `metodo` es uno de: salvaje, inicial, regalo, intercambio, evento, evolucion, cria, estatico, otro («Especial» es inicial, regalo o estatico según el texto). `lugares` es una lista de títulos sacados SOLO de `candidatos` de esa viñeta. `nivel` es "N" o "N–M", o null. `condicion` es un resumen de una frase, o null.',
}

export interface Tramo { desde: number; hasta: number | null; valor: number | string | string[] | null }

const METODOS: readonly Metodo[] = ["salvaje", "inicial", "regalo", "intercambio", "evento", "evolucion", "cria", "estatico", "otro"]

type Obj = Record<string, unknown>
const esObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x)
const esEntero = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x)
const mal = (motivo: string): { ok: false; motivo: string } => ({ ok: false, motivo })

function textosDe(x: unknown): string[] {
  return typeof x === "string" ? [x] : Array.isArray(x) ? x.filter((e): e is string => typeof e === "string") : []
}

function validarNota(entrada: Obj, salida: unknown): Validacion<Tramo[]> {
  if (!esObj(salida) || !Array.isArray(salida.tramos)) return mal("tramos no es un array")
  const nota = String(entrada.nota ?? "")
  const notaNorm = normalizar(limpiar(nota))
  const numeros = new Set((limpiar(nota).match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => Number(n.replace(",", "."))))
  const actual = textosDe(entrada.actual).map(normalizar)
  const apareceTexto = (v: string) => {
    const n = normalizar(v)
    return notaNorm.includes(n) || actual.includes(n)
  }
  const tramos: Tramo[] = []
  for (const t of salida.tramos) {
    if (!esObj(t)) return mal("tramo no es un objeto")
    const { desde, hasta, valor } = t
    if (!esEntero(desde) || desde < 1 || desde > 9) return mal(`desde inválido: ${JSON.stringify(desde)}`)
    if (hasta !== null && (!esEntero(hasta) || hasta < desde)) return mal(`hasta inválido: ${JSON.stringify(hasta)}`)
    if (typeof valor === "number") {
      if (!numeros.has(valor)) return mal(`el número ${valor} no está en la nota`)
    } else if (typeof valor === "string") {
      if (!apareceTexto(valor)) return mal(`"${valor}" no está en la nota ni en el valor actual`)
    } else if (Array.isArray(valor)) {
      const fuera = valor.find((v) => typeof v !== "string" || !apareceTexto(v))
      if (fuera !== undefined) return mal(`${JSON.stringify(fuera)} no está en la nota ni en el valor actual`)
    } else if (valor !== null) {
      return mal("valor de tipo no admitido")
    }
    tramos.push({ desde, hasta, valor: valor as Tramo["valor"] })
  }
  return { ok: true, valor: tramos }
}

export interface RespuestaEvolucion { texto: string; objeto: string | null; momento: "dia" | "noche" | null }

function validarEvolucion(entrada: Obj, salida: unknown): Validacion<Record<string, RespuestaEvolucion>> {
  if (!esObj(salida) || !esObj(salida.porGen)) return mal("porGen no es un objeto")
  const esperadas = (Array.isArray(entrada.generaciones) ? entrada.generaciones : []).map(String).sort()
  const claves = Object.keys(salida.porGen).sort()
  if (claves.join(",") !== esperadas.join(",")) return mal(`claves de porGen ${claves.join(",")} ≠ ${esperadas.join(",")}`)
  const objetos = textosDe(entrada.objetos)
  const out: Record<string, RespuestaEvolucion> = {}
  for (const g of claves) {
    const c = salida.porGen[g]
    if (!esObj(c)) return mal(`la gen ${g} no es un objeto`)
    if (typeof c.texto !== "string" || c.texto.length < 1 || c.texto.length > 80) return mal(`texto de la gen ${g} fuera de 1 a 80 caracteres`)
    const objeto = c.objeto ?? null
    if (objeto !== null && (typeof objeto !== "string" || !objetos.includes(objeto))) return mal(`objeto fuera de los candidatos: ${JSON.stringify(objeto)}`)
    const momento = c.momento ?? null
    if (momento !== null && momento !== "dia" && momento !== "noche") return mal(`momento inválido: ${JSON.stringify(momento)}`)
    out[g] = { texto: c.texto, objeto, momento }
  }
  return { ok: true, valor: out }
}

export interface RespuestaVia { n: number; metodo: Metodo; lugares: string[]; nivel: string | null; condicion: string | null }

function validarObtencion(entrada: Obj, salida: unknown): Validacion<RespuestaVia[]> {
  if (!esObj(salida) || !Array.isArray(salida.vias)) return mal("vias no es un array")
  const vinetas = (Array.isArray(entrada.vinetas) ? entrada.vinetas : []) as Obj[]
  const porN = new Map<number, Obj>(vinetas.map((v) => [v.n as number, v]))
  const vistas = new Set<number>()
  const vias: RespuestaVia[] = []
  for (const v of salida.vias) {
    if (!esObj(v)) return mal("vía no es un objeto")
    if (!esEntero(v.n) || !porN.has(v.n)) return mal(`n desconocido: ${JSON.stringify(v.n)}`)
    if (vistas.has(v.n)) return mal(`n repetido: ${v.n}`)
    vistas.add(v.n)
    if (typeof v.metodo !== "string" || !METODOS.includes(v.metodo as Metodo)) return mal(`metodo inválido: ${JSON.stringify(v.metodo)}`)
    const candidatos = textosDe(porN.get(v.n)!.candidatos)
    if (!Array.isArray(v.lugares) || v.lugares.some((l) => typeof l !== "string" || !candidatos.includes(l))) {
      return mal(`lugares fuera de los candidatos en la viñeta ${v.n}`)
    }
    let nivel: string | null = null
    if (v.nivel !== null && v.nivel !== undefined) {
      if (typeof v.nivel !== "string" || !/^\d{1,3}([–-]\d{1,3})?$/.test(v.nivel)) return mal(`nivel inválido: ${JSON.stringify(v.nivel)}`)
      nivel = v.nivel.replace("-", "–")
    }
    const condicion = v.condicion ?? null
    if (condicion !== null && (typeof condicion !== "string" || condicion.length > 120)) return mal("condicion inválida o de más de 120 caracteres")
    vias.push({ n: v.n, metodo: v.metodo as Metodo, lugares: v.lugares as string[], nivel, condicion })
  }
  const falta = [...porN.keys()].find((n) => !vistas.has(n))
  if (falta !== undefined) return mal(`falta la viñeta ${falta}`)
  return { ok: true, valor: vias.sort((a, b) => a.n - b.n) }
}

export function tareaDe(p: Pendiente): TareaLlm<unknown> {
  const validar = (salida: unknown): Validacion<unknown> =>
    p.tipo === "nota" ? validarNota(p.entrada, salida) : p.tipo === "evolucion" ? validarEvolucion(p.entrada, salida) : validarObtencion(p.entrada, salida)
  return { id: p.id, entrada: { id: p.id, ...p.entrada }, validar }
}

const ORD = "(primera|segunda|tercera|cuarta|quinta|sexta|septima|octava|novena)"
const NOMBRES_JUEGOS_I_V = JUEGOS.filter((juego) => juego.gen <= 5).map((juego) => normalizar(juego.nombre))

type CampoNota = "potencia" | "precision" | "pp" | "tipo" | "tipos" | "habilidad" | "grupohuevo"

export function tramosPorRegex(nota: string, campo: CampoNota, actual: unknown): Tramo[] | null {
  const t = normalizar(limpiar(nota))
  const ordinales = new Set(t.match(new RegExp(`\\b${ORD}\\b`, "g")))
  if (ordinales.size > 1) return null
  const o = (s: string) => ORDINALES[s]
  let m: RegExpExecArray | null

  if (campo === "potencia" || campo === "precision" || campo === "pp") {
    if ((m = new RegExp(`^antes de la ${ORD} generacion\\D*(\\d+)`).exec(t))) return [{ desde: 1, hasta: o(m[1]) - 1, valor: Number(m[2]) }]
    if ((m = new RegExp(`^en la ${ORD} generacion\\D*(\\d+)`).exec(t))) return [{ desde: o(m[1]), hasta: o(m[1]), valor: Number(m[2]) }]
    if ((m = new RegExp(`^\\D*(\\d+)\\D* en la ${ORD} generacion\\.?$`).exec(t))) return [{ desde: o(m[2]), hasta: o(m[2]), valor: Number(m[1]) }]
  } else if (campo === "tipo") {
    if ((m = new RegExp(`en la ${ORD} generacion .*tipo (\\w+)`).exec(t))) {
      const v = normalizarTipo(m[2])
      return v ? [{ desde: o(m[1]), hasta: o(m[1]), valor: v }] : null
    }
    if ((m = new RegExp(`^antes de la ${ORD} generacion\\b.*tipo (\\w+)`).exec(t))) {
      const v = normalizarTipo(m[2])
      return v ? [{ desde: 1, hasta: o(m[1]) - 1, valor: v }] : null
    }
  } else if (campo === "tipos") {
    if (!Array.isArray(actual)) return null
    const hoy = actual.map(String)
    if ((m = new RegExp(`se le cambi[oa] el tipo (\\w+) al tipo (\\w+) (?:a partir de|en) la ${ORD}`).exec(t))) {
      const x = normalizarTipo(m[1])
      const y = normalizarTipo(m[2])
      if (!x || !y || !hoy.includes(y)) return null
      return [{ desde: 1, hasta: o(m[3]) - 1, valor: hoy.map((v) => (v === y ? x : v)) }]
    }
    if ((m = new RegExp(`el tipo (\\w+) se (?:le )?(?:agrego|agrega|anadio) (?:a partir de|en) la ${ORD}`).exec(t))) {
      const x = normalizarTipo(m[1])
      if (!x || !hoy.includes(x)) return null
      return [{ desde: 1, hasta: o(m[2]) - 1, valor: hoy.filter((v) => v !== x) }]
    }
    return null
  } else {
    // habilidad, grupohuevo. Un "antes de" en una habilidad dice cuál tenía, no que no la tuviera: va al modelo.
    // En grupohuevo solo vale si la nota dice "solo" (antes pertenecía únicamente a otro grupo).
    if (campo === "grupohuevo" && /\bsolo\b/.test(t) && (m = new RegExp(`^(antes de|hasta) la ${ORD} generacion`).exec(t))) {
      return [{ desde: 1, hasta: m[1] === "hasta" ? o(m[2]) : o(m[2]) - 1, valor: null }]
    }
    if (!/\d/.test(t) && (m = new RegExp(`\\b(?:a partir de|en) la ${ORD}\\b`).exec(t))) {
      return [{ desde: 1, hasta: o(m[1]) - 1, valor: null }]
    }
    return null
  }

  if (ordinales.size > 0 || !t.startsWith("antes de ") || NOMBRES_JUEGOS_I_V.some((nombre) => t.includes(nombre))) return null
  if (campo === "tipo") {
    const tipo = /\btipo (\w+)/.exec(t)
    const valor = tipo ? normalizarTipo(tipo[1]) : null
    return valor === null ? null : [{ desde: 1, hasta: 5, valor }]
  }
  const numero = /\d+/.exec(t.replace(/\bactualizacion\s+\d+(?:\.\d+)*/g, ""))
  return numero ? [{ desde: 1, hasta: 5, valor: Number(numero[0]) }] : null
}
