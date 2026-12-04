import { JUEGOS } from "../../../data/juegos"
import type { ClaveJuego } from "../../../data/juegos"
import { JUEGOS_PRINCIPALES, esMarca, genDe, grupoMt } from "../../../data/enJuego"
import type { Aprendizaje, GrupoMt, Marca, MtJson, PorJuego } from "../../../data/tipos"
import { plantillasLlamadas, secciones } from "../wikitext"
import { juegosDeMarca, limpiar, nombres, normalizar, slug, tablas } from "../comun"
import { juegosDeSufijo } from "./comun"
import type { Celda, Resolver } from "../comun"
import { formaPorTexto } from "./formas"
import type { FormaDef } from "./formas"
import { enlaceMovimiento, refsNombradas } from "./movimientos"
import type { EntradaEspecie } from "./especie"

type Tabla = ReturnType<typeof tablas>[number]

const SIN_DATOS: Marca = { estado: "sin_datos_en_origen" }
const NO_DISPONIBLE: Marca = { estado: "no_disponible" }

export function subpaginas(e: EntradaEspecie): { titulo: string; sufijo: string }[] {
  const out: { titulo: string; sufijo: string }[] = []
  let dentro = false
  for (const linea of e.wikitext.split("\n")) {
    const l = linea.trim()
    if (/^<tabbertransclude\b/i.test(l)) dentro = true
    else if (/^<\/tabbertransclude>/i.test(l)) dentro = false
    else if (dentro) {
      const m = /^(Anexo:[^|]*\/Movimientos por nivel\/([^|]+?))\s*(?:\||$)/.exec(l)
      if (m && juegosDeSufijo(m[2])) out.push({ titulo: m[1].trim(), sufijo: m[2].trim() })
    }
  }
  return out
}

/** Forma a la que se limita una fila por un icono «[[Archivo:… icon.png|22px|Solo Wormadam tronco basura]]», si lo lleva. */
function formaDeIcono(fila: Celda[], especie: string): FormaDef | undefined {
  return [...fila.map((c) => c.contenido).join(" ").matchAll(/\[\[(?:archivo|imagen|file):[^\]]*\|([^|\]]*)\]\]/gi)]
    .map((m) => m[1])
    .filter((t) => /^solo\b/i.test(t.trim()))
    .map((t) => formaPorTexto(especie, t))
    .find((f) => f !== null) ?? undefined
}

/** Fila de una subpágina de nivel; `solo` = juegos a los que se limita (`{{ed|N|MARCAS|Solo en}}`) o null si vale en todos. */
interface FilaNivel { nivel: number; movimiento: string; solo: Set<ClaveJuego> | null }

const RE_SOLO_EN = /^\{\{\s*ed\s*\|\s*(\d+)\s*\|([^|{}]*)\|\s*Solo en\s*\}\}$/i

/** `de` = especie y forma que se están extrayendo: las filas con icono de otra forma se descartan. */
function leerNivel(
  wikitext: string,
  resolver: Resolver,
  avisos: string[],
  de?: { especie: string; forma: FormaDef | null },
): FilaNivel[] | { estado: "sin_estructurar"; texto: string } {
  const ts = tablas(wikitext, "movnivel")
  const sinEstructurar = () => ({ estado: "sin_estructurar" as const, texto: limpiar(wikitext) })
  if (ts.length !== 1) return sinEstructurar() // Con varias tablas no sabemos cuál es la buena.
  const { cabecera, filas } = ts[0]
  const niveles = cabecera.flatMap((c, i) => (normalizar(limpiar(c.contenido)).includes("nivel") ? [i] : []))
  if (niveles.length !== 1) return sinEstructurar()
  const i = niveles[0]
  const out: FilaNivel[] = []
  for (const fila of filas) {
    const solo = de?.forma ? formaDeIcono(fila, de.especie) : undefined
    if (solo && solo.slug !== de?.forma?.slug) continue
    const restringida = RE_SOLO_EN.exec((fila[i]?.contenido ?? "").trim())
    const crudo = restringida ? restringida[1] : limpiar(fila[i]?.contenido ?? "")
    const nivel = /^\d+$/.test(crudo) ? Number(crudo) : /^(inicio|inicial|—|-)$/i.test(crudo) ? 1 : null
    if (nivel === null) {
      avisos.push(`nivel: fila descartada, nivel no numérico «${crudo}»`)
      continue
    }
    let juegos: Set<ClaveJuego> | null = null
    if (restringida) {
      juegos = new Set(restringida[2].split("/").flatMap((m) => marca(m) ?? []))
      if (juegos.size === 0) {
        avisos.push(`nivel: fila descartada, marcas de juego desconocidas «${restringida[2].trim()}»`)
        continue
      }
    }
    const movimiento = fila[i + 1]?.contenido ?? ""
    const s = enlaceMovimiento(movimiento, resolver)
    if (s) out.push({ nivel, movimiento: s, solo: juegos })
    else avisos.push(`nivel: movimiento sin resolver «${limpiar(movimiento)}»`)
  }
  return out
}

