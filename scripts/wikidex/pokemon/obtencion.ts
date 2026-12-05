import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import { genDe } from "../../../data/enJuego"
import type { Gen, IgualQue, Marca, Metodo, Obtencion, PorJuego, Via } from "../../../data/tipos"
import { enlaces, plantillasLlamadas } from "../wikitext"
import { limpiar, normalizar } from "../comun"
import { pedir } from "./respuestas"
import type { EntradaEspecie } from "./especie"
import type { Contexto, RespuestaVia } from "./respuestas"


interface Vineta { n: number; texto: string; negrita: string; candidatos: string[]; nivel: string | null }

const PRINCIPALES = JUEGOS.filter((j) => !j.spinoff)

// Prefijo de la negrita (normalizada) → método y si la condición es la negrita.
const METODOS_POR_NEGRITA: [string, Metodo, boolean][] = [
  ["salvaje", "salvaje", true], ["surf", "salvaje", true], ["pesca", "salvaje", true], ["golpe cabeza", "salvaje", true],
  ["manada", "salvaje", true], ["pokeradar", "salvaje", true], ["claro oculto", "salvaje", true],
  ["evolucionar", "evolucion", false], ["intercambiar", "intercambio", false], ["criar", "cria", false],
  ["regalo", "regalo", false], ["evento", "evento", false], ["inicial", "inicial", false],
  ["parque compi", "otro", true], ["poketransfer", "otro", true], ["dream world", "otro", true], ["pokewalker", "otro", true],
]

function dividirVinetas(valor: string): string[] {
  const partes = valor.split(/^[ \t]*\*+/m)
  // partes[0] es el texto anterior a la primera viñeta
  return partes.map((p) => p.trim()).filter((p, i) => i > 0 || p !== "")
}

function nivelDe(texto: string): string | null {
  const m = /niveles? (\d{1,3})(?:\s*(?:-|–|a|y)\s*(\d{1,3}))?/i.exec(texto)
  return m ? (m[2] ? `${m[1]}–${m[2]}` : m[1]) : null
}

function aVineta(crudo: string, n: number, lugares: Set<string>): Vineta {
  const negrita = limpiar(/'''([\s\S]*?)'''/.exec(crudo)?.[1] ?? "").replace(/:$/, "").trim()
  const candidatos: string[] = []
  for (const { destino } of enlaces(crudo)) {
    if (lugares.has(normalizar(destino)) && !candidatos.includes(destino)) candidatos.push(destino)
  }
  const texto = limpiar(crudo)
  return { n, texto, negrita, candidatos, nivel: nivelDe(texto) }
}

function viaPorCodigo(v: Vineta): Via | null {
  const neg = normalizar(v.negrita)
  const fila = METODOS_POR_NEGRITA.find(([prefijo]) => neg.startsWith(prefijo))
  if (!fila) return null
  const [, metodo, conNegrita] = fila
  const condicion = conNegrita && neg !== "salvaje" ? v.negrita : null
  return { metodo, lugares: v.candidatos, nivel: v.nivel, condicion, texto: v.texto }
}

function resolverVinetas(valor: string, juego: string, ctx: Contexto, lugares: Set<string>, orre = false): Obtencion | Marca {
  const crudas = orre && !valor.trimStart().startsWith("*") ? [valor] : dividirVinetas(valor)
  const vinetas = crudas.map((c, i) => aVineta(c, i + 1, lugares))
  const vias = new Map<number, Via>()
  const aModelo: Vineta[] = []
  for (const v of vinetas) {
    if (orre && /^(como pokemon oscuro|pokemon oscuro|arrebatar a)\b/.test(normalizar(v.texto))) {
      vias.set(v.n, { metodo: "oscuro", lugares: v.candidatos, nivel: null, condicion: null, texto: v.texto })
      continue
    }
    const via = viaPorCodigo(v)
    if (via) vias.set(v.n, via)
    else aModelo.push(v)
  }
  if (aModelo.length > 0) {
    const respuesta = pedir<RespuestaVia[]>(ctx, "obtencion", {
      juego,
      vinetas: aModelo.map(({ n, texto, negrita, candidatos }) => ({ n, texto, negrita, candidatos })),
    })
    if (!respuesta) return { estado: "sin_estructurar", texto: limpiar(valor) }
    for (const r of respuesta) {
      const v = aModelo.find((x) => x.n === r.n)!
      vias.set(r.n, { metodo: r.metodo, lugares: r.lugares, nivel: r.nivel, condicion: r.condicion, texto: v.texto })
    }
  }
  return { vias: [...vias.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v), texto: limpiar(valor) }
}

