import type { ClaveGen, Clase, DatosMov, Gen, Marca, Movimiento, Tipo } from "../../../data/tipos"
import { plantillasLlamadas, secciones } from "../wikitext"
import { claseEnGen, limpiar, nombres, normalizar, normalizarTipo, numero, ORDINALES, rango, slug } from "./comun"
import type { Resolver } from "./comun"
import { pedir, tramosPorRegex } from "./respuestas"
import type { Contexto, Tramo } from "./respuestas"

// Estructuralmente igual que EntradaEspecie de especie.ts.
export interface EntradaPagina { titulo: string; revid: number; wikitext: string }

const GENS: readonly Gen[] = [1, 2, 3, 4, 5]
const RE_REF = /<ref\b[^>]*?\/>|<ref\b[^>]*>([\s\S]*?)<\/ref>/gi

/** `<ref name="x">texto</ref>` de la página, por nombre (texto ya limpio). */
export function refsNombradas(wikitext: string): Map<string, string> {
  const m = new Map<string, string>()
  for (const r of wikitext.matchAll(/<ref\s+name\s*=\s*"?([^"\s>/]+)"?\s*>([\s\S]*?)<\/ref>/gi)) m.set(r[1], limpiar(r[2]))
  return m
}

/** Textos limpios de los `<ref>` de `valor` (los `<ref name="x" />` se resuelven con `nombradas`). */
export function textosDeRefs(valor: string, nombradas: Map<string, string>): string[] {
  const out: string[] = []
  for (const r of valor.matchAll(RE_REF)) {
    const nombre = /name\s*=\s*"?([^"\s>/]+)/i.exec(r[0])?.[1]
    const t = r[1] !== undefined ? limpiar(r[1]) : (nombre ? nombradas.get(nombre) : undefined) ?? ""
    if (t && !out.includes(t)) out.push(t)
  }
  return out
}

/** Slug del primer enlace de una celda (enlace normal o `{{EnlaceHaEs|destino|A|B}}`), o null si no hay o no se resuelve. */
export function enlaceMovimiento(contenido: string, resolver: Resolver): string | null {
  const enlace = [...contenido.matchAll(/\[\[([^[\]]*)\]\]/g)].find((m) => !/^(archivo|imagen|file|categoría|category):/i.test(m[1].trim()))
  const plantilla = plantillasLlamadas(contenido, "EnlaceHaEs")[0]
  let candidatos: string[] = []
  if (plantilla && (!enlace || plantilla.inicio < enlace.index!)) {
    const [destino, a, b] = plantilla.posicionales
    candidatos = [b, destino, a].filter(Boolean)
  } else if (enlace) {
    const [destino, ...texto] = enlace[1].split("|")
    candidatos = [destino.split("#")[0].trim(), texto.join("|").trim()].filter(Boolean)
  }
  for (const c of candidatos) {
    const s = resolver(c)
    if (s) return s
  }
  return null
}

/** Claves normalizadas (título, nombre de España y nombre hispano). Si dos movimientos chocan, ganan el título y el nombre sobre el hispano. */
export function resolutor(movs: { slug: string; nombre: string; nombreHispano: string | null; titulo: string }[]): Resolver {
  const mapa = new Map<string, string>()
  const poner = (clave: string | null, s: string) => {
    if (clave === null) return
    const k = normalizar(clave)
    if (!mapa.has(k)) mapa.set(k, s)
  }
  for (const m of movs) {
    poner(m.titulo, m.slug)
    poner(m.nombre, m.slug)
  }
  for (const m of movs) poner(m.nombreHispano, m.slug)
  return (nombre) => mapa.get(normalizar(nombre)) ?? null
}

type Campo = "potencia" | "precision" | "pp" | "tipo"

function tramosDeNotas(titulo: string, campo: Campo, actual: number | string | null, notas: string[], ctx: Contexto): Tramo[] {
  return notas.flatMap((nota) => {
    const porRegex = tramosPorRegex(nota, campo, actual)
    if (porRegex) {
      ctx.porRegex++
      return porRegex
    }
    const modelo = pedir<Tramo[]>(ctx, "nota", { campo, actual, nota })
    if (!modelo) {
      ctx.avisos.push(`${titulo} · ${campo}: nota sin estructurar: ${nota}`)
      return []
    }
    return modelo
  })
}

/** Valor de la gen `g`: el último tramo que la cubre (si su valor sirve) o el actual. */
function enGen<T>(actual: T, tramos: Tramo[], g: number, convertir: (v: Tramo["valor"]) => T | undefined): T {
  let v = actual
  for (const t of tramos) {
    if (t.desde > g || (t.hasta !== null && g > t.hasta)) continue
    const c = convertir(t.valor)
    if (c !== undefined) v = c
  }
  return v
}

const aNumero = (v: Tramo["valor"]): number | null | undefined => (typeof v === "number" || v === null ? v : undefined)