const filasDeJuego = (filas: FilaNivel[], j?: ClaveJuego): [number, string][] =>
  filas.filter((f) => !f.solo || j === undefined || f.solo.has(j)).map((f) => [f.nivel, f.movimiento])

/**
 * Niveles de una subpágina. Las filas «Solo en» (`{{ed|N|MARCAS|Solo en}}`) valen solo en los juegos de sus marcas:
 * con `de.juego` se filtran por él y sin él se devuelven todas.
 */
export function parsearNivel(
  wikitext: string,
  resolver: Resolver,
  avisos: string[] = [],
  de?: { especie: string; forma: FormaDef | null; juego?: ClaveJuego },
): [number, string][] | { estado: "sin_estructurar"; texto: string } {
  const r = leerNivel(wikitext, resolver, avisos, de)
  return Array.isArray(r) ? filasDeJuego(r, de?.juego) : r
}

// ---------------------------------------------------------------------------------------------
// Juegos que cubre una celda de las tablas de huevo y tutor

// Las tablas antiguas escriben [[HG]]/[[SS]]; juegosDeMarca solo conoce HGSS.
const ALIAS: Record<string, readonly ClaveJuego[]> = { HG: ["heartgold"], SS: ["soulsilver"] }
const marca = (s: string) => juegosDeMarca(s) ?? ALIAS[s.trim().toUpperCase()] ?? null

const juegosDeGen = (n: number) => JUEGOS_PRINCIPALES.filter((j) => genDe(j) === n)

/** Juegos principales cuyo nombre del catálogo aparece en `texto` (sin «Pokémon »); el nombre más largo gana («Negro 2» antes que «Negro»). */
function juegosPorNombre(texto: string): ClaveJuego[] {
  let t = normalizar(limpiar(texto)).replace(/pokemon /g, "")
  const out: ClaveJuego[] = []
  for (const j of [...JUEGOS].filter((x) => !x.spinoff).sort((a, b) => b.nombre.length - a.nombre.length)) {
    const n = normalizar(j.nombre)
    if (new RegExp(`(?<![a-z0-9])${n}(?![a-z0-9])`).test(t)) {
      out.push(j.clave)
      t = t.replace(n, " ")
    }
  }
  return JUEGOS_PRINCIPALES.filter((j) => out.includes(j))
}

/** Juegos de una nota «Solo en …»: sus plantillas/enlaces de juego y los nombres del catálogo. Null si no es de ese tipo. */
function juegosDeSoloEn(nota: string): ClaveJuego[] | null {
  if (!/\bsolo en\b/i.test(limpiar(nota))) return null
  const marcas = [...nota.matchAll(/\{\{\s*([^{}|]+?)\s*\}\}|\[\[\s*([^[\]|]+?)\s*(?:\|[^[\]]*)?\]\]/g)].flatMap((m) => marca(m[1] ?? m[2]) ?? [])
  const todos = new Set([...marcas, ...juegosPorNombre(nota)])
  return JUEGOS_PRINCIPALES.filter((j) => todos.has(j))
}

type Item =
  | { k: "gen"; n: number }
  | { k: "juegos"; j: readonly ClaveJuego[] }
  | { k: "restringe"; j: readonly ClaveJuego[] }
  | { k: "check" }

