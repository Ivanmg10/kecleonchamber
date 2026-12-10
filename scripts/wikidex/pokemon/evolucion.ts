import type { ClaveGen, Condicion, Gen, Marca, PorGen, Rama } from "../../../data/tipos"
import { enlaces, secciones } from "../wikitext"
import { limpiar, normalizar, tablas } from "../comun"
import type { Celda } from "../comun"
import { notasDe, refsNombradas } from "./especie"
import type { EntradaEspecie } from "./especie"
import { spriteObjeto } from "./pokeapi"
import type { PokeApi } from "./pokeapi"
import { pedir } from "./respuestas"
import type { Contexto, RespuestaEvolucion } from "./respuestas"

type Especies = Map<string, { slug: string; nacional: number; generacion: Gen }>

interface Arista { de: string; a: string; flecha: string }

const una = (s: string) => s.replace(/\s*\n\s*/g, " ").trim()

function sinNotasPosteriores(texto: string): string {
  return texto
    .replace(/\s*\(fuera de (?:Hisui|Alola|Galar)\)|\s+fuera de (?:Hisui|Alola|Galar)\b/gi, "")
    .replace(/\s*[,;]\s*o (?:con )?cordón unión\b(?:\s*\(Leyendas: Arceus\))?|\s*;\s*o piedra hielo\b/gi, "")
    .trim()
}

