import type { ClaveJuego } from "../../../data/juegos"
import type { ClaveGen, DatosGen, Gen, Habilidad, Marca, Pokemon, Stats, Tipo } from "../../../data/tipos"
import { enlaces, plantillasLlamadas, secciones } from "../wikitext"
import { limpiar, nombres, normalizar, numero, ORDINALES, rango, slug, tablas } from "../comun"
import { normalizarTipo } from "./comun"
import { FORMAS, formaPorTexto, STATS_POR_BLOQUE } from "./formas"
import type { FormaDef } from "./formas"
import { generacionForma, idPokemon, variantes } from "./pokeapi"
import type { PokeApi } from "./pokeapi"
import { pedir, tramosPorRegex } from "./respuestas"
import type { Contexto, Tramo } from "./respuestas"

export interface EntradaEspecie { titulo: string; revid: number; wikitext: string }
export interface DatosEspecie { pokemon: Omit<Pokemon, "evolucion" | "obtencion" | "movimientos">[] }

const GENS: readonly Gen[] = [1, 2, 3, 4, 5]
type TipoOHada = Tipo | "hada" // "hada" solo vive aquí: el gate avisa si llega al dataset

/** Estadísticas de Gen I: nacional → stats (con `especial`). */
export function stats1(wikitextListaGen1: string): Map<number, Stats> {
  const out = new Map<number, Stats>()
  for (const t of tablas(wikitextListaGen1, "tabpokemon")) {
    const idx = ["PS", "Ataque", "Defensa", "Velocidad", "Especial"].map((n) => t.cabecera.findIndex((c) => limpiar(c.contenido) === n))
    if (idx.some((i) => i < 0)) continue
    for (const fila of t.filas) {
      const n = numero(fila[0]?.contenido ?? "")
      const [ps, ataque, defensa, velocidad, especial] = idx.map((i) => numero(fila[i]?.contenido ?? ""))
      if (n === null || ps === null || ataque === null || defensa === null || velocidad === null || especial === null) continue
      out.set(n, { ps, ataque, defensa, velocidad, especial })
    }
  }
  return out
}

// ---------- utilidades de wikitexto ----------

const cubre = (r: { desde: number; hasta: number | null }, g: number) => r.desde <= g && (r.hasta === null || g <= r.hasta)

/** `<ref name="x">texto</ref>` de toda la página, para resolver `<ref name="x" />`. */
export function refsNombradas(wikitext: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of wikitext.replace(/<ref\b[^>]*\/>/gi, "").matchAll(/<ref\b([^>]*)>([\s\S]*?)<\/ref>/gi)) {
    const nombre = /name\s*=\s*["']?([^"'\s>]+)/i.exec(m[1])?.[1]
    if (nombre && !out.has(nombre)) out.set(nombre, m[2])
  }
  return out
}

/** Separa un valor en su texto sin `<ref>` y las notas de esos `<ref>` (los `name` se resuelven en la página). */
export function notasDe(valor: string, nombradas: Map<string, string>): { texto: string; notas: string[] } {
  const notas: string[] = []
  const texto = valor.replace(/<ref\b([^>]*?)\/>|<ref\b([^>]*)>([\s\S]*?)<\/ref>/gi, (_, autocerrada: string | undefined, _a: string, cuerpo: string | undefined) => {
    const nota = cuerpo ?? nombradas.get(/name\s*=\s*["']?([^"'\s>/]+)/i.exec(autocerrada ?? "")?.[1] ?? "") ?? ""
    if (nota.trim() && !notas.includes(nota.trim())) notas.push(nota.trim())
    return ""
  })
  return { texto, notas }
}

interface Trozo { titulo: string | null; texto: string }

/** Parte un valor por `<br>`; cada trozo con `<sup … title="T">` lleva su T. */
function trozos(valor: string): Trozo[] {
  return valor.split(/<br\b[^>]*>/i).map((p) => {
    const titulo = /<sup\b[^>]*\btitle\s*=\s*"([^"]*)"[^>]*>/i.exec(p)?.[1] ?? null
    return { titulo, texto: p.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "").trim() }
  })
}

/**
 * Trozo de `valor` que vale para la forma `def`. Lo que no lleva `sup` es de todas las formas; el trozo de una forma que no está
 * en la tabla se descarta. Sin formas en la tabla pero con `sup` (Dialga, Basculin…), vale el primer trozo.
 */