function itemsDe(contenido: string, nombradas: Map<string, string>): Item[] {
  const items: Item[] = []
  for (const m of contenido.matchAll(/<ref\b[^>]*?\/>|<ref\b[^>]*>([\s\S]*?)<\/ref>|\{\{([^{}]*)\}\}|\[\[([^[\]]*)\]\]|✔/gi)) {
    if (m[0].startsWith("<ref")) {
      const nombre = /name\s*=\s*"?([^"\s>/]+)/i.exec(m[0])?.[1]
      const cuerpo = m[1] ?? (nombre ? nombradas.get(nombre) : undefined) ?? ""
      const j = juegosDeSoloEn(cuerpo)
      if (j) items.push({ k: "restringe", j })
    } else if (m[2] !== undefined) {
      const partes = m[2].split("|").map((x) => x.trim())
      const nombre = partes[0].toLowerCase()
      if (nombre === "gen") items.push({ k: "gen", n: Number(partes[1]) })
      else if (/^sup\/\d+$/.test(nombre)) {
        const j = partes.length > 1 ? marca(partes[partes.length - 1]) : null
        if (j) items.push({ k: "restringe", j })
      } else {
        const j = marca(partes[0])
        if (j) items.push({ k: "juegos", j })
      }
    } else if (m[3] !== undefined) {
      const destino = m[3].split("|")[0].trim()
      const j = /^(archivo|imagen|file|categoría|category):/i.test(destino) ? null : marca(destino)
      if (j) items.push({ k: "juegos", j })
    } else items.push({ k: "check" })
  }
  return items
}

/** `genColumna` = N si la celda es de una columna `{{gen|N}}`; null si es la columna «Edición». */
export function juegosDeCelda(contenido: string, genColumna: number | null, nombradas: Map<string, string>): Set<ClaveJuego> {
  const items = itemsDe(contenido, nombradas)
  const out = new Set<ClaveJuego>()
  const enGen = (j: readonly ClaveJuego[], n: number) => j.filter((x) => genDe(x) === n)
  if (genColumna !== null) {
    const concretos = items.flatMap((i) => (i.k === "juegos" || i.k === "restringe" ? [i.j] : []))
    if (concretos.length > 0) for (const j of concretos) for (const x of enGen(j, genColumna)) out.add(x)
    else if (items.some((i) => i.k === "check")) for (const x of juegosDeGen(genColumna)) out.add(x)
  } else {
    items.forEach((it, i) => {
      if (it.k === "juegos") for (const x of it.j) out.add(x)
      else if (it.k === "gen") {
        const sig = items[i + 1]
        for (const x of sig?.k === "restringe" ? enGen(sig.j, it.n) : juegosDeGen(it.n)) out.add(x)
      }
    })
  }
  for (const x of [...out]) if (!JUEGOS_PRINCIPALES.includes(x)) out.delete(x)
  return out
}

interface FilaMov { slug: string; juegos: Set<ClaveJuego> }

/** Filas de una tabla movhuevo/movtutor: el movimiento y los juegos principales que cubre. */
function filasMov(tabla: Tabla, resolver: Resolver, nombradas: Map<string, string>, especie: string, forma: FormaDef | null, avisos: string[], donde: string): FilaMov[] {
  const cab = tabla.cabecera
  const iMov = cab.findIndex((c) => normalizar(limpiar(c.contenido)) === "movimiento")
  const columnasGen = cab.flatMap((c, i) => {
    const m = /^\{\{\s*gen\s*\|\s*(\d+)\s*\}\}$/i.exec(c.contenido.trim())
    return m ? [{ i, n: Number(m[1]) }] : []
  })
  // «Juegos» y «Generación» son variantes de «Edición» en algunas páginas.
  const iEdicion = cab.findIndex((c) => /^(edicion|juegos|generacion)$/.test(normalizar(limpiar(c.contenido))))
  if (iMov < 0 || (columnasGen.length === 0 && iEdicion < 0)) {
    avisos.push(`${donde}: tabla con cabecera no reconocida`)
    return []
  }
  const out: FilaMov[] = []
  for (const fila of tabla.filas) {
    // Iconos «Solo Wormadam tronco basura»: la fila es solo de esa forma.
    const solo = formaDeIcono(fila, especie)
    if (forma && solo && solo.slug !== forma.slug) continue
    const juegos = new Set<ClaveJuego>()
    if (columnasGen.length > 0) {
      for (const { i, n } of columnasGen) for (const x of juegosDeCelda(fila[i]?.contenido ?? "", n, nombradas)) juegos.add(x)
    } else for (const x of juegosDeCelda(fila[iEdicion]?.contenido ?? "", null, nombradas)) juegos.add(x)
    // Una fila que no cubre ningún juego principal de Gen I-V se descarta sin resolver su movimiento ni avisar.
    if (juegos.size === 0) continue
    const celda = fila[iMov]?.contenido ?? ""
    const s = enlaceMovimiento(celda, resolver)
    if (s) out.push({ slug: s, juegos })
    else avisos.push(`${donde}: movimiento sin resolver «${limpiar(celda)}»`)
  }
  return out
}