function efectos(wikitext: string, generacion: Gen, titulo: string, ctx: Contexto): Movimiento["efecto"] {
  const efecto = secciones(wikitext).find((s) => s.nivel === 2 && normalizar(s.titulo) === "efecto")
  if (!efecto) {
    ctx.avisos.push(`${titulo} · efecto: sin sección «Efecto»`)
    return []
  }
  const combate = secciones(efecto.cuerpo).find((s) => normalizar(s.titulo) === "en combate")
  // «En combate» o, sin ella, el cuerpo de «Efecto»; en ambos casos hasta su primera subsección.
  const cuerpo = (combate ? combate.cuerpo : efecto.cuerpo).split(/^=/m)[0]
  const bloques: { titulo: string; lineas: string[] }[] = []
  for (const l of cuerpo.split("\n")) {
    if (l.startsWith(";")) bloques.push({ titulo: l.slice(1).trim(), lineas: [] })
    else if (l.startsWith(":")) {
      if (bloques.length === 0) bloques.push({ titulo: "", lineas: [] })
      bloques[bloques.length - 1].lineas.push(l.replace(/^:+/, "").trim())
    }
  }
  // «En combate» suele ser un párrafo sin bloques: cuenta como un único bloque sin título.
  if (bloques.length === 0) {
    const prosa = cuerpo.split("\n").filter((l) => !/^[;:]/.test(l)).join("\n")
    if (limpiar(prosa)) bloques.push({ titulo: "", lineas: [prosa] })
  }
  const items = bloques.map((b) => ({ r: rango(b.titulo), texto: limpiar(b.lineas.join(" ")).replace(/\s*\n\s*/g, " ") }))
  if (items.every((b) => b.r === null)) {
    if (items.length === 1) return [{ desde: generacion, hasta: null, texto: items[0].texto }]
    if (items.length > 1) ctx.avisos.push(`${titulo} · efecto: ${items.length} bloques sin rango de generaciones`)
    return []
  }
  return items.flatMap((b) =>
    b.r && b.r.desde <= 5
      ? [{ desde: b.r.desde as Gen, hasta: b.r.hasta === null ? null : (Math.min(b.r.hasta, 5) as Gen), texto: b.texto }]
      : [],
  )
}

export function parsearMovimiento(e: EntradaPagina, ctx: Contexto): Omit<Movimiento, "aprenden"> | null {
  const cuadro = plantillasLlamadas(e.wikitext, "Cuadro Movimiento")[0]
  if (!cuadro) return null
  const p = cuadro.nombrados
  const falla = (campo: string): never => {
    throw new Error(`${e.titulo}: ${campo} no reconocido en el Cuadro Movimiento`)
  }
  const { nombre, hispano } = nombres(e.titulo)
  const generacion = ORDINALES[normalizar(limpiar(p["generación"] ?? ""))] as Gen | undefined
  if (generacion === undefined || generacion > 5) falla("generación")
  const gen = generacion as Gen

  const tipo = normalizarTipo(p.tipo ?? "") ?? falla("tipo")
  // Algunas páginas escriben `categoría` en lugar de `clase`.
  const claseTexto = normalizar(limpiar(p.clase ?? p["categoría"] ?? ""))
  const clase: Clase = claseTexto === "fisico" || claseTexto === "especial" || claseTexto === "estado" ? claseTexto : falla("clase")
  const potencia = numero(p.potencia ?? "")
  const precision = numero(p["precisión"] ?? "")
  const pp = numero(p.pp ?? "") ?? falla("pp")

  const nombradas = refsNombradas(e.wikitext)
  // Notas de `campo_` y refs dentro de `campo`, sin repetir.
  const notas = (...claves: string[]) => [...new Set(claves.flatMap((k) => textosDeRefs(p[k] ?? "", nombradas)))]
  const tPotencia = tramosDeNotas(e.titulo, "potencia", potencia, notas("potencia_", "potencia"), ctx)
  const tPrecision = tramosDeNotas(e.titulo, "precision", precision, notas("precisión_", "precisión"), ctx)
  const tPp = tramosDeNotas(e.titulo, "pp", pp, notas("pp_", "pp"), ctx)
  const tTipo = tramosDeNotas(e.titulo, "tipo", tipo, notas("tipo_", "tipo"), ctx)

  const porGen = {} as Record<ClaveGen, DatosMov | Marca>
  for (const g of GENS) {
    if (g < gen) {
      porGen[String(g) as ClaveGen] = { estado: "no_disponible" }
      continue
    }
    const tipoG = enGen<Tipo | "hada">(tipo, tTipo, g, (v) => (typeof v === "string" ? (normalizarTipo(v) ?? undefined) : undefined))
    if (tipoG === "hada") {
      porGen[String(g) as ClaveGen] = { estado: "sin_estructurar", texto: `tipo hada en Gen ${g}: falta la nota` }
      continue
    }
    porGen[String(g) as ClaveGen] = {
      tipo: tipoG,
      clase: claseEnGen(tipoG, clase, g),
      potencia: enGen(potencia, tPotencia, g, aNumero),
      precision: enGen(precision, tPrecision, g, aNumero),
      pp: enGen(pp, tPp, g, (v) => (typeof v === "number" ? v : undefined)),
    }
  }

  return {
    slug: slug(nombre),
    nombre,
    nombreHispano: hispano,
    nombreIngles: limpiar(p["nombreinglés"] ?? ""),
    generacion: gen,
    porGen,
    efecto: efectos(e.wikitext, gen, e.titulo, ctx),
    fuente: { titulo: e.titulo, revid: e.revid },
  }
}