function trozoDe(valor: string | undefined, especie: string, def: FormaDef | null): string | null {
  if (valor === undefined) return null
  const piezas = trozos(valor)
  if (!piezas.some((p) => p.titulo !== null)) return valor.trim()
  if (!def) return piezas[0].texto
  const propio = piezas.find((p) => p.titulo !== null && formaPorTexto(especie, p.titulo)?.slug === def.slug)
  return propio?.texto ?? piezas.find((p) => p.titulo === null)?.texto ?? null
}

const sinParentesis = (s: string) => s.replace(/\s*\(habilidad\)$/i, "")

function nombreHabilidad(texto: string): string {
  const destino = enlaces(texto)[0]?.destino ?? limpiar(texto)
  return sinParentesis(nombres(destino).nombre)
}

// ---------- notas con tramos ----------

type Campo = "tipos" | "habilidad" | "grupohuevo"
type Resolutor = (campo: Campo, nota: string, actual: unknown) => Tramo[]

function resolutor(titulo: string, ctx: Contexto): Resolutor {
  const memo = new Map<string, Tramo[]>()
  return (campo, nota, actual) => {
    const clave = JSON.stringify([campo, nota, actual])
    const guardado = memo.get(clave)
    if (guardado) return guardado
    let tramos = tramosPorRegex(nota, campo, actual)
    if (tramos) {
      ctx.porRegex++
    } else {
      tramos = pedir<Tramo[]>(ctx, "nota", { campo, actual, nota: limpiar(nota) }) ?? null
      if (!tramos) ctx.avisos.push(`${titulo} · ${campo}: nota sin resolver: ${limpiar(nota)}`)
    }
    memo.set(clave, tramos ?? [])
    return tramos ?? []
  }
}

/** Primer tramo que cubre la gen g (undefined si ninguno). */
const tramoEn = (tramos: Tramo[], g: number) => tramos.find((t) => cubre(t, g))

function tiposDeValor(v: Tramo["valor"]): TipoOHada[] | null {
  const lista = Array.isArray(v) ? v : typeof v === "string" ? [v] : []
  const tipos = lista.map((x) => normalizarTipo(x))
  return tipos.length > 0 && tipos.every((t) => t !== null) ? (tipos as TipoOHada[]) : null
}

// ---------- bloques de stats ----------

interface Bloque { formas: string[] | null; rango: { desde: number; hasta: number | null }; stats: Omit<Stats, "especial"> & { ataqueEsp: number; defensaEsp: number } }

function bloquesDeStats(e: EntradaEspecie, nombre: string, especie: string): Bloque[] {
  const secs = secciones(e.wikitext)
  const fin = (s: (typeof secs)[number]) => {
    const nl = e.wikitext.indexOf("\n", s.inicio)
    return (nl < 0 ? e.wikitext.length : nl + 1) + s.cuerpo.length
  }
  const bloques: Bloque[] = []
  const porBloque = STATS_POR_BLOQUE[especie]
  let validos = 0
  for (const p of plantillasLlamadas(e.wikitext, "Características")) {
    let formas: string[] | null = null
    let r: { desde: number; hasta: number | null } = { desde: 1, hasta: null }
    let descartado = false
    for (const s of secs.filter((x) => x.inicio <= p.inicio && p.inicio < fin(x))) {
      const t = limpiar(s.titulo)
      const f = formaPorTexto(especie, t)
      const rg = rango(t)
      if (["caracteristicas de combate", "caracteristicas habituales"].includes(normalizar(t)) || normalizar(t).startsWith("en todos los juegos")) continue
      else if (f) formas = [f.slug]
      else if (normalizar(t) === normalizar(nombre)) continue
      else if (rg) r = rg
      else descartado = true
    }
    if (descartado) continue
    if (porBloque) formas = porBloque[validos++] ?? []
    const n = (k: string) => numero(p.nombrados[k] ?? "")
    const [ps, ataque, defensa, ataqueEsp, defensaEsp, velocidad] = ["PS", "Ataque", "Defensa", "At. especial", "Def. especial", "Velocidad"].map(n)
    if (ps === null || ataque === null || defensa === null || ataqueEsp === null || defensaEsp === null || velocidad === null) continue
    bloques.push({ formas, rango: r, stats: { ps, ataque, defensa, velocidad, ataqueEsp, defensaEsp } })
  }
  return bloques
}

// ---------- parser ----------

const NUMERO_REGIONAL: [ClaveJuego[], string][] = [
  [["oro", "plata", "cristal"], "númerojohto"],
  [["heartgold", "soulsilver"], "númerojohto2"],
  [["rubi", "zafiro", "esmeralda"], "númerohoenn"],
  [["platino"], "númerosinnoh"],
  [["negro", "blanco"], "númeroteselia"],
  [["negro2", "blanco2"], "númeroteselia2"],
]