/** La tabla `clase` de la sección `tituloSeccion`. `null` = no hay sección; `undefined` = hay sección pero sin tabla. */
function tablaDeSeccion(wikitext: string, tituloSeccion: string, clase: string, forma: FormaDef | null, especie: string): Tabla | null | undefined {
  const sec = secciones(wikitext).find((s) => normalizar(limpiar(s.titulo)) === tituloSeccion)
  if (!sec) return null
  const ts = tablas(sec.cuerpo, clase)
  if (ts.length === 0) return undefined
  if (forma) {
    // El título justo antes de la tabla: un encabezado o la etiqueta de una pestaña («Forma ataque=»).
    const conTitulo = ts.find((t) => {
      const antes = sec.cuerpo.slice(0, t.inicio).split("\n").map((l) => l.trim()).filter(Boolean).at(-1) ?? ""
      const titulo = /^=+\s*(.*?)\s*=+$/.exec(antes)?.[1] ?? /^([^=].*?)=$/.exec(antes)?.[1]
      return titulo !== undefined && formaPorTexto(especie, titulo)?.slug === forma.slug
    })
    if (conTitulo) return conTitulo
  }
  return ts[0]
}

// ---------------------------------------------------------------------------------------------
// MT

interface EntradaMt { codigo: string; clave: string; grupo: GrupoMt | null; forma: string | null; solo: ClaveJuego[] | null }

const claveCodigo = (prefijo: string, digitos: string) => `${prefijo.toUpperCase()}${Number(digitos)}`

function entradasMt(crudo: string, nombradas: Map<string, string>, especie: string, avisos: string[], donde: string): EntradaMt[] {
  // Los <ref> se sacan antes de partir por comas (su texto puede llevarlas) y se pegan al código anterior.
  const notas: string[] = []
  const sinRefs = crudo.replace(/<ref\b[^>]*?\/>|<ref\b[^>]*>([\s\S]*?)<\/ref>/gi, (m, cuerpo: string | undefined) => {
    const nombre = /name\s*=\s*"?([^"\s>/]+)/i.exec(m)?.[1]
    const texto = cuerpo ?? (nombre ? nombradas.get(nombre) : undefined)
    if (texto === undefined) avisos.push(`${donde}: <ref name="${nombre}"/> sin definir`)
    notas.push(texto ?? "")
    return `\u0001${notas.length - 1}\u0001`
  })
  const out: EntradaMt[] = []
  for (const trozo of sinRefs.split(",")) {
    const t = trozo.trim()
    if (!t) continue
    const m = /^(MT|MO)(\d+)\s*([\s\S]*)$/i.exec(t)
    if (!m) {
      avisos.push(`${donde}: código no reconocido «${limpiar(t)}»`)
      continue
    }
    const refs = [...m[3].matchAll(/\u0001(\d+)\u0001/g)].map((r) => notas[Number(r[1])])
    const sufijo = m[3].replace(/\u0001\d+\u0001/g, "").trim()
    const entrada: EntradaMt = { codigo: `${m[1].toUpperCase()}${m[2]}`, clave: claveCodigo(m[1], m[2]), grupo: null, forma: null, solo: null }
    let descartar = false
    if (/^dppt$/i.test(sufijo)) entrada.grupo = "4-dppt"
    else if (/^hgss$/i.test(sufijo)) entrada.grupo = "4-hgss"
    else if (/^(planta|arena|basura)$/i.test(sufijo)) entrada.forma = formaPorTexto(especie, sufijo)?.slug ?? `?${sufijo}`
    else if (sufijo) {
      avisos.push(`${donde}: ${entrada.codigo} con sufijo desconocido «${sufijo}»`)
      descartar = true
    }
    for (const nota of refs) {
      const juegos = juegosDeSoloEn(nota)
      if (juegos && juegos.length > 0) entrada.solo = (entrada.solo ?? juegos).filter((j) => juegos.includes(j))
      else avisos.push(`${donde}: ${entrada.codigo} con nota ignorada «${limpiar(nota)}»`)
    }
    if (!descartar) out.push(entrada)
  }
  return out
}

// ---------------------------------------------------------------------------------------------

