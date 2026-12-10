import type { ClaveGen, Clase, DatosMov, Gen, Marca, Movimiento, PorGen, Tipo } from "../../../data/tipos"
import { plantillasLlamadas, secciones } from "../wikitext"
import { limpiar, nombres, normalizar, numero, ORDINALES, rango, slug } from "../comun"
import { claseEnGen, normalizarTipo } from "./comun"
import type { Resolver } from "../comun"
import { pedir, tramosPorRegex } from "./respuestas"
import type { Contexto, Tramo } from "./respuestas"
import type { EntradaEspecie } from "./especie"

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

/** Lo que `alias` y `resolutor` necesitan de un movimiento ya parseado. */
export type MovConNombres = Pick<Movimiento, "slug" | "nombre" | "nombreActual" | "nombreHispano" | "nombrePorGen"> & { fuente: { titulo: string } }

const nombresPorGen = (m: MovConNombres): string[] =>
  Object.values(m.nombrePorGen).filter((n): n is string => typeof n === "string")

/**
 * Todos los nombres con que se conoce un movimiento, por prioridad: título completo y nombres de hoy y de Gen V;
 * sus dos partes y el hispano; y los antiguos (los de `nombrePorGen`).
 */
export function alias(m: MovConNombres): string[] {
  const partes = m.fuente.titulo.split("/")
  const todos = [m.fuente.titulo, m.nombreActual, m.nombre, ...partes, ...(m.nombreHispano ? [m.nombreHispano] : []), ...nombresPorGen(m)]
  return [...new Set(todos)]
}

/**
 * Claves normalizadas de `alias`. Si dos movimientos chocan, ganan el título y los nombres actuales sobre el hispano
 * y este sobre los antiguos. Si la clave exacta no casa se prueba la compacta (sin espacios, guiones ni puntos);
 * `extra` (nombre normalizado → slug, p. ej. redirecciones) se consulta la última.
 */
export function resolutor(movs: MovConNombres[], extra?: Map<string, string>): Resolver {
  const mapa = new Map<string, string>()
  const compacto = new Map<string, string>() // sin espacios, guiones ni puntos: «Hiper colmillo» → Hipercolmillo
  const poner = (clave: string | null | undefined, s: string) => {
    if (!clave) return
    const k = normalizar(clave)
    if (!mapa.has(k)) mapa.set(k, s)
    const c = k.replace(/[\s.-]/g, "")
    if (!compacto.has(c)) compacto.set(c, s)
  }
  for (const m of movs) for (const n of [m.fuente.titulo, m.nombreActual, m.nombre]) poner(n, m.slug)
  for (const m of movs) for (const n of [...m.fuente.titulo.split("/"), m.nombreHispano]) poner(n, m.slug)
  for (const m of movs) for (const n of nombresPorGen(m)) poner(n, m.slug)
  return (nombre) => {
    const k = normalizar(nombre)
    return mapa.get(k) ?? compacto.get(k.replace(/[\s.-]/g, "")) ?? extra?.get(k) ?? null
  }
}

/** Nombre de hoy y hispano, de la introducción de la página («'''H''', en Hispanoamérica, o '''E''', en España»). */
function nombresDeIntro(intro: string, titulo: string): { actual: string; hispano: string | null } {
  const a = /'''([^']+)''',? en Hispanoamérica,? (?:y|o) '''([^']+)''',? en España/.exec(intro)
  if (a) return { actual: a[2].trim(), hispano: a[1].trim() }
  const b = /'''([^']+)''',? llamad[oa] así tanto en Hispanoamérica como en España/.exec(intro)
  if (b) return { actual: b[1].trim(), hispano: null }
  const n = nombres(titulo)
  return { actual: n.nombre, hispano: n.hispano }
}

const ORD_ANTIGUO = Object.keys(ORDINALES).join("|")

