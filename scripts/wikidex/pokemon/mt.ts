import type { GrupoMt, MtJson } from "../../../data/tipos"
import { enlaces, secciones } from "../wikitext"
import { limpiar, normalizar, tablas } from "../comun"
import type { Celda, Resolver } from "../comun"
import { enlaceMovimiento } from "./movimientos"

type Tabla = ReturnType<typeof tablas>[number]

const GRUPOS: readonly GrupoMt[] = ["1", "2", "3-rze", "3-rfvh", "4-dppt", "4-hgss", "5"]
const ORDINAL_TITULO: Record<number, string> = { 1: "primera generacion", 2: "segunda generacion", 5: "quinta generacion" }

const titulo = (t: string) => normalizar(limpiar(t))
const tablaDe = (cuerpo: string): Tabla | undefined => tablas(cuerpo, "tablaobjetomt")[0]

function codigoDe(c: Celda): string | null {
  return enlaces(c.contenido).map((l) => l.destino).find((d) => /^M[TO]\d+$/i.test(d))?.toUpperCase() ?? null
}

function filas(tabla: Tabla, resolver: Resolver, sinResolver: string[]): [string, string][] {
  const out: [string, string][] = []
  for (const fila of tabla.filas) {
    const i = fila.findIndex((c) => codigoDe(c) !== null)
    if (i < 0 || i + 1 >= fila.length) continue
    const codigo = codigoDe(fila[i])!
    const s = enlaceMovimiento(fila[i + 1].contenido, resolver)
    if (s) out.push([codigo, s])
    else sinResolver.push(`${codigo}: ${limpiar(fila[i + 1].contenido)}`)
  }
  return out
}

/** Listas de MT por generación + lista de MO → `[código, slug]` por grupo de juegos. */
export function parsearMt(
  paginas: { gen: Partial<Record<1 | 2 | 3 | 4 | 5, string>>; mo: string },
  resolver: Resolver,
): { mt: MtJson; sinResolver: string[] } {
  const sinResolver: string[] = []
  const mt = Object.fromEntries(GRUPOS.map((g) => [g, [] as [string, string][]])) as MtJson

  const seccion = (texto: string, que: string, f: (t: string) => boolean) => {
    const s = secciones(texto).find((x) => f(titulo(x.titulo)))
    if (!s) throw new Error(`Lista de MT/MO: falta la sección «${que}»`)
    return s
  }
  const tabla = (cuerpo: string, que: string) => {
    const t = tablaDe(cuerpo)
    if (!t) throw new Error(`Lista de MT/MO: falta la tabla de «${que}»`)
    return t
  }
  const poner = (grupo: GrupoMt, mtTabla: Tabla, moTabla: Tabla) => {
    mt[grupo] = [...filas(mtTabla, resolver, sinResolver), ...filas(moTabla, resolver, sinResolver)]
  }

  // Gen I, II y V: la tabla de su página y la sección «… generación» de la lista de MO.
  for (const g of [1, 2, 5] as const) {
    const pagina = paginas.gen[g]
    if (pagina === undefined) continue
    const moSec = seccion(paginas.mo, ORDINAL_TITULO[g], (t) => t === ORDINAL_TITULO[g])
    poner(String(g) as GrupoMt, tabla(pagina, `MT gen ${g}`), tabla(moSec.cuerpo, `MO gen ${g}`))
  }

  // Gen III y IV: una subsección por grupo, tanto en la página de MT como dentro de la sección de la gen en la de MO.
  const subgrupos: [3 | 4, string, GrupoMt, (t: string) => boolean][] = [
    [3, "tercera generacion", "3-rze", (t) => t.includes("rubi")],
    [3, "tercera generacion", "3-rfvh", (t) => t.includes("rojo fuego")],
    [4, "cuarta generacion", "4-dppt", (t) => t.includes("diamante")],
    [4, "cuarta generacion", "4-hgss", (t) => t.includes("heartgold")],
  ]
  for (const [g, tituloMo, grupo, f] of subgrupos) {
    const pagina = paginas.gen[g]
    if (pagina === undefined) continue
    const mtSec = seccion(pagina, `MT ${grupo}`, f)
    const moPadre = seccion(paginas.mo, tituloMo, (t) => t === tituloMo)
    const moSec = seccion(moPadre.cuerpo, `MO ${grupo}`, f)
    poner(grupo, tabla(mtSec.cuerpo, `MT ${grupo}`), tabla(moSec.cuerpo, `MO ${grupo}`))
  }
  return { mt, sinResolver }
}