export function parsearAprendizaje(
  e: EntradaEspecie,
  forma: FormaDef | null,
  subs: Map<string, string | null>,
  mt: MtJson,
  resolver: Resolver,
  existe: (j: ClaveJuego) => boolean,
  genEspecie: number,
): { movimientos: PorJuego<Aprendizaje>; avisos: string[] } {
  const avisos: string[] = []
  const pagina = `${e.titulo}${forma ? ` (${forma.forma})` : ""}`
  const especie = slug(nombres(e.titulo).nombre)
  const nombradas = refsNombradas(e.wikitext)

  // nivel: la subpágina de la forma (si hay) y, si no, una sin forma.
  const paginas = subpaginas(e).map((s) => ({ ...s, ...juegosDeSufijo(s.sufijo)! }))
  const delaForma = (f: string | null) => f !== null && forma !== null && formaPorTexto(especie, f)?.slug === forma.slug
  const cacheNivel = new Map<string, ReturnType<typeof leerNivel>>()
  const nivelDe = (j: ClaveJuego): [number, string][] | Marca => {
    const candidatas = paginas.filter((p) => p.juegos.includes(j))
    const elegida = candidatas.find((p) => delaForma(p.forma)) ?? candidatas.find((p) => p.forma === null)
    const wikitext = elegida ? subs.get(elegida.titulo) : null
    if (!elegida || wikitext == null) return SIN_DATOS
    let r = cacheNivel.get(elegida.titulo)
    if (!r) {
      const av: string[] = []
      r = leerNivel(wikitext, resolver, av, { especie, forma })
      avisos.push(...av.map((a) => `${pagina} · ${elegida.titulo}: ${a}`))
      cacheNivel.set(elegida.titulo, r)
    }
    return Array.isArray(r) ? filasDeJuego(r, j) : r
  }

  // mt
  const plantillaMt = plantillasLlamadas(e.wikitext, "Pokémon aprendizaje MT")[0]
  const cacheMt = new Map<number, EntradaMt[]>()
  const mtDe = (j: ClaveJuego): [string, string][] | Marca => {
    const g = genDe(j)
    const crudo = plantillaMt?.nombrados[`gen${g}`]
    if (crudo === undefined) return SIN_DATOS
    if (!cacheMt.has(g)) cacheMt.set(g, entradasMt(crudo, nombradas, especie, avisos, `${pagina} · mt gen${g}`))
    const grupo = grupoMt(j)!
    const out: [string, string][] = []
    for (const en of cacheMt.get(g)!) {
      if ((en.grupo !== null && en.grupo !== grupo) || (en.forma !== null && en.forma !== forma?.slug) || (en.solo && !en.solo.includes(j))) continue
      // Un código que no está en la lista de su grupo (MO08 en Rojo Fuego) se descarta sin aviso.
      const par = mt[grupo].find(([c]) => claveCodigo(c.slice(0, 2), c.slice(2)) === en.clave)
      if (par) out.push([en.codigo, par[1]])
    }
    return out
  }

  // huevo y tutor
  const tHuevo = tablaDeSeccion(e.wikitext, "movimientos de huevo", "movhuevo", forma, especie)
  const tTutor = tablaDeSeccion(e.wikitext, "tutor", "movtutor", forma, especie)
  const filasHuevo = tHuevo ? filasMov(tHuevo, resolver, nombradas, especie, forma, avisos, `${pagina} · huevo`) : []
  const filasTutor = tTutor ? filasMov(tTutor, resolver, nombradas, especie, forma, avisos, `${pagina} · tutor`) : []
  const de = (filas: FilaMov[], j: ClaveJuego) => filas.filter((f) => f.juegos.has(j)).map((f) => f.slug)

  const movimientos = {} as PorJuego<Aprendizaje>
  for (const { clave: j, spinoff } of JUEGOS) {
    if (spinoff) movimientos[j] = SIN_DATOS
    else if (!existe(j) || genDe(j) < genEspecie) movimientos[j] = NO_DISPONIBLE
    else {
      movimientos[j] = {
        nivel: nivelDe(j),
        mt: mtDe(j),
        huevo: genDe(j) === 1 ? null : tHuevo === null ? SIN_DATOS : de(filasHuevo, j),
        tutor: de(filasTutor, j),
      }
    }
  }
  // Un juego con exactamente el mismo valor que uno anterior apunta a él.
  const vistos = new Map<string, ClaveJuego>()
  for (const j of JUEGOS_PRINCIPALES) {
    const v = movimientos[j]
    if (esMarca(v)) continue
    const k = JSON.stringify(v)
    const antes = vistos.get(k)
    if (antes) movimientos[j] = { igualQue: antes }
    else vistos.set(k, j)
  }
  return { movimientos, avisos }
}