/** «llamado '''X''' … antes de la [[ORD generación]]»: X y la última gen en que vale (5 si lo que sigue no es un ordinal). */
function nombresAntiguos(intro: string): { nombre: string; hasta: number }[] {
  const re = new RegExp(
    String.raw`(?:llamad|escrit)[oa]s? '''([^']+)'''(?:(?!''')[\s\S]){0,60}?\b(antes de|hasta)\b\s*(?:la\s+)?(?:\[\[)?(?:(${ORD_ANTIGUO})\s+generaci[oó]n)?`,
    "gi",
  )
  const out: { nombre: string; hasta: number }[] = []
  for (const m of intro.matchAll(re)) {
    const ord = m[3] ? ORDINALES[m[3].toLowerCase()] : undefined
    const hasta = ord === undefined ? 5 : Math.min(m[2].toLowerCase() === "hasta" ? ord : ord - 1, 5)
    if (hasta >= 1) out.push({ nombre: m[1].trim(), hasta })
  }
  return out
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

/** Aplica los tramos que cubren la generación y prolonga el valor anterior en huecos con un cambio posterior. */
function enGen<T>(actual: T, tramos: Tramo[], g: number, convertir: (v: Tramo["valor"]) => T | undefined): T {
  let v = actual
  let cubierto = false
  for (const t of tramos) {
    if (t.desde > g || (t.hasta !== null && g > t.hasta)) continue
    cubierto = true
    const c = convertir(t.valor)
    if (c !== undefined) v = c
  }
  if (cubierto || !tramos.some((t) => t.desde > g)) return v

  let hastaAnterior = 0
  for (const t of tramos) {
    if (t.hasta === null || t.hasta >= g || t.hasta < hastaAnterior) continue
    const c = convertir(t.valor)
    if (c !== undefined) {
      hastaAnterior = t.hasta
      v = c
    }
  }
  return v
}

const aNumero = (v: Tramo["valor"]): number | null | undefined => (typeof v === "number" || v === null ? v : undefined)

function sinTablas(texto: string): string {
  let profundidad = 0
  let cursor = 0
  let fuera = ""
  for (const { 0: marca, index } of texto.matchAll(/(?:^[ \t]*:+[ \t]*)?\{\||\|\}(?!\})/gm)) {
    if (marca.endsWith("{|")) {
      if (profundidad === 0) fuera += texto.slice(cursor, index)
      profundidad++
    } else if (profundidad > 0 && --profundidad === 0) {
      cursor = index + marca.length
    }
  }
  return profundidad > 0 ? fuera : fuera + texto.slice(cursor)
}

function efectos(wikitext: string, generacion: Gen, titulo: string, ctx: Contexto): Movimiento["efecto"] {
  const efecto = secciones(wikitext).find((s) => s.nivel === 2 && normalizar(s.titulo) === "efecto")
  if (!efecto) {
    ctx.avisos.push(`${titulo} · efecto: sin sección «Efecto»`)
    return []
  }
  const sinMarcadoTablas = sinTablas(efecto.cuerpo)
  const combate = secciones(sinMarcadoTablas).find((s) => normalizar(s.titulo) === "en combate")
  // «En combate» o, sin ella, el cuerpo de «Efecto»; en ambos casos hasta su primera subsección.
  const cuerpo = (combate ? combate.cuerpo : sinMarcadoTablas).split(/^=/m)[0]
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
  const items = bloques.map((b) => ({
    r: rango(b.titulo),
    texto: limpiar(b.lineas.join(" ")).replace(/\s*\n\s*/g, " "),
  })).filter((b) => b.texto)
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

export function parsearMovimiento(e: EntradaEspecie, ctx: Contexto): Omit<Movimiento, "aprenden"> | null {
  const cuadro = plantillasLlamadas(e.wikitext, "Cuadro Movimiento")[0]
  if (!cuadro) return null
  const p = cuadro.nombrados
  const falla = (campo: string): never => {
    throw new Error(`${e.titulo}: ${campo} no reconocido en el Cuadro Movimiento`)
  }
  const generacion = ORDINALES[normalizar(limpiar(p["generación"] ?? ""))] as Gen | undefined
  if (generacion === undefined || generacion > 5) falla("generación")
  const gen = generacion as Gen

  // Nombres: los de la introducción (entre el Cuadro y la primera sección), no los del título.
  const finCuadro = cuadro.fin
  const sigSeccion = e.wikitext.indexOf("\n==", finCuadro)
  const intro = e.wikitext.slice(finCuadro, sigSeccion < 0 ? undefined : sigSeccion)
  const { actual, hispano } = nombresDeIntro(intro, e.titulo)
  const antiguos = nombresAntiguos(intro)
  const nombrePorGen = {} as PorGen<string>
  for (const g of GENS) {
    // En cada gen gana el nombre antiguo de cota más baja que la cubra.
    const vale = antiguos.filter((a) => a.hasta >= g).sort((x, y) => x.hasta - y.hasta)[0]
    nombrePorGen[String(g) as ClaveGen] = g < gen ? { estado: "no_disponible" } : (vale?.nombre ?? actual)
  }
  const nombre = nombrePorGen["5"] as string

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
    nombreActual: actual,
    nombreHispano: hispano,
    nombrePorGen,
    nombreIngles: limpiar(p["nombreinglés"] ?? ""),
    generacion: gen,
    porGen,
    efecto: efectos(e.wikitext, gen, e.titulo, ctx),
    fuente: { titulo: e.titulo, revid: e.revid },
  }
}