function ausente(j: ClaveJuego, genEspecie: Gen): Marca {
  return { estado: genDe(j) < genEspecie ? "no_disponible" : "sin_datos_en_origen" }
}

export function parsearObtencion(e: EntradaEspecie, ctx: Contexto, lugares: Set<string>, genEspecie: Gen): PorJuego<Obtencion> {
  const out = {} as PorJuego<Obtencion>
  for (const j of JUEGOS) out[j.clave] = { estado: "sin_datos_en_origen" }

  const plantilla = plantillasLlamadas(e.wikitext, "Localización")[0]
  const crudos = new Map<string, string>() // claveLocalizacion normalizada → valor
  if (plantilla) for (const [k, v] of Object.entries(plantilla.nombrados)) crudos.set(normalizar(k), v)

  const resuelto = new Map<ClaveJuego, Obtencion | Marca | IgualQue>()
  const esClave = (d: string) => PRINCIPALES.some((x) => normalizar(x.claveLocalizacion!) === d)
  const alias = new Map<ClaveJuego, string>() // juego → destino del alias (normalizado)
  for (const j of PRINCIPALES) {
    const valor = crudos.get(normalizar(j.claveLocalizacion!))
    if (valor === undefined || limpiar(valor) === "") {
      resuelto.set(j.clave, ausente(j.clave, genEspecie))
      continue
    }
    const destino = normalizar(limpiar(valor))
    if (!valor.includes("*") && (crudos.has(destino) || esClave(destino)) && destino !== normalizar(j.claveLocalizacion!)) {
      alias.set(j.clave, destino)
      continue
    }

    resuelto.set(j.clave, resolverVinetas(valor, j.nombre, ctx, lugares))
  }

  const otros = plantillasLlamadas(e.wikitext, "Localización en otros videojuegos")[0]
  for (const j of JUEGOS) {
    if (j.clave !== "colosseum" && j.clave !== "xd") continue
    const valor = otros?.nombrados[j.clave] ?? ""
    const texto = limpiar(valor)
    const otroJuego = j.clave === "colosseum" ? "xd" : "colosseum"
    if (texto === "") out[j.clave] = { estado: "no_disponible" }
    else if (normalizar(texto) === otroJuego) out[j.clave] = { igualQue: otroJuego }
    else out[j.clave] = resolverVinetas(valor, j.nombre, ctx, lugares, true)
  }

  for (const [j, primero] of alias) {
    const texto = limpiar(crudos.get(normalizar(PRINCIPALES.find((x) => x.clave === j)!.claveLocalizacion!))!)
    const vistos = new Set<ClaveJuego>([j])
    let destino = primero
    let final: ClaveJuego | null = null
    for (;;) {
      const g = PRINCIPALES.find((x) => normalizar(x.claveLocalizacion!) === destino)
      if (!g || vistos.has(g.clave)) break // fuera del catálogo (azulJP) o ciclo
      vistos.add(g.clave)
      const siguiente = alias.get(g.clave)
      if (siguiente === undefined) { final = g.clave; break }
      destino = siguiente
    }
    if (final === null) {
      resuelto.set(j, { estado: "sin_estructurar", texto })
      continue
    }
    resuelto.set(j, { igualQue: final })
  }

  for (const [j, v] of resuelto) out[j] = v
  return out
}