export function parsearEspecie(e: EntradaEspecie, ctx: Contexto, api: PokeApi, gen1: Map<number, Stats>): DatosEspecie {
  const cuadro = plantillasLlamadas(e.wikitext, "Cuadro Pokémon")[0]
  if (!cuadro) throw new Error(`${e.titulo}: no hay Cuadro Pokémon`)
  const c = cuadro.nombrados
  const nombradas = refsNombradas(e.wikitext)
  const resolver = resolutor(e.titulo, ctx)
  const notas = (clave: string) => notasDe(c[clave] ?? "", nombradas)

  // 1. Datos fijos
  const nombre = limpiar(c["nombre"] ?? "") || e.titulo
  const nacional = numero(c["númeronacional"] ?? "")
  if (nacional === null) throw new Error(`${e.titulo}: falta númeronacional`)
  const generacion = ORDINALES[normalizar(limpiar(c["generación"] ?? ""))] as Gen | undefined
  if (!generacion) throw new Error(`${e.titulo}: generación no reconocida: ${c["generación"]}`)
  // limpiar() quita {{NombreHaEs|a|b}} entero; aquí vale como {{N|a|b}} (la categoría de ~100 Pokémon)
  const especie = slug(nombre)
  const defs = FORMAS[especie] ?? null
  const categoria = limpiar((trozoDe(c["categoría"], especie, null) ?? "").replace(/\{\{\s*NombreHaEs\s*\|/gi, "{{N|"))

  // 6. Tipos base y notas
  const textoTipo = (clave: string) => {
    const v = limpiar(notas(clave).texto)
    if (!v) return []
    const t = normalizarTipo(v)
    if (!t) throw new Error(`${e.titulo}: tipo desconocido en ${clave}: ${v}`)
    return [t as TipoOHada]
  }
  const tiposBase = [...textoTipo("tipo1"), ...textoTipo("tipo2")]
  const notasTipos = ["tipo1", "tipo2", "tipo2raw"].flatMap((k) => notas(k).notas)
  const tramosTipos = notasTipos.flatMap((n) => resolver("tipos", n, tiposBase))
  const tipo2raw = notas("tipo2raw").texto

  // 8. Grupos huevo (en el orden de la página)
  const grupos = [1, 2].flatMap((n) => {
    const v = limpiar(notas(`grupohuevo${n}`).texto)
    if (!v) return []
    const base = slug(v)
    const tramos = [...notas(`grupohuevo${n}`).notas, ...notas(`grupohuevo${n}raw`).notas].flatMap((x) => resolver("grupohuevo", x, base))
    return [{ base, tramos }]
  })

  // 5. Sexo
  const macho = numero(c["macho"] ?? "")
  const hembra = numero(c["hembra"] ?? "")
  if ((macho === null) !== (hembra === null)) ctx.avisos.push(`${e.titulo} · sexo: solo uno de macho/hembra`)
  const sexo = macho !== null && hembra !== null ? { macho, hembra } : null

  // 9. Stats
  const bloques = bloquesDeStats(e, nombre, especie)

  // 11. Pokédex regional (solo la forma base)
  const regional: Partial<Record<ClaveJuego, number>> = {}
  const rojos: ClaveJuego[] = ["rojo", "azul", "amarillo", "rojofuego", "verdehoja"]
  if (nacional <= 151) for (const j of rojos) regional[j] = nacional
  for (const [juegos, clave] of NUMERO_REGIONAL) {
    const n = numero(c[clave] ?? "")
    if (n !== null) for (const j of juegos) regional[j] = n
  }
  const sinnoh = numero(c["númerosinnoh"] ?? "")
  const soloPlatino = notas("númerosinnoh").notas.some((n) => /solo en .*platino/.test(normalizar(limpiar(n))))
  if (sinnoh !== null && !soloPlatino) {
    regional.diamante = sinnoh
    regional.perla = sinnoh
  }

  const formas = (defs ?? []).map((d) => ({ slug: d.slug, forma: d.forma }))
  const pokemon = (defs ?? [null]).map((def): Omit<Pokemon, "evolucion" | "obtencion" | "movimientos"> => {
    // 4. Sprite y generación de la forma
    let sprite = String(nacional)
    let gen: Gen = generacion
    if (def) {
      const gf = generacionForma(api, def.pokeapi)
      if (!def.base) {
        const id = idPokemon(api, def.pokeapi)
        if (id === null || gf === null) throw new Error(`${def.slug}: no está en PokeAPI (${def.pokeapi})`)
        sprite = String(id)
      }
      gen = Math.max(generacion, gf ?? 0) as Gen
    }

    // 6. Tipos de esta forma
    let propios: { tipos: TipoOHada[]; rango: { desde: number; hasta: number | null } | null } | null = null
    if (def && /<sup/i.test(tipo2raw)) {
      const t = trozos(tipo2raw).find((p) => p.titulo !== null && formaPorTexto(especie, p.titulo)?.slug === def.slug)
      if (t) {
        const dichos = plantillasLlamadas(t.texto, "T").flatMap((p) => normalizarTipo(p.posicionales[0] ?? "") ?? [])
        propios = { tipos: dichos.length > 0 ? (dichos as TipoOHada[]) : tiposBase, rango: rango(t.titulo ?? "") }
      }
    }
    const tiposEn = (g: number): TipoOHada[] => {
      if (propios) return propios.rango && !cubre(propios.rango, g) ? tiposBase : propios.tipos
      const t = tramoEn(tramosTipos, g)
      return (t && tiposDeValor(t.valor)) || tiposBase
    }

    // 7. Habilidades de esta forma
    const habilidades = [1, 2, 3].flatMap((n) => {
      const v = trozoDe(notas(`habilidad${n}`).texto || undefined, especie, def)
      if (!v) return []
      const nom = nombreHabilidad(v)
      const tramos = notas(`habilidad${n}`).notas.flatMap((x) => resolver("habilidad", x, nom))
      return [{ nom, oculta: n === 3, tramos }]
    })

    // 5. Peso y altura
    const medida = (clave: "peso" | "altura"): number => {
      const v = trozoDe(c[`${clave}s`], especie, def) ?? c[clave]
      const n = v === undefined ? null : numero(v)
      if (n === null) throw new Error(`${e.titulo}: sin ${clave} para ${def?.slug ?? especie}`)
      return n
    }

    const datosEn = (g: Gen): DatosGen => {
      const candidatos = bloques
        .filter((b) => (b.formas === null || (def !== null && b.formas.includes(def.slug))) && cubre(b.rango, g))
        .sort((a, b) => (a.rango.hasta ?? 99) - a.rango.desde - ((b.rango.hasta ?? 99) - b.rango.desde) || Number(a.formas === null) - Number(b.formas === null))
      let stats: Stats | Marca
      if (g === 1) {
        const s = !def || def.base ? gen1.get(nacional) : undefined
        stats = s ?? { estado: "sin_datos_en_origen" }
      } else if (candidatos.length > 0) {
        stats = { ...candidatos[0].stats }
      } else {
        stats = { estado: "sin_datos_en_origen" }
      }
      const hab: Habilidad[] | null =
        g < 3
          ? null
          : habilidades
              .filter((h) => g === 5 || !h.oculta)
              .flatMap((h) => {
                const t = tramoEn(h.tramos, g)
                if (!t) return [{ nombre: h.nom, oculta: h.oculta }]
                return typeof t.valor === "string" ? [{ nombre: t.valor, oculta: h.oculta }] : []
              })
      let gruposHuevo: string[] | null = null
      if (g >= 2) {
        gruposHuevo = grupos.flatMap((gr) => {
          const t = tramoEn(gr.tramos, g)
          return !t ? [gr.base] : typeof t.valor === "string" ? [slug(t.valor)] : []
        })
        if (!limpiar(notas("grupohuevo1").texto)) gruposHuevo = ["desconocido"]
      }
      return { tipos: tiposEn(g) as Tipo[], stats, habilidades: hab, gruposHuevo }
    }

    const porGen = Object.fromEntries(GENS.map((g) => [String(g) as ClaveGen, g < gen ? ({ estado: "no_disponible" } as Marca) : datosEn(g)])) as Pokemon["porGen"]
    return {
      slug: def?.slug ?? especie,
      nacional,
      nombre,
      forma: def?.forma ?? null,
      especie,
      formas,
      categoria,
      generacion: gen,
      sprite,
      variantes: defs ? [] : variantes(api, nacional),
      sexo,
      peso: medida("peso"),
      altura: medida("altura"),
      porGen,
      regional: !def || def.base ? regional : {},
      fuente: { titulo: e.titulo, revid: e.revid },
    }
  })
  return { pokemon }
}