/** Clave de `especies` para un nombre (tolera ’ y '), o null. */
function buscar(especies: Especies, texto: string): string | null {
  const k = normalizar(texto)
  return [k, k.replace(/'/g, "’"), k.replace(/’/g, "'")].find((x) => especies.has(x)) ?? null
}

/** Rejilla de la tabla con los `rowspan` expandidos. */
function rejilla(filas: Celda[][]): Celda[][] {
  const g: Celda[][] = filas.map(() => [])
  filas.forEach((fila, f) => {
    let col = 0
    for (const celda of fila) {
      while (g[f][col]) col++
      const n = Number(/rowspan\s*=\s*"?(\d+)/i.exec(celda.atributos)?.[1] ?? 1)
      for (let i = 0; i < n && f + i < filas.length; i++) g[f + i][col] = celda
      col++
    }
  })
  return g
}

const esFlecha = (c: Celda) => /class\s*=\s*"[^"]*\bflecha\b/i.test(c.atributos)

/** `limpiar` de la flecha, con cada `<ref>` como " (nota: …)". */
function flechaConNotas(flecha: string, nombradas: Map<string, string>): string {
  const { texto, notas } = notasDe(flecha, nombradas)
  return una(limpiar(texto) + notas.map((n) => ` (nota: ${limpiar(n)})`).join(""))
}

function genes(desde: number): number[] {
  return [1, 2, 3, 4, 5].filter((g) => g >= desde)
}

export function parsearEvolucion(e: EntradaEspecie, ctx: Contexto, especies: Especies, objetos: Set<string>, api: PokeApi): Rama[][] {
  const yo = buscar(especies, e.titulo)
  if (!yo) throw new Error(`${e.titulo}: no está en la lista de especies`)
  const nombradas = refsNombradas(e.wikitext)
  const seccion = secciones(e.wikitext).find((s) => normalizar(limpiar(s.titulo)) === "evolucion")
  const cuerpo = seccion?.cuerpo ?? ""
  const antes = cuerpo.split(/^\{\|/m)[0] // la prosa que precede a la tabla

  // 1. Rejilla -> aristas
  const aristas: Arista[] = []
  const vistas = new Set<string>()
  // WikiDex escribe a veces `{| Class="evolucion"` y tablas() distingue mayúsculas
  for (const t of tablas(cuerpo.replace(/^(\{\|[^\n]*?)\bClass=/gm, "$1class="), "evolucion")) {
    const g = rejilla([t.cabecera, ...t.filas])
    const especieDe = (c: Celda | undefined): string | null => {
      if (!c || esFlecha(c)) return null
      for (const en of enlaces(c.contenido)) {
        const k = buscar(especies, en.destino)
        if (k) return k
      }
      return buscar(especies, limpiar(c.contenido.split(/<br\s*\/?>/i).at(-1) ?? ""))
    }
    g.forEach((fila, f) => {
      fila.forEach((celda, col) => {
        if (!esFlecha(celda)) return
        // las celdas vacías son relleno (Wurmple): se salta hasta la siguiente con contenido
        let i = col - 1
        while (g[f][i] && !g[f][i].contenido) i--
        let j = col + 1
        while (g[f][j] && !g[f][j].contenido) j++
        const de = especieDe(g[f][i])
        const a = especieDe(g[f][j])
        if (!de || !a || vistas.has(`${de}>${a}`)) return
        vistas.add(`${de}>${a}`)
        aristas.push({ de, a, flecha: celda.contenido })
      })
    })
  }
  const rama = (k: string, condicion: PorGen<Condicion> | null): Rama => ({ slug: especies.get(k)!.slug, nacional: especies.get(k)!.nacional, condicion })
  if (aristas.length === 0) return [[rama(yo, null)]]

  function condicionDe(ar: Arista): PorGen<Condicion> {
    const de = especies.get(ar.de)!
    const a = especies.get(ar.a)!
    const desde = Math.max(de.generacion, a.generacion)
    const por = (f: (g: number) => Condicion | Marca): PorGen<Condicion> =>
      Object.fromEntries([1, 2, 3, 4, 5].map((g) => [String(g) as ClaveGen, g < desde ? ({ estado: "no_disponible" } as Marca) : f(g)])) as PorGen<Condicion>
    const todas = (c: Condicion) => por(() => c)

    // 5. Condición simple
    if (!/<ref\b/i.test(ar.flecha)) {
      const texto = una(limpiar(ar.flecha))
      if (/^Nivel \d+$/.test(texto) || texto === "Intercambio") return todas({ texto })
      const links = enlaces(ar.flecha)
      if (links.length === 1 && objetos.has(normalizar(links[0].destino)) && normalizar(texto) === normalizar(links[0].texto)) {
        return todas({ texto, objeto: { nombre: texto, sprite: spriteObjeto(api, texto) } })
      }
    }

    // 6. Condición con modelo
    const prosa = una(
      antes.split("\n").find((l) => enlaces(l).some((x) => buscar(especies, x.destino) === ar.a)) ?? "",
    )
    const prosaLimpia = limpiar(prosa).replace(/^[*:#]+\s*/, "")
    const generaciones = genes(desde)
    const candidatos = [...new Map([...enlaces(ar.flecha), ...enlaces(prosa)].filter((x) => objetos.has(normalizar(x.destino))).map((x) => [normalizar(x.destino), x.destino])).values()]
    const r = pedir<Record<string, RespuestaEvolucion>>(ctx, "evolucion", {
      de: de.slug,
      a: a.slug,
      generaciones,
      flecha: flechaConNotas(ar.flecha, nombradas),
      prosa: prosaLimpia,
      objetos: candidatos,
    })
    return por((g) => {
      const x = r?.[String(g)]
      if (!x) return { estado: "sin_estructurar", texto: sinNotasPosteriores(una(limpiar(ar.flecha))) }
      const c: Condicion = { texto: sinNotasPosteriores(x.texto) }
      if (x.objeto) c.objeto = { nombre: x.objeto, sprite: spriteObjeto(api, x.objeto) }
      if (x.momento) c.momento = x.momento
      return c
    })
  }

  // 3. Etapas a lo ancho
  const entran = new Set(aristas.map((a) => a.a))
  const raices = [...new Set(aristas.map((a) => a.de))].filter((k) => !entran.has(k))
  const etapas: Rama[][] = [raices.map((k) => rama(k, null))]
  const puestas = new Set(raices)
  let actual = raices
  while (actual.length > 0) {
    const siguiente: string[] = []
    const etapa: Rama[] = []
    for (const k of actual) {
      for (const ar of aristas.filter((x) => x.de === k && !puestas.has(x.a))) {
        puestas.add(ar.a)
        siguiente.push(ar.a)
        etapa.push(rama(ar.a, condicionDe(ar)))
      }
    }
    if (etapa.length > 0) etapas.push(etapa)
    actual = siguiente
  }
  return etapas
}
